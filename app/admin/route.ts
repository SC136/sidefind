import { createHash, timingSafeEqual } from "node:crypto";
import { get, head, list, put } from "@vercel/blob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const statuses = ["Pending", "Shortlisted", "Declined", "Added"] as const;
const noCache = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const escape = (text: string) => text.replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

function authorize(request: Request) {
  const hash = process.env.PLAYERCRATE_ADMIN_SHA256;
  if (!hash || !/^[a-f0-9]{64}$/.test(hash)) return new Response("Admin access is unavailable.", { status: 503, headers: noCache });
  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Basic ")) {
    const login = Buffer.from(auth.slice(6), "base64").toString("utf8");
    const actual = createHash("sha256").update(login).digest();
    if (timingSafeEqual(actual, Buffer.from(hash, "hex"))) return null;
  }
  return new Response("Sign in to review suggestions.", {
    status: 401, headers: { ...noCache, "WWW-Authenticate": 'Basic realm="Sidefind Admin", charset="UTF-8"' },
  });
}

async function readJson(path: string) {
  const blob = await get(path, { access: "private", useCache: false });
  return blob?.statusCode === 200 ? new Response(blob.stream).json() : null;
}

export async function GET(request: Request) {
  const denied = authorize(request);
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  const cursor = params.get("cursor") || undefined;
  const filter = params.get("status") || "";
  try {
    const page = await list({ prefix: "suggestions/", limit: 20, cursor });
    const entries = await Promise.all(page.blobs.map(async blob => {
      const id = /^suggestions\/([a-f0-9]{64})\.json$/.exec(blob.pathname)?.[1];
      if (!id) return "";
      const [value, review] = await Promise.all([readJson(blob.pathname), readJson(`reviews/${id}.json`)]) as [
        { name: string; url: string; note: string; submittedAt: string } | null, { status?: string } | null,
      ];
      if (!value) return "";
      const status = review?.status ?? "Pending";
      if (filter && status !== filter) return "";
      const url = new URL(value.url);
      const link = ["https:", "http:"].includes(url.protocol)
        ? `<a href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">${escape(url.href)}</a>` : "";
      return `<article><header><h2>${escape(value.name)}</h2><span>${escape(status)}</span></header>
        <time>${escape(value.submittedAt)}</time><p>${link}</p>
        ${value.note ? `<p class="note">${escape(value.note)}</p>` : ""}
        <form method="post" action="/admin"><input type="hidden" name="id" value="${id}">
          <input type="hidden" name="statusFilter" value="${escape(filter)}"><input type="hidden" name="cursor" value="${escape(cursor ?? "")}">
          <label>Review status <select name="status">${statuses.map(option =>
            `<option${option === status ? " selected" : ""}>${option}</option>`).join("")}</select></label>
          <button>Save status</button>
        </form></article>`;
    }));
    const next = new URLSearchParams({ status: filter, cursor: page.cursor ?? "" });
    return html(`<h1>App suggestions</h1><p>Review suggestions from the Sidefind directory. Mark apps as added after updating the catalog.</p>
      <nav aria-label="Filter suggestions">${["", ...statuses].map(status =>
        `<a${filter === status ? ' aria-current="page"' : ""} href="/admin?${new URLSearchParams({ status })}">${status || "All"}</a>`).join("")}</nav>
      ${params.has("saved") ? '<p role="status">Review status saved.</p>' : ""}
      ${entries.filter(Boolean).join("") || "<p>No matching suggestions on this page.</p>"}
      <nav aria-label="Pages">${cursor ? `<a href="/admin?${new URLSearchParams({ status: filter })}">First page</a>` : ""}
      ${page.hasMore ? `<a href="/admin?${next}">Next page</a>` : ""}</nav>`);
  } catch {
    return html("<h1>Could not load suggestions</h1><p><a href='/admin'>Try again</a></p>", 503);
  }
}

export async function POST(request: Request) {
  const denied = authorize(request);
  if (denied) return denied;
  if (request.headers.get("origin") !== new URL(request.url).origin ||
      !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return new Response("Unsupported request.", { status: 403, headers: noCache });
  }
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!/^[a-f0-9]{64}$/.test(id) || !statuses.some(option => option === status)) {
    return html("<h1>Invalid review update</h1><a href='/admin'>Return to suggestions</a>", 400);
  }
  try {
    await head(`suggestions/${id}.json`);
    await put(`reviews/${id}.json`, JSON.stringify({ status, reviewedAt: new Date().toISOString() }), {
      access: "private", contentType: "application/json", allowOverwrite: true, addRandomSuffix: false,
    });
    const query = new URLSearchParams({ status: String(form.get("statusFilter") ?? ""), cursor: String(form.get("cursor") ?? ""), saved: "1" });
    return new Response(null, { status: 303, headers: { ...noCache, Location: `/admin?${query}` } });
  } catch {
    return html("<h1>Could not save review status</h1><p><a href='/admin'>Return to suggestions</a></p>", 503);
  }
}

function html(content: string, status = 200) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Sidefind Admin</title>
    <link rel="stylesheet" href="/admin.css"></head><body><main><a class="brand" href="/">Sidefind</a>${content}</main></body></html>`, {
    status,
    headers: {
      ...noCache,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
      "Referrer-Policy": "no-referrer",
    },
  });
}
