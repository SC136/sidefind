import { createHash, timingSafeEqual } from "node:crypto";

export const noCache = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

// Only the explicit, loopback-bound development launcher enables the local file store.
export function localAdmin(headers: Pick<Headers, "get">) {
  return process.env.NODE_ENV === "development" && process.env.SIDEFIND_LOCAL_PREVIEW === "1" &&
    !process.env.VERCEL && !process.env.PLAYERCRATE_ADMIN_SHA256 &&
    /^(127\.0\.0\.1|localhost):3000$/.test(headers.get("host") ?? "");
}

export function authorize(headers: Pick<Headers, "get">) {
  const hash = process.env.PLAYERCRATE_ADMIN_SHA256;
  if (!hash || !/^[a-f0-9]{64}$/.test(hash)) return new Response("Admin access is unavailable.", { status: 503, headers: noCache });
  const auth = headers.get("authorization");
  if (auth?.startsWith("Basic ")) {
    const login = Buffer.from(auth.slice(6), "base64").toString("utf8");
    const actual = createHash("sha256").update(login).digest();
    if (timingSafeEqual(actual, Buffer.from(hash, "hex"))) return null;
  }
  return new Response("Sign in to Sidefind Admin.", {
    status: 401, headers: { ...noCache, "WWW-Authenticate": 'Basic realm="Sidefind Admin", charset="UTF-8"' },
  });
}
