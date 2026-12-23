import { decodeDay, readCounters, writeCounter } from "./redis";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { invite } from "../discord.json";
import { blank, dayKey, dates, record, type Day, type Sample } from "./report";
import type { Event } from "./events";

export const preview = process.env.NODE_ENV === "development" && process.env.SIDEFIND_LOCAL_PREVIEW === "1" && !process.env.VERCEL;
export const collecting = preview || (process.env.NEXT_PUBLIC_SIDEFIND_ANALYTICS === "1" && !!process.env.SIDEFIND_REDIS_URL && !!process.env.SIDEFIND_REDIS_TOKEN);
const folder = join(process.cwd(), "work", process.env.SIDEFIND_TEST === "1" ? "analytics-test" : "analytics", invite);
const key = (day: string) => "sidefind:v1:" + invite + ":" + day;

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
  await writeCounter(key(day), event);
}

export async function loadDays(now: number) {
  const rows = new Map<string, Day>();
  const days = dates(now, 31);
  const counters = preview ? null : await readCounters(days.map(key));
  days.forEach((day, index) => {
    const data = counters ? decodeDay(counters[index], blank()) : local(day);
    if (data) rows.set(day, data);
  });
  return rows;
}
