import { createBurstLimiter, isJsonOrText, readJsonBody, sameOrigin } from "../../../lib/request";
import { reviewStatus, saveSuggestion } from "../../../lib/suggestions";

export const runtime = "nodejs";
const throttled = createBurstLimiter(10);
const throttledStatus = createBurstLimiter(10);
const site = process.env.SIDEFIND_SITE_ORIGIN;
const json = (body: Record<string, unknown>, status: number) =>
  Response.json(body, { status, headers: {
    "Cache-Control": "no-store", ...(site ? { "Access-Control-Allow-Origin": site } : {}),
  } });

// The Discord bot asks what became of the suggestions it sent.
export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.get("ids")?.split(",") ?? [];
  if (!ids.length || ids.length > 50 || !ids.every(id => /^[a-f0-9]{64}$/.test(id))) {
    return json({ error: "Send up to 50 suggestion ids." }, 400);
  }
  if (throttledStatus(request)) return json({ error: "Try again in a minute." }, 429);
  try {
    return json({ statuses: Object.fromEntries(await Promise.all(
      ids.map(async id => [id, await reviewStatus(id) ?? "Pending"]),
    )) }, 200);
  } catch {
    return json({ error: "Could not read review statuses." }, 503);
  }
}

export async function POST(request: Request) {
  if (!isJsonOrText(request)) {
    return json({ error: "Send the form as JSON." }, 415);
  }
  if (!sameOrigin(request)) {
    return json({ error: "Submit suggestions from the Sidefind website." }, 403);
  }
  if (throttled(request)) {
    return json({ error: "Too many suggestions. Try again in a minute." }, 429);
  }
  const body = await readJsonBody(request, 8192);
  if ("status" in body) {
    return json(
      { error: body.status === 413 ? "Suggestion is too large." : "Check the app name, website and note." },
      body.status,
    );
  }
  const payload = body.data;
  const name = typeof payload?.name === "string" ? payload.name.trim() : "";
  const note = typeof payload?.note === "string" ? payload.note.trim() : "";
  const address = typeof payload?.url === "string" ? payload.url.trim() : "";
  if (!name || name.length > 100 || note.length > 600 || !address || address.length > 2048) {
    return json({ error: "Check the app name, website and note." }, 400);
  }
  let url: URL;
  try {
    url = new URL(address);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error();
  } catch {
    return json({ error: "Enter a complete http or https website address." }, 400);
  }
  url.hash = "";
  // A Discord message id, sent by the bot so the dashboard can link back to the post.
  const discord = typeof payload?.discord === "string" && /^\d{17,20}$/.test(payload.discord) ? payload.discord : undefined;
  try {
    await saveSuggestion({
      name, url: url.href, note, submittedAt: new Date().toISOString(), discord,
    });
    return json({ received: true }, 200);
  } catch {
    return json({ error: "Your suggestion could not be saved. Try again." }, 503);
  }
}
