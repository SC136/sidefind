import { timingSafeEqual } from "node:crypto";
import { parseEvent } from "../../../lib/analytics/events";
import { collecting, save } from "../../../lib/analytics/store";
import { getAllApps } from "../../../lib/catalog";
import { invite } from "../../../lib/discord.json";

export const runtime = "nodejs";
const ids = new Set(getAllApps().map(app => app.id));
const response = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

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
      if (!event) return response(400);
      await save(event);
    }
    return response(204);
  } catch { return response(503); }
}
