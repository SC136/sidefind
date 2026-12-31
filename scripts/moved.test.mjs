import assert from "node:assert/strict";
import { test } from "node:test";
import { receiveMoved } from "../lib/moved.ts";

const store = entries => {
  const map = new Map(Object.entries(entries));
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), map };
};
const link = values => "#moved=" + encodeURIComponent(JSON.stringify(values));

test("saved apps and choices move to the new address once", () => {
  const storage = store({ "sleeve-index:saved": '["mornye"]' });
  receiveMoved(link({
    "sleeve-index:saved": '["feishin","mornye"]', "sidefind:directory": '{"sort":"Name A–Z"}', "sidefind:optout": "1", other: "x",
  }), storage);
  assert.equal(storage.map.get("sleeve-index:saved"), '["mornye","feishin"]');
  assert.equal(storage.map.get("sidefind:directory"), '{"sort":"Name A–Z"}');
  assert.equal(storage.map.get("sidefind:optout"), "1");
  assert.equal(storage.map.has("other"), false);

  storage.setItem("sleeve-index:saved", "[]");
  receiveMoved(link({ "sleeve-index:saved": '["feishin"]' }), storage);
  assert.equal(storage.map.get("sleeve-index:saved"), "[]");
});

test("choices already made at the new address win", () => {
  const storage = store({ "sidefind:directory": '{"sort":""}' });
  receiveMoved(link({ "sidefind:directory": '{"sort":"Name A–Z"}' }), storage);
  assert.equal(storage.map.get("sidefind:directory"), '{"sort":""}');
});

test("other links change nothing", () => {
  const storage = store({});
  receiveMoved("#directory", storage);
  receiveMoved("", storage);
  assert.equal(storage.map.size, 0);
  assert.throws(() => receiveMoved("#moved=%7Bbad", storage));
  assert.equal(storage.map.size, 0);
});
