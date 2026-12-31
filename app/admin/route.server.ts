import { authorize, localAdmin, noCache } from "../../lib/admin";
import { head, put } from "@vercel/blob";
import { isStatus } from "./suggestions/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Keep the Basic authentication challenge at /admin for both dashboards.
export function GET(request: Request) {
  const denied = !localAdmin(request.headers) && authorize(request.headers);
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  const status = params.get("status");
  const path = params.get("next") === "analytics" ? "/admin/analytics" :
    "/admin/suggestions" + (isStatus(status) ? "?status=" + status : "");
  return new Response(null, { status: 303, headers: { ...noCache, Location: path } });
}

export async function POST(request: Request) {
  if (process.env.SIDEFIND_LOCAL_PREVIEW === "1") return new Response(null, { status: 403, headers: noCache });
  const denied = authorize(request.headers);
  if (denied) return denied;
  if (request.headers.get("origin") !== new URL(request.url).origin ||
      !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return new Response("Unsupported request.", { status: 403, headers: noCache });
  }
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const status = form.get("status");
  if (!/^[a-f0-9]{64}$/.test(id) || !isStatus(status)) {
    return new Response("Invalid review update.", { status: 400, headers: noCache });
  }
  try {
    await head(`suggestions/${id}.json`);
    await put(`reviews/${id}.json`, JSON.stringify({ status, reviewedAt: new Date().toISOString() }), {
      access: "private", contentType: "application/json", allowOverwrite: true, addRandomSuffix: false,
    });
    return new Response(null, { status: 204, headers: noCache });
  } catch {
    return new Response("Could not save review status.", { status: 503, headers: noCache });
  }
}
