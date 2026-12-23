import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { invite } from "../discord.json";
import { blank, dayKey, dates, record, type Day, type Sample } from "./report";
import type { Event } from "./events";

export const preview = process.env.NODE_ENV === "development" && process.env.SIDEFIND_LOCAL_PREVIEW === "1" && !process.env.VERCEL;
export const collecting = preview || (process.env.NEXT_PUBLIC_SIDEFIND_ANALYTICS === "1" && !!process.env.BLOB_READ_WRITE_TOKEN);
const folder = join(process.cwd(), "work", process.env.SIDEFIND_TEST === "1" ? "analytics-test" : "analytics", invite);
const path = (day: string) => "analytics/" + invite + "/" + day + ".json";

async function remote(day: string) {
  const result = await get(path(day), { access: "private", useCache: false });
  if (!result) return null;
  if (result.statusCode !== 200) throw Error("Unexpected analytics response");
  return { data: await new Response(result.stream).json() as Day, etag: result.blob.etag };
}

function local(day: string) {
  const file = join(folder, day + ".json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Day : null;
}

export async function save(event: Event | Sample) {
  const day = dayKey("at" in event ? event.at : Date.now());
  if (preview) {
    // Single loopback dev server. No network calls or production storage in this branch.
    mkdirSync(folder, { recursive: true });
    const data = local(day) ?? blank();
    record(data, event);
    const file = join(folder, day + ".json");
    writeFileSync(file + ".tmp", JSON.stringify(data));
    renameSync(file + ".tmp", file);
    return;
  }
  for (let attempt = 0; ; attempt++) {
    const current = await remote(day);
    const data = current?.data ?? blank();
    record(data, event);
    try {
      await put(path(day), JSON.stringify(data), {
        access: "private", addRandomSuffix: false, contentType: "application/json", ttlDays: 35,
        ...(current ? { ifMatch: current.etag } : { allowOverwrite: false }),
      });
      return;
    } catch (error) {
      // A concurrent writer may have created the day or advanced its ETag.
      if (attempt >= 4 || (current && !(error instanceof BlobPreconditionFailedError))) throw error;
      await new Promise(resolve => setTimeout(resolve, 50 * (attempt + 1) + Math.random() * 100));
    }
  }
}

export async function loadDays(now: number) {
  const rows = new Map<string, Day>();
  const keys = dates(now, 31);
  await Promise.all(keys.map(async day => {
    const data = preview ? local(day) : (await remote(day))?.data;
    if (data) rows.set(day, data);
  }));
  return rows;
}
