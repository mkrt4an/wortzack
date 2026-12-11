const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { cmp, installGlobals, moduleOrder } = require("./helpers/app.js");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const modules = fs
  .readdirSync(path.join(root, "js"))
  .filter((f) => f.endsWith(".js"))
  .map((f) => f.slice(0, -3));

test("the page is only a shell: styles and script come from files", () => {
  const html = read("index.html");
  assert.ok(html.includes('<link rel="stylesheet" href="styles.css" />'));
  assert.ok(html.includes('<script type="module" src="js/main.js"></script>'));
  assert.ok(!/<style[\s>]/.test(html), "no inline <style>");
  assert.ok(!/<script(?![^>]*\b(?:src=|type="application\/ld\+json"))[^>]*>/.test(html), "no inline script");
});

test("every module is reached from js/main.js", () => {
  assert.deepEqual([...moduleOrder()].sort(cmp), [...modules].sort(cmp));
});

test("no name is declared in two modules (the other tests run them as one scope)", () => {
  const owner = new Map();
  for (const m of modules) {
    const text = read(`js/${m}.js`);
    for (const d of text.matchAll(/^(?:export )?(?:async )?(?:function|const|let|var) (\w+)/gm)) {
      assert.ok(!owner.has(d[1]), `${d[1]} is declared in ${owner.get(d[1])} and in ${m}`);
      owner.set(d[1], m);
    }
  }
});

test("service worker keeps the stylesheet and every module for offline", () => {
  const sw = read("sw.js");
  const files = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]/, "]"));
  for (const f of ["styles.css", ...modules.map((m) => `js/${m}.js`)]) assert.ok(files.includes(f), f);
});

// a real ES module load: every import must find its export, cycles and the top-level await must work
test("the modules link and the app draws its first screen", async () => {
  const { view } = installGlobals();
  await import("../js/main.js");
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(view.kids.length > 0, "the home screen is drawn");
});
