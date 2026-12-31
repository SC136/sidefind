import { createBurstLimiter, isJsonOrText, readJsonBody, sameOrigin } from "../../../lib/request";
import { saveSuggestion } from "../../../lib/suggestions";

export const runtime = "nodejs";
const throttled = createBurstLimiter(10);
const site = process.env.SIDEFIND_SITE_ORIGIN;
const json = (body: Record<string, unknown>, status: number) =>
  Response.json(body, { status, headers: {
    "Cache-Control": "no-store", ...(site ? { "Access-Control-Allow-Origin": site } : {}),
  } });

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
  try {
    await saveSuggestion({
      name, url: url.href, note, submittedAt: new Date().toISOString(),
    });
    return json({ received: true }, 200);
  } catch {
    return json({ error: "Your suggestion could not be saved. Try again." }, 503);
  }
}
