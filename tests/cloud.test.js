"use strict";
// Syncing with the cloud: which copy of a record is kept. Firebase itself is not loaded here.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./helpers/app.js");

test("pickDoc: the later edit wins, then more answers, favourites are joined", async () => {
  const { scope: s } = await loadApp();
  const a = { section: "inf", answers: [1, 2], u: 200 },
    b = { section: "inf", answers: [1, 2, 3], u: 100 };
  assert.equal(s.pickDoc(a, b), a, "later edit");
  assert.equal(s.pickDoc(undefined, b), b, "only in the cloud");
  assert.equal(s.pickDoc(a, undefined), a, "only here");
  const old1 = { section: "inf", answers: [1] },
    old2 = { section: "inf", answers: [1, 2] };
  assert.equal(s.pickDoc(old1, old2), old2, "no times: more answers");
  assert.equal(s.pickDoc(old2, old1), old2);
  const f1 = { section: "fav", list: [1, 5] },
    f2 = { section: "fav", list: [3, 5] };
  assert.deepEqual(s.pickDoc(f1, f2).list, [1, 3, 5], "old favourites: both lists");
  assert.deepEqual(s.pickDoc({ ...f1, u: 2 }, { ...f2, u: 1 }).list, [1, 5], "with times: the later list");
});

test("canon: the order of keys does not matter", async () => {
  const { scope: s } = await loadApp();
  assert.equal(
    s.canon({ a: 1, b: { c: 2, d: [1, { e: 3, f: 4 }] } }),
    s.canon({ b: { d: [1, { f: 4, e: 3 }], c: 2 }, a: 1 }),
  );
  assert.notEqual(s.canon({ a: [1, 2] }), s.canon({ a: [2, 1] }));
});

test("answers mark what goes to the cloud; nothing is sent without a signed-in user", async () => {
  const app = await loadApp({ signedIn: false });
  const s = app.scope;
  s.start("inf", s.blockItems("inf", 0, "type"), "type", 0);
  s.answer(s.round.list[0].de);
  assert.ok(s.cloudDirty.has(s.round.id), "the round waits for the cloud");
  assert.ok(s.rounds[s.round.id].u > 0, "with the time of the change");
  assert.equal(s.cloudUser, null);
});

// a stand-in for the Firestore functions the online mark uses
function fakeFs() {
  const calls = [];
  const fs = {
    doc: (_store, ...path) => path.join("/"),
    serverTimestamp: () => "SERVER_TIME",
    setDoc: async (ref, data) => calls.push(["set", ref, data]),
    deleteDoc: async (ref) => calls.push(["delete", ref]),
  };
  return { fs, calls };
}
// Firestore's REST API: answers a count; returns every request it got
function fakeCount(count, readTime = new Date().toISOString()) {
  const got = [];
  globalThis.fetch = async (url, opts) => {
    got.push({
      url,
      method: opts.method,
      body: opts.body && JSON.parse(opts.body),
      keepalive: opts.keepalive,
    });
    if (!url.includes(":runAggregationQuery")) return { ok: true, json: async () => ({}) };
    return {
      ok: true,
      json: async () => [{ result: { aggregateFields: { n: { integerValue: String(count) } } }, readTime }],
    };
  };
  return got;
}
const counts = (got) => got.filter((g) => g.url.includes(":runAggregationQuery"));

test("online: everyone sees the number, without signing in and without the Firebase SDK", async () => {
  const app = await loadApp();
  const s = app.scope;
  const badge = app.ids.online;
  assert.ok(!badge || badge.hidden, "nothing until the count comes");
  const got = fakeCount(4);
  await s.tickOnline();
  assert.equal(s.fb, null, "the SDK is not loaded for this");
  assert.match(
    counts(got)[0].url,
    /^https:\/\/firestore\.googleapis\.com\/v1\/projects\/wortzack\/.*:runAggregationQuery\?key=/,
  );
  const q = counts(got)[0].body.structuredAggregationQuery.structuredQuery;
  assert.deepEqual(q.from, [{ collectionId: "presence" }]);
  const since = Date.parse(q.where.fieldFilter.value.timestampValue);
  assert.ok(Math.abs(Date.now() - s.ONLINE_WINDOW - since) < 1000, "only recent marks are counted");
  assert.equal(app.ids.online.textContent, "4", "a green circle with the number");
  assert.equal(app.ids.online.hidden, false);
  assert.equal(app.ids.online.getAttribute("title"), "Сейчас онлайн: 4");
});

test("online: a wrong clock on this device does not change which marks are recent", async () => {
  const app = await loadApp();
  const s = app.scope;
  // the server is 10 minutes ahead of this device
  fakeCount(2, new Date(Date.now() + 600000).toISOString());
  await s.tickOnline();
  const got = fakeCount(2);
  await s.tickOnline();
  const since = Date.parse(
    counts(got)[0].body.structuredAggregationQuery.structuredQuery.where.fieldFilter.value.timestampValue,
  );
  assert.ok(Math.abs(Date.now() + 600000 - s.ONLINE_WINDOW - since) < 1000);
});

