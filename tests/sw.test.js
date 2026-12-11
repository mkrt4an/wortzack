const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { build, files } = require("../tools/build-sw.js");

const root = path.join(__dirname, "..");
const SW = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const SCOPE = "https://site.test/";
// the name of the cache for the files, as the worker builds it
const CACHE_NAME = "wortzack-" + SW.match(/const VERSION = "(\w+)"/)[1];

test("sw.js is built from the files as they are now", () => {
  assert.equal(SW, build(), "run: node tools/build-sw.js");
});

test("every file the app needs offline is listed, and only files that exist", () => {
  const listed = JSON.parse(SW.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]/, "]"));
  assert.deepEqual(listed, ["./", ...files()]);
  for (const f of files()) assert.ok(fs.existsSync(path.join(root, f)), f);
  // the pages and data, the script and the style, the fonts and the icons of the manifest
  for (const f of ["index.html", "styles.css", "js/main.js", "data/verbs.json", "fonts/inter-latin.woff2"])
    assert.ok(listed.includes(f), f);
  for (const i of JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"))).icons)
    assert.ok(listed.includes(i.src), i.src);
});

// ---- the worker run against an in-memory Cache API
const key = (r) => new URL(typeof r === "string" ? r : r.url, SCOPE).href;
class MemoryCache {
  constructor() {
    this.map = new Map();
  }
  async match(req, opts = {}) {
    const hit = this.map.get(opts.ignoreSearch ? key(req).split("?")[0] : key(req));
    return hit?.clone();
  }
  async put(req, res) {
    this.map.set(key(req), res);
  }
  async addAll(reqs) {
    for (const r of reqs) this.map.set(key(r), new Response("precached " + key(r)));
  }
}
function boot({ network = () => new Response("from the network"), caches: stored = {} } = {}) {
  const handlers = {},
    timers = [],
    calls = { fetched: [], preloadOn: false, claimed: false, skipped: false, installReqs: [] };
  const store = new Map(Object.entries(stored));
  const cachesApi = {
    open: async (n) => store.get(n) || store.set(n, new MemoryCache()).get(n),
    keys: async () => [...store.keys()],
    delete: async (n) => store.delete(n),
    match: async (req, opts) => {
      for (const c of store.values()) {
        const hit = await c.match(req, opts);
        if (hit) return hit;
      }
    },
  };
  // addAll sees the requests the worker builds
  const open = cachesApi.open;
  cachesApi.open = async (n) => {
    const c = await open(n);
    const addAll = c.addAll.bind(c);
    c.addAll = (reqs) => {
      calls.installReqs.push(...reqs);
      return addAll(reqs);
    };
    return c;
  };
  const self = {
    location: new URL(SCOPE),
    registration: {
      scope: SCOPE,
      navigationPreload: {
        enable: async () => {
          calls.preloadOn = true;
        },
      },
    },
    clients: {
      claim: async () => {
        calls.claimed = true;
      },
    },
    skipWaiting: () => {
      calls.skipped = true;
    },
    addEventListener: (type, fn) => {
      handlers[type] = fn;
    },
  };
  const fetchStub = (req) => {
    calls.fetched.push(typeof req === "string" ? req : req.url);
    return Promise.resolve(network(req));
  };
  vm.runInNewContext(SW, {
    self,
    caches: cachesApi,
    fetch: fetchStub,
    Request,
    Response,
    URL,
    Promise,
    setTimeout: (fn) => timers.push(fn),
  });
  const waits = [];
  const event = (extra) => ({ waitUntil: (p) => waits.push(p), ...extra });
  const get = (url, init = {}) => {
    // a page load has mode "navigate", which a Request cannot be built with
    const request = init.mode === "navigate" ? navigation(url) : new Request(new URL(url, SCOPE), init);
    const e = event({
      request,
      preloadResponse: Promise.resolve(),
      respondWith: (p) => {
        e.answer = p;
      },
    });
    handlers.fetch(e);
    return e;
  };
  return { handlers, calls, store, timers, waits, event, get, caches: cachesApi };
}
const navigation = (url) => ({
  url: new URL(url, SCOPE).href,
  method: "GET",
  mode: "navigate",
  headers: new Headers(),
});
const text = async (e) => (await e.answer).text();
const cacheNames = (w) => w.caches.keys();

test("install: every file is fetched past the browser's cache, and the new worker takes over", async () => {
  const w = boot();
  w.handlers.install(w.event());
  await Promise.all(w.waits);
  assert.ok(w.calls.skipped);
  assert.deepEqual(
    w.calls.installReqs.map((r) => [new URL(r.url).pathname, r.cache]),
    ["./", ...files()].map((f) => [new URL(f, SCOPE).pathname, "reload"]),
  );
  assert.ok((await w.caches.keys()).includes(CACHE_NAME));
});

