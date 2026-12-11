"use strict";
// Rest between passes of one block ("Охлаждение блоков").
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./helpers/app.js");

const finishPass = (s, block, mode) => {
  s.start("inf", s.blockItems("inf", block, mode), mode, block);
  for (const v of s.round.list) s.save(v, true, "");
};
const restingButtons = (app) => app.buttons().filter((b) => b.disabled && b.textContent.startsWith("Через"));

test("a finished pass puts its block to rest for 5 minutes by default", async () => {
  const app = await loadApp();
  const s = app.scope;
  assert.equal(s.cool, 5);
  s.go("inf");
  finishPass(s, 0, "cards");
  s.round = null;
  s.render();
  const left = s.cdLeft("inf", 0);
  assert.ok(left > 4 * 60000 && left <= 5 * 60000, `left ${left}`);
  const resting = restingButtons(app);
  assert.equal(resting.length, 3, "three core modes are blocked");
  assert.match(resting[0].textContent, /^Через [45]:\d\d$/);

  s.selected.inf = 1;
  s.render();
  assert.equal(restingButtons(app).length, 0, "other blocks are free");
});

test("the result screen offers the next block that is not resting", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  finishPass(s, 0, "cards");
  finishPass(s, 0, "choice");
  s.round.i = s.round.list.length;
  s.render();
  const next = app.button("Дальше:");
  assert.match(next.textContent, /^Дальше: \S+ · прогон \d$/, "short label");
  assert.match(next.kids.map((k) => k.textContent).join(" "), /блок A1 · 11–20/, "the block under it");
});

test("rest ends after the time has passed", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  finishPass(s, 0, "cards");
  s.round = null;
  for (const r of Object.values(s.rounds)) for (const a of r.answers) a.t -= 6 * 60000;
  s.render();
  assert.equal(s.cdLeft("inf", 0), 0);
  assert.equal(restingButtons(app).length, 0);
});

test("an unfinished round can be continued while its block rests", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  finishPass(s, 2, "choice");
  s.start("inf", s.blockItems("inf", 2, "cards"), "cards", 2);
  s.save(s.round.list[0], true, "");
  s.round = null;
  s.selected.inf = 2;
  s.render();
  assert.ok(s.cdLeft("inf", 2) > 0);
  assert.equal(app.button("Продолжить").disabled, false);
});

test("settings: switch and durations", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.tab = "set";
  s.render();
  assert.ok(app.text().includes("Охлаждение блоков") && app.text().includes("24 ч"));
  const box = () => app.nodes().find((e) => e.id === "coolOn");
  assert.equal(box().checked, true);

  box().checked = false;
  box().onchange();
  assert.equal(s.cool, 0);
  assert.ok(!app.text().includes("24 ч"), "durations hidden when off");
  assert.equal(app.storage.getItem("coolOn"), "0");

  box().checked = true;
  box().onchange();
  app.button("1 ч").click();
  assert.equal(s.cool, 60);
  assert.equal(app.storage.getItem("cool"), "60");
});
