import type { Event, Placement } from "./events";

export type Counts = Record<string, number>;
export type Sample = { uses: number; at: number };
export type Day = {
  pages: number; audience: string; sources: Counts; views: Counts; repos: Counts; showAll: number;
  searches: number; empty: number; terms: Counts; misses: Counts; clicks: Record<Placement, number>;
  support: Counts;
  first?: Sample; last?: Sample; reset?: boolean;
};

export function blank(): Day {
  return {
    pages: 0, audience: "", sources: {}, views: {}, repos: {}, showAll: 0, searches: 0, empty: 0, terms: {}, misses: {},
    clicks: { header: 0, banner: 0, empty: 0 }, support: {},
  };
}

export function dayKey(time: number) {
  return new Date(time + 330 * 60000).toISOString().slice(0, 10);
}
export function dates(now: number, length: number) {
  return Array.from({ length }, (_, i) => dayKey(now - (length - 1 - i) * 86400000));
}

function count(map: Counts, key: string, amount = 1, limit = Infinity) {
  if (Object.hasOwn(map, key)) map[key] += amount;
  else if (key && Object.keys(map).length < limit) map[key] = amount;
}

export function record(day: Day, event: Event | Sample) {
  if ("uses" in event) {
    if (day.last && event.at <= day.last.at) return;
    if (day.last && event.uses < day.last.uses) day.reset = true;
    day.first ??= event;
    day.last = event;
    return;
  }
  switch (event.kind) {
    case "page": {
      day.pages++;
      count(day.sources, event.source, 1, 150);
      if (event.bucket !== null) {
        const bits = day.audience ? Buffer.from(day.audience, "base64") : Buffer.alloc(8192);
        bits[event.bucket >> 3] |= 1 << (event.bucket & 7);
        day.audience = bits.toString("base64");
      }
      break;
    }
    case "discord": day.clicks[event.placement]++; break;
    case "support": count(day.support ??= {}, event.placement); break;
    case "showAll": day.showAll = (day.showAll ?? 0) + 1; break;
    case "view": count(day.views, event.id); break;
    case "repo": count(day.repos, event.id); break;
    case "search":
      day.searches++;
      count(day.terms, event.term, 1, 500);
      if (event.empty) {
        day.empty++;
        count(day.misses, event.term, 1, 500);
      }
  }
}

// Linear counting estimates distinct browsers from occupied buckets. No event history per visitor.
function mergeAudience(bits: Buffer, audience: string) {
  const incoming = Buffer.from(audience, "base64");
  for (let i = 0; i < incoming.length; i++) bits[i] |= incoming[i];
}
function estimate(bits: Buffer, pages: number) {
  let used = 0;
  for (const byte of bits) for (let n = byte; n; n &= n - 1) used++;
  return used && used < 65536 ? Math.min(pages, Math.round(-65536 * Math.log1p(-used / 65536))) : null;
}

function discovery(day: Day) {
  const sum = (counts: Counts) => Object.values(counts).reduce((a, b) => a + b, 0);
  return { opens: sum(day.views), appsOpened: Object.keys(day.views).length, repoClicks: sum(day.repos), supportClicks: sum(day.support ?? {}), showAll: day.showAll ?? 0 };
}

export function report(rows: Map<string, Day>, now: number, length: number) {
  const [before, ...keys] = dates(now, length + 1);
  const totals = blank();
  const audience = Buffer.alloc(8192);
  let previous = rows.get(before)?.last;
  let latest = previous;
  let uses = 0, covered = 0, matchedClicks = 0, gaps = 0;
  const series = keys.map(date => {
    const stored = rows.get(date);
    const d = stored ?? blank();
    for (const field of ["sources", "views", "repos", "terms", "misses", "clicks", "support"] as const) {
      for (const [key, n] of Object.entries(d[field] ?? {})) count(totals[field], key, n);
    }
    totals.pages += d.pages;
    totals.showAll += d.showAll ?? 0;
    totals.searches += d.searches;
    totals.empty += d.empty;
    mergeAudience(audience, d.audience);
    const clicks = d.clicks.header + d.clicks.banner + d.clicks.empty;
    // Baseline at the previous day's close, or the first reading if monitoring just started.
    // Never credit growth across an unobserved day or a counter reset to the day it reappears.
    const baseline = previous ?? d.first;
    const reset = d.reset || (previous && d.first && d.first.uses < previous.uses);
    const delta = baseline && d.last && !reset && (previous || d.last.at > baseline.at)
      ? d.last.uses - baseline.uses : null;
    if (d.last && (reset || (!previous && latest))) gaps++;
    if (delta !== null) {
      covered++;
      uses += delta;
      matchedClicks += clicks;
    }
    previous = d.last;
    latest = d.last ?? latest;
    return { date, recorded: !!stored, clicks, uses: delta, pages: d.pages, searches: d.searches, empty: d.empty, ...discovery(d) };
  });
  const clicks = series.reduce((n, d) => n + d.clicks, 0);
  const { pages, views, repos, searches, empty, terms, misses, sources } = totals;
  return { series, clicks, placements: totals.clicks, support: totals.support, uses: covered ? uses : null, covered, gaps, latest,
    conversion: matchedClicks ? 100 * uses / matchedClicks : null,
    pages, visitors: estimate(audience, pages), views, repos, searches, empty, terms, misses, sources, ...discovery(totals) };
}
export type Report = ReturnType<typeof report>;
