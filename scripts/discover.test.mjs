import assert from "node:assert/strict";
import { test } from "node:test";
import { discover } from "../lib/discover.ts";

const STREAMING = "Streaming clients";
const LIBRARY = "Personal library";
const SELF_HOSTED = "Self-hosted";

function repo(stars, release) {
  return { stars, ...(release ? { lastRelease: { date: release } } : {}) };
}

function listing(id, category, { name = id, categories = [category], added = "2026-01-01", checked = added, github } = {}) {
  const app = { id, name, categories, checked };
  if (added !== null) app.added = added;
  if (github !== undefined) app.github = github;
  return app;
}

const ids = apps => apps.map(app => app.id);

function assertPreservesAll(result, input) {
  assert.equal(result.length, input.length);
  assert.deepEqual([...ids(result)].sort(), [...ids(input)].sort());
  assert.equal(new Set(ids(result)).size, result.length);
}

test("first round picks popular, newly added, then latest releases by category", () => {
  const apps = [
    listing("s-mid", STREAMING, { categories: [STREAMING, "BitChord Forks"], added: "2026-05-01", github: repo(500, "2026-08-01") }),
    listing("h-new", SELF_HOSTED, { added: "2026-08-10", github: repo(150, "2026-03-01") }),
    listing("l-rel", LIBRARY, { added: "2025-02-01", github: repo(40, "2026-10-20") }),
    listing("s-popular", STREAMING, { added: "2026-09-20", github: repo(900, "2026-12-20") }),
    listing("h-mid", SELF_HOSTED, { added: "2026-07-01", github: repo(400, "2026-10-01") }),
    listing("l-new", LIBRARY, { added: "2026-09-05", github: repo(200, "2026-11-15") }),
    listing("s-rel", STREAMING, { added: "2025-01-01", github: repo(50, "2026-11-01") }),
    listing("h-rel", SELF_HOSTED, { added: "2025-03-01", github: repo(30, "2026-12-01") }),
    listing("l-popular", LIBRARY, { added: "2026-01-10", github: repo(800, "2026-01-10") }),
    listing("s-new", STREAMING, { added: "2026-08-01", github: repo(100, "2026-10-01") }),
    listing("h-popular", SELF_HOSTED, { added: "2026-02-01", github: repo(700, "2026-02-01") }),
    listing("l-mid", LIBRARY, { categories: [LIBRARY, SELF_HOSTED, "BitChord Forks"], added: "2026-06-01", github: repo(300, "2026-09-01") }),
  ];

  const result = discover(apps);
  const order = ids(result);

  // s-popular and l-new also top a later queue and must be skipped there.
  assert.deepEqual(order.slice(0, 9), [
    "s-popular", "l-popular", "h-popular",
    "s-new", "l-new", "h-new",
    "s-rel", "l-rel", "h-rel",
  ]);
  assert.deepEqual(order, [
    "s-popular", "l-popular", "h-popular",
    "s-new", "l-new", "h-new",
    "s-rel", "l-rel", "h-rel",
    "s-mid", "l-mid", "h-mid",
  ]);
  assertPreservesAll(result, apps);
});

test("missing category groups are skipped without dropping extra-tagged apps", () => {
  const apps = [
    listing("s-pop", STREAMING, { added: "2026-01-01", github: repo(300, "2026-01-01") }),
    listing("h-new", SELF_HOSTED, { added: "2026-06-01", github: repo(30, "2026-02-02") }),
    listing("s-new", STREAMING, { categories: [STREAMING, "BitChord Forks"], added: "2026-07-01", github: repo(20, "2026-02-01") }),
    listing("s-rel", STREAMING, { added: "2025-01-01", github: repo(10, "2026-08-01") }),
    listing("h-pop", SELF_HOSTED, { categories: [SELF_HOSTED, LIBRARY], added: "2026-01-02", github: repo(200, "2026-01-02") }),
    listing("h-rel", SELF_HOSTED, { added: "2025-02-01", github: repo(5, "2026-09-01") }),
  ];

  const result = discover(apps);
  assert.deepEqual(ids(result), ["s-pop", "h-pop", "s-new", "h-new", "s-rel", "h-rel"]);
  assertPreservesAll(result, apps);
  assert.deepEqual(discover([]), []);
});

test("missing github, added, and release metadata never invents releases or drops listings", () => {
  const apps = [
    listing("popular", STREAMING, { added: "2026-01-01", github: repo(500) }),
    listing("actual-release", STREAMING, { added: "2025-01-01", github: repo(2, "2026-02-01") }),
    listing("fresh-no-repo", STREAMING, { added: "2026-03-10", checked: "2026-03-11" }),
    listing("release-loser", STREAMING, { added: "2026-02-15", github: repo(100, "2025-06-01") }),
    listing("stars-only", STREAMING, { added: "2026-02-20", github: repo(120) }),
    listing("checked-only", STREAMING, { added: null, checked: "2026-04-01" }),
  ];

  const result = discover(apps);
  assert.deepEqual(ids(result), [
    "popular", "checked-only", "actual-release",
    "stars-only", "fresh-no-repo", "release-loser",
  ]);
  assertPreservesAll(result, apps);
});

test("equal metadata resolves deterministically by name and input is not mutated", () => {
  const apps = [
    listing("s-delta", STREAMING, { name: "Delta", added: "2026-01-01", github: repo(5, "2026-05-01") }),
    listing("l-gamma", LIBRARY, { name: "Cirrus", added: "2026-01-01", github: repo(5, "2026-05-01") }),
    listing("s-beta", STREAMING, { name: "Beta", added: "2026-06-01", github: repo(10, "2026-04-01") }),
    listing("l-alpha", LIBRARY, { name: "Aurora", added: "2026-03-01", github: repo(100, "2026-03-01") }),
    listing("l-delta", LIBRARY, { name: "Dawn", added: "2026-01-01", github: repo(5, "2026-05-01") }),
    listing("s-alpha", STREAMING, { name: "Alpha", added: "2026-03-01", github: repo(100, "2026-03-01") }),
    listing("l-beta", LIBRARY, { name: "Boreal", added: "2026-06-01", github: repo(10, "2026-04-01") }),
    listing("s-gamma", STREAMING, { name: "Gamma", added: "2026-01-01", github: repo(5, "2026-05-01") }),
  ];
  const original = structuredClone(apps);
  const result = discover(apps);

  assert.deepEqual(ids(result), [
    "s-alpha", "l-alpha",
    "s-beta", "l-beta",
    "s-delta", "l-gamma",
    "s-gamma", "l-delta",
  ]);
  assert.deepEqual(apps, original);
  assert.notStrictEqual(result, apps);
  assert.deepEqual(discover(apps), result);
  assertPreservesAll(result, apps);
});
