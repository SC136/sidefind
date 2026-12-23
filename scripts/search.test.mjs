import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { matchQuery, compatible } from "../lib/search.ts";

const apps = ["library", "streaming", "selfhosted", "bitchord-forks"].flatMap(file =>
  JSON.parse(readFileSync(new URL("../catalog/" + file + ".json", import.meta.url), "utf8")));

test("Mornye matches even when the active platform excludes it", () => {
  for (const term of ["morny", " Mornye ", "MORNYE local"]) {
    const matches = apps.filter(matchQuery(term));
    assert(matches.some(app => app.id === "mornye"));
    assert(!matches.some(app => compatible(app, "Web", "", [])));
  }
  assert(!apps.some(matchQuery("zzzztest")));
  assert(apps.some(matchQuery("ReChord")));
});

test("feature intersections require every selected capability", () => {
  const ratings = ["Song ratings", "Custom layouts"];
  const ids = apps.filter(app => compatible(app, "", "", ratings)).map(app => app.id);
  assert(ids.includes("fooyin"));
  assert(!ids.includes("folkbox"));
  assert(!ids.includes("kew"));
  assert(!ids.includes("mornye"));
  assert(apps.some(app => compatible(app, "Linux", "YouTube Music", ["Written in Rust", "Skins"])));
});

test("platform and source constraints still apply alongside feature tags", () => {
  const app = apps.find(app => app.id === "spotifry");
  assert(compatible(app, "Android", "Local files", []));
  assert(!compatible(app, "Linux", "Local files", []));
  assert(compatible(app, "Linux", "JioSaavn", []));
});
