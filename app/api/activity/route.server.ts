import { timingSafeEqual } from "node:crypto";
import { parseEvent } from "../../../lib/analytics/events";
import { collecting, preview, save } from "../../../lib/analytics/store";
import { getAllApps } from "../../../lib/catalog";
import { invite } from "../../../lib/discord.json";
import { createBurstLimiter, isJsonOrText, readJsonBody, sameOrigin } from "../../../lib/request";

export const runtime = "nodejs";
const ids = new Set(getAllApps().map(app => app.id));
const response = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
const throttled = createBurstLimiter(90);

function authorized(request: Request) {
  const secret = process.env.SIDEFIND_SYNC_KEY;
  if (!secret || secret.length < 32) return false;
  const auth = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + secret);
  return auth.length === expected.length && timingSafeEqual(auth, expected);
}

export async function POST(request: Request) {
  if (!collecting) return response(503);
  if (!isJsonOrText(request)) return response(415);
  const body = await readJsonBody(request, 512);
  if ("status" in body) return response(body.status);
  const payload = body.data;
  try {
    if (payload?.kind === "snapshot") {
      if (!authorized(request)) return response(401);
      if (payload.invite !== invite || typeof payload.uses !== "number" || !Number.isSafeInteger(payload.uses) || payload.uses < 0) return response(400);
      await save({ at: Date.now(), uses: payload.uses });
    } else {
      if (!sameOrigin(request)) return response(403);
      const event = parseEvent(payload, ids);
      if (!event || (!preview && event.kind === "page")) return response(400);
      if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return response(204);
      if (throttled(request)) return response(429);
      await save(event);
    }
    return response(204);
  } catch { return response(503); }
}
