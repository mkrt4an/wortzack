const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f));
const pngSize = (f) => {
  const b = read(f);
  assert.equal(b.toString("ascii", 1, 4), "PNG", `${f} is a PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

test("manifest: valid, icons exist and have their sizes", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.display, "standalone");
  assert.equal(m.start_url, "./");
  assert.ok(
    m.icons.some((i) => i.purpose === "maskable"),
    "maskable icon",
  );
  for (const icon of m.icons) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), icon.src);
    if (icon.type === "image/png") {
      const [w, h] = pngSize(icon.src);
      assert.equal(`${w}x${h}`, icon.sizes, icon.src);
    }
  }
  assert.deepEqual(pngSize("icons/apple-touch-icon.png"), [180, 180]);
});

test("index.html links the manifest and the home screen icon", () => {
  const html = read("index.html").toString();
  assert.match(html, /<link rel="manifest" href="manifest.webmanifest"/);
  assert.match(html, /<link rel="apple-touch-icon" href="icons\/apple-touch-icon.png"/);
  assert.match(read("js/main.js").toString(), /register\("sw.js"\)/);
  for (const f of html.matchAll(/rel="icon" type="image\/png" sizes="(\d+)x\d+" href="([^"]+)"/g)) {
    const [w] = pngSize(f[2]);
    assert.equal(String(w), f[1], f[2]);
  }
  assert.ok(html.includes('href="icons/favicon-32.png"'), "PNG tab icon for Safari");
});

test("service worker caches only files that exist", () => {
  const sw = read("sw.js").toString();
  const files = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]/, "]"));
  for (const f of files) if (f !== "./") assert.ok(fs.existsSync(path.join(root, f)), f);
});
