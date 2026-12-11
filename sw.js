// Wortzack service worker: the app works offline.
// The page and its files: network first, so a new version arrives as soon as there is a connection;
// the cache answers when offline. The Firebase SDK: from the cache, refreshed in the background.
const CACHE = "wortzack-v12";
const FILES = [
  "./",
  "index.html",
  "styles.css",
  "js/analytics.js",
  "js/audio.js",
  "js/blocks.js",
  "js/cloud.js",
  "js/config.js",
  "js/data.js",
  "js/home.js",
  "js/main.js",
  "js/online.js",
  "js/options.js",
  "js/prefs.js",
  "js/progress.js",
  "js/quiz.js",
  "js/round.js",
  "js/settings.js",
  "js/state.js",
  "js/stats-view.js",
  "js/store.js",
  "js/util.js",
  "privacy.html",
  "fonts/inter-latin.woff2",
  "fonts/inter-latin-ext.woff2",
  "fonts/inter-cyrillic.woff2",
  "manifest.webmanifest",
  "data/verbs.json",
  "data/preps.json",
  "data/nouns.json",
  "data/adjs.json",
  "data/questions.json",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/favicon-96.png",
];
// the Firebase SDK (its address carries the version)
const CDN = /^https:\/\/www\.gstatic\.com\/firebasejs\//;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (CDN.test(req.url)) {
    e.respondWith(
      caches.open(CACHE).then((c) =>
        c.match(req).then((hit) => {
          const fresh = fetch(req)
            .then((res) => {
              c.put(req, res.clone());
              return res;
            })
            .catch(() => hit);
          return hit || fresh;
        }),
      ),
    );
    return;
  }
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.status === 200) caches.open(CACHE).then((c) => c.put(req, res.clone()));
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html")),
      ),
  );
});
