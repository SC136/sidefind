import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { get, list } from "@vercel/blob";
import { RefreshCw } from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authorize, localAdmin } from "../../../lib/admin";
import { AdminHeader } from "../header";
import { isStatus, type Entry } from "./types";
import ReviewQueue from "./queue";
import "../dashboard.css";
import "./suggestions.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Suggestions · Sidefind Admin", robots: { index: false, follow: false } };

async function readJson(path: string) {
  const blob = await get(path, { access: "private", useCache: false });
  return blob?.statusCode === 200 ? new Response(blob.stream).json() : null;
}

async function loadEntries(local: boolean): Promise<Entry[]> {
  if (local) {
    const file = join(process.cwd(), "work", "suggestions-preview.json");
    return JSON.parse(await readFile(file, "utf8"));
  }
  const entries: Entry[] = [];
  let cursor: string | undefined;
  // Blob keys are URL hashes. Read every page before counting or sorting.
  do {
    const page = await list({ prefix: "suggestions/", limit: 1000, cursor });
    for (let i = 0; i < page.blobs.length; i += 12) {
      await Promise.all(page.blobs.slice(i, i + 12).map(async ({ pathname }) => {
        const id = /^suggestions\/([a-f0-9]{64})\.json$/.exec(pathname)?.[1];
        if (!id) return;
        const [value, review] = await Promise.all([readJson(pathname), readJson(`reviews/${id}.json`)]) as [
          Omit<Entry, "id" | "status"> | null, { status?: string } | null,
        ];
        if (!value) return;
        const { name, url, note, submittedAt, discord } = value;
        entries.push({ id, name, url, note, submittedAt, discord, status: isStatus(review?.status) ? review.status : "Pending" });
      }));
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return entries;
}

export default async function Suggestions({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const request = await headers();
  const local = localAdmin(request);
  if (!local && authorize(request)) redirect("/admin");
  const { status } = await searchParams;
  const entries = await loadEntries(local).catch(() => null);
  return <div className="insights">
    <AdminHeader section="suggestions" />
    <main className="dash-wrap">
      <div className="dash-title">
        <div>
          <h1>Suggestions<span>.</span></h1>
          <p>Review submissions from the directory. Mark apps as added after publishing them.</p>
        </div>
        <div className="dash-tools">
          {local && <small>Local preview · Reload to reset</small>}
          <a className="queue-refresh" href="/admin" aria-label="Refresh suggestions" title="Refresh suggestions"><RefreshCw size={16}/></a>
        </div>
      </div>
      {entries ? <ReviewQueue initial={entries} local={local} initialFilter={isStatus(status) ? status : "All"}/> :
        <p className="collection-off" role="alert">Could not load suggestions. <a href="/admin">Try again</a></p>}
    </main>
  </div>;
}
