"use strict";
// Passes of a block follow one another at once: there is no rest between them.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./helpers/app.js");

const finishPass = (s, block, mode) => {
  s.start("inf", s.blockItems("inf", block, mode), mode, block);
  for (const v of s.round.list) s.save(v, true, "");
};

test("a finished pass does not lock its block: every mode can be started again at once", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  finishPass(s, 0, "cards");
  s.round = null;
  s.render();
  const buttons = app.buttons().filter((b) => /^(Прогон|Ещё раз) \d?/.test(b.textContent));
  assert.ok(buttons.length >= 3, "a button for every mode");
  assert.ok(
    buttons.every((b) => !b.disabled),
    "none of them waits",
  );
  assert.ok(!app.byClass("cooling").length);
  assert.ok(!app.text().includes("Через "));
});

test("the result screen offers the next pass of the same block", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  finishPass(s, 0, "cards");
  s.round.i = s.round.list.length;
  s.render();
  const next = app.button("Дальше:");
  assert.match(next.textContent, /^Дальше: Карточки · прогон 2$/, "the next pass of the same block, at once");
});

test("an unfinished round can be continued", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  finishPass(s, 2, "choice");
  s.start("inf", s.blockItems("inf", 2, "cards"), "cards", 2);
  s.save(s.round.list[0], true, "");
  s.round = null;
  s.selected.inf = 2;
  s.render();
  assert.equal(app.button("Продолжить").disabled, false);
});