test("activate: old caches go, the recordings stay, the page request starts early", async () => {
  const w = boot({ caches: { "wortzack-old": new MemoryCache(), "wortzack-audio-v1": new MemoryCache() } });
  w.handlers.activate(w.event());
  await Promise.all(w.waits);
  const names = await cacheNames(w);
  assert.ok(names.includes("wortzack-audio-v1"), "recordings kept");
  assert.ok(!names.includes("wortzack-old"), "old files cache removed");
  assert.ok(w.calls.preloadOn && w.calls.claimed);
});

test("network first: the answer comes from the network and the cache is refreshed", async () => {
  const w = boot();
  const e = w.get("data/verbs.json");
  assert.equal(await text(e), "from the network");
  await Promise.all(w.waits);
  const cached = await w.caches.match(new Request(new URL("data/verbs.json", SCOPE)));
  assert.equal(await cached.text(), "from the network");
});

test("offline: the cached copy answers; a page that is not cached gets the start page", async () => {
  const w = boot({ network: () => Promise.reject(new TypeError("offline")) });
  const c = await w.caches.open(CACHE_NAME);
  await c.put("index.html", new Response("start page"));
  await c.put("js/main.js", new Response("main"));
  assert.equal(await text(w.get("js/main.js")), "main");
  assert.equal(await text(w.get("words/some-page.html", { mode: "navigate" })), "start page");
  // not a page and not cached: an error, the browser's own
  assert.equal((await w.get("js/unknown.js").answer).type, "error");
});

const tick = () => new Promise((r) => setImmediate(r));

test("a slow network: after the wait the cached copy answers, the request goes on and refreshes the cache", async () => {
  let finish;
  const w = boot({
    network: () =>
      new Promise((r) => {
        finish = r;
      }),
  });
  const c = await w.caches.open(CACHE_NAME);
  await c.put("styles.css", new Response("old css"));
  const e = w.get("styles.css");
  assert.equal(w.timers.length, 1, "a timer is running");
  await tick();
  w.timers[0]();
  assert.equal(await text(e), "old css");
  // the worker is kept alive until the fresh copy is stored
  finish(new Response("new css"));
  await Promise.all(w.waits);
  assert.equal(await (await c.match("styles.css")).text(), "new css");
});

test("a slow network and nothing cached: the page keeps waiting for the network", async () => {
  let finish;
  const w = boot({
    network: () =>
      new Promise((r) => {
        finish = r;
      }),
  });
  const e = w.get("js/main.js");
  await tick();
  w.timers[0]();
  finish(new Response("late but here"));
  assert.equal(await text(e), "late but here");
});

test("recordings: from their own cache first, fetched once, whole", async () => {
  const w = boot({ network: () => new Response("mp3 bytes") });
  assert.equal(await text(w.get("audio/gehen.mp3", { headers: { range: "bytes=0-" } })), "mp3 bytes");
  assert.equal(await text(w.get("audio/gehen.mp3")), "mp3 bytes");
  assert.equal(w.calls.fetched.length, 1, "the second time no network");
  assert.deepEqual(w.calls.fetched, [SCOPE + "audio/gehen.mp3"], "a whole file, without the Range header");
  assert.equal(w.timers.length, 0, "no waiting for the network");
  const audio = await w.caches.open("wortzack-audio-v1");
  assert.ok(await audio.match("audio/gehen.mp3"));
});

test("recordings are not kept when the server has none", async () => {
  const w = boot({ network: () => new Response("no", { status: 404 }) });
  assert.equal((await w.get("audio/nope.mp3").answer).status, 404);
  const audio = await w.caches.open("wortzack-audio-v1");
  assert.equal(await audio.match("audio/nope.mp3"), undefined);
});

test("what the worker leaves to the browser: other methods and other sites", () => {
  const w = boot();
  const post = new Request(new URL("data/verbs.json", SCOPE), { method: "POST" });
  const e = w.event({ request: post, respondWith: () => assert.fail("POST answered") });
  w.handlers.fetch(e);
  const other = new Request("https://elsewhere.test/x.js");
  w.handlers.fetch(w.event({ request: other, respondWith: () => assert.fail("another site answered") }));
});

test("the Firebase SDK: the cached copy at once, a fresh one fetched for next time", async () => {
  const w = boot({ network: () => new Response("sdk v2") });
  const url = "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
  const c = await w.caches.open(CACHE_NAME);
  await c.put(url, new Response("sdk v1"));
  const e = w.event({
    request: new Request(url),
    respondWith: (p) => {
      e.answer = p;
    },
  });
  w.handlers.fetch(e);
  assert.equal(await text(e), "sdk v1");
});
