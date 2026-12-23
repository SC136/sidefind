import assert from "node:assert/strict";
import { test } from "node:test";
import { blank, dates, dayKey, record, report } from "../lib/analytics/report.ts";
import { cleanTerm, parseEvent, referrer } from "../lib/analytics/events.ts";

const now = Date.parse("2026-01-07T18:45Z");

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
  for (const t of ["a@example.com", "https://example.org", "tel 1234567", "x".repeat(42)]) assert.equal(cleanTerm(t), "");
  const row = blank();
  record(row, parse({ kind: "search", term: "a@example.com", empty: true }));
  record(row, parse({ kind: "search", term: "Jazz", empty: false }));
  assert.equal(row.empty, 1);
  assert.equal(row.searches, 2);
  assert.deepEqual(row.misses, {});
  assert.deepEqual(row.terms, { jazz: 1 });
});
