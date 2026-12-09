import { saveSuggestion } from "../../../lib/suggestions";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ error: "Send the form as JSON." }, { status: 415 });
  }
  const payload = await request.json().catch(() => null) as Record<string, unknown> | null;
  const name = typeof payload?.name === "string" ? payload.name.trim() : "";
  const note = typeof payload?.note === "string" ? payload.note.trim() : "";
  const address = typeof payload?.url === "string" ? payload.url.trim() : "";
  if (!name || name.length > 100 || note.length > 600 || !address || address.length > 2048) {
    return Response.json({ error: "Check the app name, website and note." }, { status: 400 });
  }
  let url: URL;
  try {
    url = new URL(address);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error();
  } catch {
    return Response.json({ error: "Enter a complete http or https website address." }, { status: 400 });
  }
  url.hash = "";
  try {
    await saveSuggestion({
      name, url: url.href, note, submittedAt: new Date().toISOString(),
    });
    return Response.json({ received: true }, { status: 200 });
  } catch {
    return Response.json({ error: "Your suggestion could not be saved. Try again." }, { status: 503 });
  }
}