test("online: a signed-in device leaves a mark with only the time and always counts itself", async () => {
  const app = await loadApp();
  const s = app.scope;
  const { fs, calls } = fakeFs();
  s.fb = { fs, store: {} };
  s.cloudUser = { uid: "u1", name: "Anna", email: "anna@example.com" };
  fakeCount(0);
  await s.tickOnline();
  assert.deepEqual(calls[0], ["set", "presence/u1", { t: "SERVER_TIME" }], "no name, no e-mail");
  assert.equal(app.ids.online.textContent, "1", "its own mark may not have reached the server yet");
  await s.leaveOnline();
  assert.deepEqual(calls.at(-1), ["delete", "presence/u1"]);
});

test("online: no answer, no number", async () => {
  const app = await loadApp();
  const s = app.scope;
  globalThis.fetch = async () => ({ ok: false, status: 403 });
  await s.tickOnline();
  globalThis.fetch = async () => {
    throw new Error("offline");
  };
  await s.tickOnline();
  assert.ok(!app.ids.online || app.ids.online.hidden);
});

test("online: a guest is counted too: a mark under a random id kept on the device, removed on leaving", async () => {
  const app = await loadApp();
  const s = app.scope;
  const got = fakeCount(5);
  await s.tickOnline();
  const id = app.storage.getItem("wortzack.guest");
  assert.match(id, /^g_[A-Za-z0-9]{20}$/);
  const commit = got.find((g) => g.url.includes(":commit"));
  assert.match(commit.url, /\/v1\/projects\/wortzack\/databases\/\(default\)\/documents:commit\?key=/);
  assert.deepEqual(commit.body.writes, [
    {
      update: { name: "projects/wortzack/databases/(default)/documents/presence/" + id, fields: {} },
      updateTransforms: [{ fieldPath: "t", setToServerValue: "REQUEST_TIME" }],
    },
  ]);
  assert.equal(app.ids.online.textContent, "5");

  await s.tickOnline();
  assert.equal(
    got
      .filter((g) => g.url.includes(":commit"))
      .at(-1)
      .body.writes[0].update.name.split("/")
      .at(-1),
    id,
    "the same id next time",
  );

  await s.leaveOnline();
  const del = got.at(-1);
  assert.equal(del.method, "DELETE");
  assert.ok(del.url.includes("/documents/presence/" + id + "?key="));
  assert.equal(del.keepalive, true, "still sent while the page closes");

  // after signing in with Google the guest mark goes and the uid's mark takes over
  await s.tickOnline();
  const { fs, calls } = fakeFs();
  s.fb = { fs, store: {} };
  s.cloudUser = { uid: "u1" };
  await s.tickOnline();
  assert.ok(
    got.some((g) => g.method === "DELETE" && g.url.includes(id)),
    "guest mark removed",
  );
  assert.deepEqual(calls[0], ["set", "presence/u1", { t: "SERVER_TIME" }]);
  assert.equal(got.filter((g) => g.url.includes(":commit")).length, 3, "no guest mark while signed in");
});

test("online: signed in before and the SDK still loading: no guest mark meanwhile", async () => {
  const app = await loadApp();
  const s = app.scope;
  app.storage.setItem("wortzack.cloud", "1");
  const got = fakeCount(2);
  await s.tickOnline();
  assert.ok(!got.some((g) => g.url.includes(":commit")));
  assert.equal(app.ids.online.textContent, "2");
});

test("sync: the server's answer is heard even when it only confirms the cache", async () => {
  const app = await loadApp({ signedIn: false });
  const s = app.scope;
  let opts, next;
  const sent = [];
  s.fb = {
    store: {},
    fs: {
      collection: (_store, ...p) => p.join("/"),
      onSnapshot: (_ref, o, n) => {
        opts = o;
        next = n;
        return () => {};
      },
      doc: (_store, ...p) => p.join("/"),
      setDoc: async (ref) => sent.push(ref),
      serverTimestamp: () => "T",
    },
  };
  s.rounds.favorites = { section: "fav", list: [3], u: 5 };
  s.onUser({ uid: "u1", displayName: "", email: "" });
  assert.deepEqual(opts, { includeMetadataChanges: true });
  assert.equal(s.cloudNote, "Синхронизирую…");
  next({ docs: [], metadata: { fromCache: true } });
  assert.equal(s.cloudNote, "Синхронизирую…", "the cache alone is not the server");
  next({ docs: [], metadata: { fromCache: false } });
  assert.equal(s.cloudNote, "", "the server answered");
  assert.ok(
    s.cloudDirty.has("favorites") || sent.some((r) => r.includes("favorites")),
    "what only this device has goes up",
  );
});
