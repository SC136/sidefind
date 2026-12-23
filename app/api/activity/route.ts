import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { parseEvent } from "../../../lib/analytics/events";
import { collecting, preview, save } from "../../../lib/analytics/store";
import { getAllApps } from "../../../lib/catalog";
import { invite } from "../../../lib/discord.json";

export const runtime = "nodejs";
const ids = new Set(getAllApps().map(app => app.id));
const response = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

// Best effort burst protection per running function. Discard the map and salt every minute.
let minute = 0;
let salt = randomBytes(16);
const bursts = new Map<string, number>();
function throttled(request: Request) {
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
  if (hits > 90 || bursts.size >= 10000) return true;
  bursts.set(bucket, hits);
  return false;
}

function authorized(request: Request) {
  const secret = process.env.SIDEFIND_SYNC_KEY;
  if (!secret || secret.length < 32) return false;
  const auth = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + secret);
  return auth.length === expected.length && timingSafeEqual(auth, expected);
}

export async function POST(request: Request) {
  if (!collecting) return response(503);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return response(415);
  if (!request.body) return response(400);
  const reader = request.body.getReader();
  const bytes = new Uint8Array(512);
  let size = 0;
  let payload: Record<string, unknown> | null;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (size + value.length > bytes.length) {
        await reader.cancel();
        return response(413);
      }
      bytes.set(value, size);
      size += value.length;
    }
    payload = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
  } catch { return response(400); }
  try {
    if (payload?.kind === "snapshot") {
      if (!authorized(request)) return response(401);
      if (payload.invite !== invite || typeof payload.uses !== "number" || !Number.isSafeInteger(payload.uses) || payload.uses < 0) return response(400);
      await save({ at: Date.now(), uses: payload.uses });
    } else {
      // Next may normalize a loopback request URL to localhost. Match the browser's actual Host.
      const origin = new URL(request.url).protocol + "//" + request.headers.get("host");
      if (request.headers.get("origin") !== origin ||
          (request.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin") return response(403);
      const event = parseEvent(payload, ids);
      if (!event || (!preview && event.kind === "page")) return response(400);
      if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return response(204);
      if (throttled(request)) return response(429);
      await save(event);
    }
    return response(204);
  } catch { return response(503); }
}
