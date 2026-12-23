import type { Counts } from "./report";

export type Traffic = {
  pages: number;
  visitors: number;
  sources: Counts;
  series: { day: string; pageviews: number; visitors: number }[];
};
type Range = 7 | 30;

function count(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw Error("Missing traffic total");
  return value;
}

export function parseTraffic(body: unknown, days: Range): Traffic {
  const data = body as { metric: string; visitors: number; pageviews: number; series: Traffic["series"];
    breakdowns: { referrers: { key: string; value: number }[] } };
  if (data?.metric !== "visitors" || !Array.isArray(data.series) || data.series.length !== days ||
      !Array.isArray(data.breakdowns?.referrers)) throw Error("Invalid Hub response");
  const series = data.series.map(({ day, pageviews, visitors }, i) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) ||
        (i && Date.parse(day) - Date.parse(data.series[i - 1].day) !== 86400000)) throw Error("Invalid UTC series");
    return { day, pageviews: count(pageviews), visitors: count(visitors) };
  });
  const sources = Object.fromEntries(data.breakdowns.referrers
    .filter(row => typeof row.key === "string" && row.key.length > 0 && row.key.length <= 255)
    .map(({ key, value }) => [key, count(value)]));
  return { series, sources, visitors: count(data.visitors), pages: count(data.pageviews) };
}

// Only query Sidefind on the known Hub host. Never proxy arbitrary project IDs, URLs or auth headers.
const recent = new Map<Range, { until: number; data: Traffic }>();
async function traffic(days: Range) {
  const cached = recent.get(days);
  if (cached && cached.until > Date.now()) return cached.data;
  const password = process.env.SIDEFIND_HUB_PASSWORD;
  const project = process.env.VERCEL_PROJECT_ID;
  if (!password || !project) return null;
  const url = new URL("/api/stats", "https://analytics-hub-ashen.vercel.app");
  url.searchParams.set("id", "v:" + project);
  url.searchParams.set("days", String(days));
  const result = await fetch(url, {
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10500),
    headers: { Authorization: "Basic " + Buffer.from("sidefind:" + password).toString("base64") },
  });
  if (!result.ok) throw Error("Hub unavailable");
  const data = parseTraffic(await result.json(), days);
  recent.set(days, { until: Date.now() + 90000, data });
  return data;
}

export async function loadTraffic() {
  const [week, month] = await Promise.all([traffic(7).catch(() => null), traffic(30).catch(() => null)]);
  return { 7: week, 30: month };
}
