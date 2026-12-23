import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const files = ["library", "selfhosted", "streaming", "bitchord-forks"];
const categories = new Set(["Streaming clients", "Personal library", "Self-hosted", "Multi-source", "Tried & Tested", "BitChord Forks"]);
const platforms = new Set(["Android", "iOS", "Windows", "macOS", "Linux", "Web"]);
const features = new Set(["Custom layouts", "Playlist import & export", "Skins", "Song ratings", "Spotify-style layout", "Written in Rust"]);
const catalog = new Map();
const acceptedLicenses = new Set([
  "AGPL-3.0", "Apache-2.0", "BSD-2-Clause", "BSD-4-Clause", "CC0-1.0",
  "GPL-2.0", "GPL-2.0-only", "GPL-2.0-or-later", "GPL-3.0", "GPL-3.0-only",
  "GPL-3.0-or-later", "LGPL-3.0-only", "LGPL-3.0-or-later", "MIT", "MPL-2.0",
]);
let screenshots = 0;

function checkText(value, label) {
  assert(typeof value === "string" && value.trim(), label);
}

function checkUrl(value, label) {
  checkText(value, label);
  assert.equal(new URL(value).protocol, "https:", label);
}

function checkDate(value, label) {
  checkText(value, label);
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/, label);
  const parsed = new Date(`${value}T00:00:00Z`);
  assert(Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(value), label);
}

for (const file of files) {
  const contents = readFileSync(new URL(`catalog/${file}.json`, root), "utf8");
  const listings = JSON.parse(contents.replace(/^\uFEFF/, ""));
  assert(Array.isArray(listings) && listings.length, file);

  for (const app of listings) {
    for (const field of ["id", "name", "summary", "price", "account", "offline", "maintenance"]) {
      checkText(app[field], `${file}: ${app.id}.${field}`);
    }
    assert.match(app.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    if (app.costNote !== undefined) checkText(app.costNote, app.id + ".costNote");
    assert(!catalog.has(app.id), `Duplicate id: ${app.id}`);
    catalog.set(app.id, app);
    for (const [field, allowed] of [["categories", categories], ["platforms", platforms], ["sources", null]]) {
      const values = app[field];
      const label = `${app.id}.${field}`;
      assert(Array.isArray(values) && values.length > 0, label);
      assert.equal(new Set(values).size, values.length, `Duplicate value in ${label}`);
      for (const value of values) {
        checkText(value, label);
        if (allowed) assert(allowed.has(value), `${label}: ${value}`);
      }
    }
    if (app.features !== undefined) {
      assert(Array.isArray(app.features) && app.features.length, app.id);
      assert.equal(new Set(app.features).size, app.features.length, app.id);
      for (const feature of app.features) assert(features.has(feature), `${app.id}: unknown feature ${feature}`);
    }
    checkUrl(app.url, `${app.id}.url`);
    checkText(app.license?.name, `${app.id}.license.name`);
    assert(app.license.name.split(" OR ").every(license => acceptedLicenses.has(license)), `${app.id}: review license ${app.license.name}`);
    checkUrl(app.license.url, `${app.id}.license.url`);
    if (app.forkOf) {
      checkText(app.forkOf.name, `${app.id}.forkOf.name`);
      checkUrl(app.forkOf.url, `${app.id}.forkOf.url`);
    }
    if (app.sourceUrl) checkUrl(app.sourceUrl, `${app.id}.sourceUrl`);
    if (app.website) {
      checkUrl(app.website, `${app.id}.website`);
      assert.notEqual(new URL(app.website).hostname, "github.com", `${app.id}.website must be separate from its GitHub repo`);
    }
    checkDate(app.checked, `${app.id}.checked`);
    if (app.added !== undefined) checkDate(app.added, `${app.id}.added`);
    if (app.released !== undefined) checkDate(app.released, `${app.id}.released`);
    if (app.image === null) {
      assert.equal(app.screenshotSource, null, `${app.id}: image missing for screenshot attribution`);
      continue;
    }
    assert.equal(app.image, `/media/${app.id}.webp`, `${app.id}.image`);
    checkUrl(app.screenshotSource, `${app.id}.screenshotSource`);
    const image = readFileSync(new URL(`public${app.image}`, root));
    assert.equal(image.toString("ascii", 0, 4), "RIFF", app.image);
    assert.equal(image.toString("ascii", 8, 12), "WEBP", app.image);
    screenshots++;
  }
}

for (const id of ["mornye", "feishin", "metrolist", "bitchord", "dial", "auris"]) assert(catalog.has(id), `Missing listing: ${id}`);
const mornye = catalog.get("mornye");
assert(mornye.categories.includes("Personal library") && mornye.categories.includes("Self-hosted"));
assert(mornye.sources.includes("Local files") && mornye.sources.includes("Subsonic"));
const bitchordForks = JSON.parse(readFileSync(new URL("catalog/bitchord-forks.json", root), "utf8").replace(/^\uFEFF/, ""));
for (const fork of bitchordForks) assert(fork.categories.includes("BitChord Forks"), `Missing BitChord Forks category on ${fork.id}`);
console.log(`Verified ${catalog.size} catalog entries and ${screenshots} credited screenshots.`);
