"use strict";
// Progress in localStorage when the app runs outside Claude; export and import.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp, MemoryStorage, brokenStorage } = require("./helpers/app.js");

test("progress survives a page reload", async () => {
  const storage = new MemoryStorage();
  const first = await loadApp({ storage });
  const s = first.scope;
  assert.equal(s.local, true);
  s.go("inf");
  s.start("inf", s.blockItems("inf", 0, "choice").slice(0, 4), "choice", 0);
  for (const [i, v] of s.round.list.entries()) s.save(v, i % 2 === 0, i % 2 === 0 ? v.de : "x");
  const saved = Object.values(JSON.parse(storage.getItem(s.LSKEY)));
  assert.equal(saved.length, 1);
  assert.equal(saved[0].answers.length, 4);

  const second = await loadApp({ storage });
  const rounds = Object.values(second.scope.rounds);
  assert.equal(rounds.length, 1);
  assert.equal(rounds[0].answers.length, 4);
  assert.equal(rounds[0].answers[1].ok, false);
});

test("export and import", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  s.start("inf", s.blockItems("inf", 0, "choice").slice(0, 2), "choice", 0);
  for (const v of s.round.list) s.save(v, true, v.de);
  s.go("set");
  assert.ok(
    app.nodes().some((e) => e.tag === "textarea"),
    "text by hand stays as a fallback",
  );
  assert.ok(app.button("Скопировать"));
  assert.ok(app.button("Вставить"));

  const exported = s.exportData();
  assert.equal(JSON.parse(exported).app, "wortzack");
  s.rounds = {};
  assert.equal(s.importData(exported), 1);
  assert.equal(Object.keys(s.rounds).length, 1);
  assert.equal(Object.keys(JSON.parse(app.storage.getItem(s.LSKEY))).length, 1, "import is saved");
});

test("progress moves through the clipboard in two taps", async () => {
  const from = await loadApp();
  from.scope.start("inf", from.scope.blockItems("inf", 0, "choice").slice(0, 2), "choice", 0);
  for (const v of from.scope.round.list) from.scope.save(v, true, v.de);
  let clipboard = "";
  window.navigator = {
    clipboard: {
      writeText: async (t) => {
        clipboard = t;
      },
    },
  };
  from.scope.go("set");
  from.button("Скопировать").click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(JSON.parse(clipboard).app, "wortzack");
  assert.match(from.text(), /Скопировано/);

  const to = await loadApp();
  window.navigator = { clipboard: { readText: async () => clipboard } };
  to.scope.go("set");
  to.button("Вставить").click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(Object.keys(to.scope.rounds).length, 1);
  assert.match(to.text(), /прогресс перенесён/);
});

test("no clipboard access: falls back to the text field", async () => {
  const app = await loadApp();
  window.navigator = { clipboard: { readText: () => Promise.reject(new Error("denied")) } };
  app.scope.go("set");
  app.button("Вставить").click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(app.nodes().find((e) => e.tag === "details").open, true);
  assert.match(app.text(), /Вставьте текст в поле/);
});

test("installed app without progress offers to move it", async () => {
  const app = await loadApp();
  window.navigator = { standalone: true };
  app.scope.go("home");
  assert.match(app.text(), /Уже занимались в браузере/);
  app.button("Я здесь впервые").click();
  assert.doesNotMatch(app.text(), /Уже занимались в браузере/);

  const fresh = await loadApp();
  fresh.scope.go("home");
  assert.doesNotMatch(fresh.text(), /Уже занимались в браузере/, "not in a browser tab");
});

test("import rejects foreign data", async () => {
  const { scope: s } = await loadApp();
  assert.equal(s.importData("garbage"), -1);
  assert.equal(s.importData('{"x":1}'), 0);
  assert.equal(s.importData(JSON.stringify({ a: { section: "inf", answers: [] } })), 1, "bare rounds object");
});

test("blocked storage: the app still runs and says progress is not saved", async () => {
  const app = await loadApp({ storage: brokenStorage });
  assert.equal(app.scope.local, false);
  assert.equal(app.ids.status.hidden, false);
  assert.match(app.ids.status.textContent, /не сохраняется/);
});

test("no storage at all behaves the same", async () => {
  const app = await loadApp({ storage: null });
  assert.equal(app.scope.local, false);
  assert.equal(app.scope.loaded, true);
});
