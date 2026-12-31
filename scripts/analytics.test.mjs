import assert from "node:assert/strict";
import { test } from "node:test";
import { blank, dates, dayKey, record, report } from "../lib/analytics/report.ts";
import { cleanTerm, parseEvent, referrer } from "../lib/analytics/events.ts";
import { parseTraffic } from "../lib/analytics/hub.ts";
import { decodeDay } from "../lib/analytics/redis.ts";

const now = Date.parse("2026-01-07T18:45Z");

test("Hub preserves UTC, period visitors, referral counts and measured zero days", () => {
  const series = Array.from({ length: 7 }, (_, i) => ({
    day: "2026-01-0" + (i + 1), visitors: i ? 4 : 0, pageviews: i ? 8 : 0,
  }));
  const body = { metric: "visitors", visitors: 12, pageviews: 48, series,
    breakdowns: { referrers: [{ key: "reddit.com", value: 5 }] } };
  const data = parseTraffic(body, 7);
  assert.equal(data.visitors, 12);
  assert.equal(data.sources["reddit.com"], 5);
  assert.equal(data.series[0].pageviews, 0);
  assert.equal(data.series.at(-1).day, "2026-01-07");
  assert.equal(dayKey(now), "2026-01-08");
  assert.throws(() => parseTraffic(body, 30));
  assert.throws(() => parseTraffic({ ...body, pageviews: undefined }, 7));
  assert.throws(() => parseTraffic({ ...body, series: series.map(() => series[0]) }, 7));
});

test("Redis counter fields map to existing daily reports without counting page views twice", () => {
  assert.equal(decodeDay([], blank()), null);
  const row = decodeDay(["first", JSON.stringify({ at: 10, uses: 2 }), "last", JSON.stringify({ at: 20, uses: 3 }),
    "discord:header", "2", "discord:banner", "3", "view:app", "7", "repo:app", "4",
    "searches", "2", "empty", "1", "term:radio", "2", "miss:radio", "1"], blank());
  const result = report(new Map([[dayKey(now), row]]), now, 7);
  assert.equal(result.pages, 0);
  assert.equal(result.clicks, 5);
  assert.equal(result.uses, 1);
  assert.equal(result.conversion, 20);
  assert.equal(result.views.app, 7);
  assert.equal(result.repos.app, 4);
  assert.equal(result.terms.radio, 2);
  assert.equal(result.misses.radio, 1);
  assert.throws(() => decodeDay(["first", "{}"], blank()));
});

test("discovery separates repeat opens, distinct apps and explicit Show all clicks", () => {
  const [first, second] = dates(now, 2);
  const initial = blank();
  delete initial.showAll; // Local data from before the new counter.
  record(initial, { kind: "view", id: "vlc" });
  const current = decodeDay(["view:vlc", "2", "view:fooyin", "1", "repo:vlc", "2", "showAll", "3"], blank());
  const click = parseEvent({ kind: "showAll", id: "ignored" }, new Set());
  assert.deepEqual(click, { kind: "showAll" });
  record(current, click);
  const result = report(new Map([[first, initial], [second, current]]), now, 2);
  assert.equal(result.opens, 4);
  assert.equal(result.appsOpened, 2);
  assert.equal(result.repoClicks, 2);
  assert.equal(result.showAll, 4);
  assert.deepEqual(result.series.map(d => d.appsOpened), [1, 2]);
  assert.deepEqual(result.series.map(d => d.showAll), [0, 4]);
});

test("support clicks are split by link and older days without them still load", () => {
  const [first, second] = dates(now, 2);
  const old = blank();
  delete old.support; // Local data from before the new counter.
  const row = decodeDay(["support:header", "2", "support:line", "3", "support:other", "9"], blank());
  const parse = raw => parseEvent(raw, new Set());
  assert.equal(parse({ kind: "support", placement: "banner" }), null);
  assert.equal(parse({ kind: "support" }), null);
  record(row, parse({ kind: "support", placement: "footer", extra: 1 }));
  const result = report(new Map([[first, old], [second, row]]), now, 2);
  assert.deepEqual(result.support, { header: 2, line: 3, footer: 1 });
  assert.equal(result.supportClicks, 6);
  assert.equal(result.clicks, 0);
  assert.deepEqual(result.series.map(d => d.supportClicks), [0, 6]);
});

