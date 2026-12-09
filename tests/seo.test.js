"use strict";
// What search engines and link previews read: the head of the page, its static text, the sitemap.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("index.html");
const meta = (attr, name) => {
  const m = html.match(new RegExp(`<meta\\s+${attr}="${name}"\\s+content="([^"]*)"`));
  return m && m[1];
};
const URL = "https://mkrt4an.github.io/wortzack/";

test("title, description and canonical address", () => {
  const title = html.match(/<title>([^<]*)<\/title>/)[1];
  assert.ok(title.length <= 65 && /A1–A2/.test(title), title);
  const d = meta("name", "description");
  assert.ok(d && d.length >= 70 && d.length <= 170, "description of a search snippet's length: " + d);
  assert.match(html, new RegExp(`<link rel="canonical" href="${URL}"`));
  for (const p of ["og:title", "og:description", "og:url", "og:image", "og:locale"])
    assert.ok(meta("property", p), p);
  assert.equal(meta("property", "og:url"), URL);
  assert.equal(meta("property", "og:image"), URL + "icons/og-image.png");
  const png = fs.readFileSync(path.join(ROOT, "icons/og-image.png"));
  assert.deepEqual(
    [png.readUInt32BE(16), png.readUInt32BE(20)],
    [1200, 630],
    "the preview picture is 1200×630",
  );
});

test("structured data is valid JSON for a free web app", () => {
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const ld = JSON.parse(raw);
  assert.equal(ld["@type"], "WebApplication");
  assert.equal(ld.url, URL);
  assert.equal(ld.offers.price, "0");
  assert.equal(ld.description, meta("name", "description"));
});

test("the static text before the app is drawn names the real number of verbs", () => {
  const verbs = JSON.parse(read("data/verbs.json")).length;
  assert.equal(Number(html.match(/<span id="intro-verbs">(\d+)<\/span>/)[1]), verbs);
  assert.ok(meta("name", "description").includes(verbs + " глагол"));
  assert.ok(html.includes("now " + verbs + " verbs"), "claude:search");
});

test("the sitemap lists the pages by their full address", () => {
  const sm = read("sitemap.xml");
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, [URL, URL + "privacy.html"]);
  for (const f of ["index.html", "privacy.html"]) assert.ok(fs.existsSync(path.join(ROOT, f)));
});
