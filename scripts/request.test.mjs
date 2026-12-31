import assert from "node:assert/strict";
import { test } from "node:test";
import { createBurstLimiter, isJsonOrText, readJsonBody, sameOrigin } from "../lib/request.ts";

test("sameOrigin requires matching host, origin and same-origin fetch site", () => {
  const req = (url, headers) => new Request(url, { method: "POST", headers });
  assert.equal(sameOrigin(req("http://localhost:3000/api/suggestions", {
    host: "127.0.0.1:3000",
    origin: "http://127.0.0.1:3000",
    "sec-fetch-site": "same-origin",
  })), true);
  assert.equal(sameOrigin(req("https://sidefind-music.vercel.app/api/suggestions", {
    host: "sidefind-music.vercel.app",
    origin: "https://sidefind-music.vercel.app",
  })), true);
  assert.equal(sameOrigin(req("https://sidefind-music.vercel.app/api/suggestions", {
    host: "sidefind-music.vercel.app",
    origin: "https://evil.example",
    "sec-fetch-site": "same-origin",
  })), false);
  assert.equal(sameOrigin(req("https://sidefind-music.vercel.app/api/suggestions", {
    host: "sidefind-music.vercel.app",
    origin: "https://sidefind-music.vercel.app",
    "sec-fetch-site": "cross-site",
  })), false);
  assert.equal(sameOrigin(req("https://sidefind-music.vercel.app/api/suggestions", {
    origin: "https://sidefind-music.vercel.app",
  })), false);
});

test("only the configured second address may post from another site", () => {
  const post = origin => sameOrigin(new Request("https://sidefind-music.vercel.app/api/suggestions", {
    method: "POST",
    headers: { host: "sidefind-music.vercel.app", "sec-fetch-site": "cross-site", ...(origin && { origin }) },
  }));
  const prev = process.env.SIDEFIND_SITE_ORIGIN;
  try {
    delete process.env.SIDEFIND_SITE_ORIGIN;
    assert.equal(post("https://site.example"), false);
    assert.equal(post(), false);
    process.env.SIDEFIND_SITE_ORIGIN = "https://site.example";
    assert.equal(post("https://site.example"), true);
    assert.equal(post("https://preview.site.example"), false);
    assert.equal(post("http://site.example"), false);
    assert.equal(post("null"), false);
    assert.equal(post(), false);
  } finally {
    if (prev === undefined) delete process.env.SIDEFIND_SITE_ORIGIN;
    else process.env.SIDEFIND_SITE_ORIGIN = prev;
  }
});

test("isJsonOrText accepts JSON and plain text only", () => {
  const typed = type => isJsonOrText(new Request("https://site.example", { method: "POST", headers: { "content-type": type } }));
  assert.equal(typed("application/json"), true);
  assert.equal(typed("text/plain;charset=UTF-8"), true);
  assert.equal(typed("application/x-www-form-urlencoded"), false);
  assert.equal(typed("multipart/form-data"), false);
});

test("readJsonBody parses objects, supports UTF-8 and enforces byte limits", async () => {
  const req = body => new Request("https://sidefind-music.vercel.app/api/suggestions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
  assert.deepEqual(await readJsonBody(req(JSON.stringify({ name: "Mornye", note: "音楽🎵" })), 256), {
    data: { name: "Mornye", note: "音楽🎵" },
  });
  assert.deepEqual(await readJsonBody(req("[1,2,3]"), 64), { data: null });
  assert.deepEqual(await readJsonBody(req("{bad json"), 64), { status: 400 });
  assert.deepEqual(await readJsonBody(req(null), 64), { status: 400 });
  assert.deepEqual(await readJsonBody(req(JSON.stringify({ note: "é".repeat(40) })), 64), { status: 413 });
});

test("createBurstLimiter throttles per IP only on Vercel", () => {
  const prev = process.env.VERCEL;
  try {
    delete process.env.VERCEL;
    const localLimiter = createBurstLimiter(1);
    const makeReq = ip => new Request("https://sidefind-music.vercel.app/api/suggestions", {
      method: "POST",
      headers: ip ? { "x-vercel-forwarded-for": ip } : {},
    });
    assert.equal(localLimiter(makeReq("1.2.3.4")), false);
    assert.equal(localLimiter(makeReq("1.2.3.4")), false);

    process.env.VERCEL = "1";
    const prodLimiter = createBurstLimiter(2);
    assert.equal(prodLimiter(makeReq("1.2.3.4")), false);
    assert.equal(prodLimiter(makeReq("1.2.3.4")), false);
    assert.equal(prodLimiter(makeReq("1.2.3.4")), true);
    assert.equal(prodLimiter(makeReq("5.6.7.8")), false);
    assert.equal(prodLimiter(makeReq("")), false);
  } finally {
    if (prev === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prev;
  }
});