test("windows end today and use Indian midnight", () => {
  assert.equal(dayKey(Date.parse("2026-01-07T18:29:59Z")), "2026-01-07");
  assert.equal(dayKey(Date.parse("2026-01-07T18:30:00Z")), "2026-01-08");
  assert.equal(dates(now, 7)[0], "2026-01-02");
  assert.equal(dates(now, 30)[0], "2025-12-10");
  const rows = new Map(dates(now, 31).map(d => [d, { ...blank(), pages: 1 }]));
  for (const n of [7, 30]) assert.equal(report(rows, now, n).pages, n);
});

function withSamples(values) {
  return new Map(dates(now, values.length).map((date, i) => {
    const row = blank();
    for (const [at, uses] of values[i].entries()) record(row, { at, uses });
    return [date, row];
  }));
}

test("a window uses the previous day's closing count and only compares sampled days", () => {
  const rows = withSamples([[100], [102, 104], [104]]);
  rows.get("2026-01-07").clicks.header = 9;
  rows.get("2026-01-08").clicks.banner = 2;
  const result = report(rows, now, 2);
  assert.equal(result.uses, 4);
  assert.equal(result.clicks, 11);
  assert.equal(result.conversion, 400 / 11);
  assert.equal(result.latest.uses, 104);
  assert.deepEqual(result.series.map(d => d.uses), [4, 0]);
});

test("missing samples and resets never synthesize growth or negative uses", () => {
  const rows = withSamples([[97, 100], [], [106, 108], [3], [6], [8, 1], [5]]);
  const result = report(rows, now, 7);
  assert.deepEqual(result.series.map(d => d.uses), [3, null, 2, null, 3, null, 4]);
  assert.equal(result.uses, 12);
  assert.equal(result.conversion, null);
  assert.equal(result.gaps, 3);
  assert.equal(report(new Map(), now, 7).uses, null);
});

test("a single baseline is not a measured zero and a reset before recovery is still detected", () => {
  const initial = withSamples([[40]]);
  initial.get("2026-01-08").clicks.header = 4;
  const baseline = report(initial, now, 7);
  assert.equal(baseline.uses, null);
  assert.equal(baseline.latest.uses, 40);
  assert.equal(baseline.conversion, null);
  const recovered = report(withSamples([[40], [2, 46], [49]]), now, 2);
  assert.deepEqual(recovered.series.map(d => d.uses), [null, 3]);
});

test("audience buckets deduplicate browsers across days without being sent to the UI", () => {
  const rows = withSamples([[], []]);
  for (const row of rows.values()) {
    for (const bucket of [0, 17, 65535, 17, null]) record(row, { kind: "page", source: "reddit.com", bucket });
  }
  const data = report(rows, now, 7);
  assert.equal(data.visitors, 3);
  assert.equal(data.pages, 10);
  assert.deepEqual(data.sources, { "reddit.com": 10 });
  assert.equal("audience" in data, false);
});

test("ingestion limits dimensions, strips extra attributes and excludes private-looking queries", () => {
  const parse = raw => parseEvent(raw, new Set(["vibra"]));
  assert.equal(parse({ kind: "snapshot", uses: 300 }), null);
  assert.equal(parse({ kind: "repo", id: "unknown" }), null);
  assert.equal(parse({ kind: "discord", placement: "other" }), null);
  assert.equal(parse({ kind: "page", source: "", bucket: 65536 }), null);
  assert.deepEqual(parse({ kind: "view", id: "vibra", extra: 123 }), { kind: "view", id: "vibra" });
  assert.equal(referrer("app.example.co.uk"), "example.co.uk");
  assert.equal(referrer("www.reddit.com"), "reddit.com");
  assert.equal(referrer("https://example.org/private"), "Other");
  assert.equal(cleanTerm("  YouTube    MUSIC "), "youtube music");
  for (const t of ["a@example.com", "https://example.org", "tel 1234567", "call 123 456 789", "x".repeat(42)]) assert.equal(cleanTerm(t), "");
  const row = blank();
  record(row, parse({ kind: "search", term: "a@example.com", empty: true }));
  record(row, parse({ kind: "search", term: "Jazz", empty: false }));
  assert.equal(row.empty, 1);
  assert.equal(row.searches, 2);
  assert.deepEqual(row.misses, {});
  assert.deepEqual(row.terms, { jazz: 1 });
});
