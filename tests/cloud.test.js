"use strict";
// Syncing with the cloud: which copy of a record is kept. Firebase itself is not loaded here.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./helpers/app");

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
  const app = await loadApp();
  const s = app.scope;
  s.start("inf", s.blockItems("inf", 0, "type"), "type", 0);
  s.answer(s.round.list[0].de);
  assert.ok(s.cloudDirty.has(s.round.id), "the round waits for the cloud");
  assert.ok(s.rounds[s.round.id].u > 0, "with the time of the change");
  assert.equal(s.cloudUser, null);
});

// a stand-in for the Firestore functions the online counter uses
function fakeFs(count) {
  const calls = [];
  const fs = {
    doc: (store, ...path) => path.join("/"),
    collection: (store, ...path) => path.join("/"),
    where: (f, op, v) => ({ f, op, v }),
    query: (c, w) => ({ c, w }),
    serverTimestamp: () => "SERVER_TIME",
    Timestamp: { fromMillis: (ms) => ({ ms }) },
    setDoc: async (ref, data) => calls.push(["set", ref, data]),
    deleteDoc: async (ref) => calls.push(["delete", ref]),
    getCountFromServer: async (q) => {
      calls.push(["count", q]);
      return { data: () => ({ count }) };
    },
  };
  return { fs, calls };
}

test("online: a signed-in user sees how many people are here; the mark holds only the time", async () => {
  const app = await loadApp();
  const s = app.scope;
  const { fs, calls } = fakeFs(3);
  s.fb = { fs, store: {} };
  s.go("home");
  assert.ok(!app.text().includes("онлайн"), "no number before sign-in");

  s.cloudUser = { uid: "u1", name: "Anna", email: "anna@example.com" };
  await s.beat();
  assert.deepEqual(calls[0], ["set", "presence/u1", { t: "SERVER_TIME" }], "no name, no e-mail");
  const q = calls.find((c) => c[0] === "count")[1];
  assert.equal(q.c, "presence");
  assert.ok(Date.now() - q.w.v.ms >= s.ONLINE_WINDOW - 1000, "only recent marks are counted");
  assert.ok(app.text().includes("Сейчас онлайн: 3"));

  s.render();
  assert.ok(app.text().includes("Сейчас онлайн: 3"), "kept when the page is drawn again");

  await s.leaveOnline();
  assert.deepEqual(calls.at(-1), ["delete", "presence/u1"]);
  s.cloudUser = null;
  s.stopOnline();
  assert.ok(!app.text().includes("онлайн"), "gone after sign-out");
});

test("online: this device counts even before its own mark reaches the server", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.fb = { fs: fakeFs(0).fs, store: {} };
  s.cloudUser = { uid: "u1" };
  s.go("home");
  await s.beat();
  assert.ok(app.text().includes("Сейчас онлайн: 1"));
});
