import { createHmac, randomBytes } from "node:crypto";

export function sameOrigin(request: Request) {
  // The Cloudflare copy of the site posts here from its own address.
  const from = request.headers.get("origin");
  if (from && from === process.env.SIDEFIND_SITE_ORIGIN) return true;
  const host = request.headers.get("host");
  if (!host) return false;
  // Next may normalize a loopback request URL to localhost. Match the browser's actual Host.
  const origin = new URL(request.url).protocol + "//" + host;
  return from === origin &&
    (request.headers.get("sec-fetch-site") ?? "same-origin") === "same-origin";
}

// Best effort burst protection per running function. Discard the map and salt every minute.
export function createBurstLimiter(limit: number) {
  let minute = 0;
  let salt = randomBytes(16);
  const bursts = new Map<string, number>();
  return (request: Request) => {
    const ip = request.headers.get("x-vercel-forwarded-for");
    if (!ip || !process.env.VERCEL) return false;
    const now = Math.floor(Date.now() / 60000);
    if (minute !== now) {
      minute = now;
      bursts.clear();
      salt = randomBytes(16);
    }
    const bucket = createHmac("sha256", salt).update(ip).digest("hex").slice(0, 16);
    const hits = (bursts.get(bucket) ?? 0) + 1;
    if (hits > limit || bursts.size >= 10000) return true;
    bursts.set(bucket, hits);
    return false;
  };
}

// Plain text spares browsers an extra check request. Callers rely on sameOrigin, not the type, to refuse other sites.
export const isJsonOrText = (request: Request) =>
  /^(application\/json|text\/plain)\b/i.test(request.headers.get("content-type") ?? "");

export async function readJsonBody(request: Request, maxBytes: number):
  Promise<{ status: 400 | 413 } | { data: Record<string, unknown> | null }> {
  if (!request.body) return { status: 400 };
  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBytes);
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (size + value.length > bytes.length) {
        await reader.cancel();
        return { status: 413 };
      }
      bytes.set(value, size);
      size += value.length;
    }
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
    const data = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
    return { data };
  } catch {
    return { status: 400 };
  }
}
