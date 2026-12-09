"use strict";
// Favourite words and rounds made of them.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp, playRound } = require("./helpers/app");

const MODES = { cards: "Карточки", choice: "Выбор", type: "Написание" };
const favButton = (app, mode) =>
  app
    .buttons()
    .filter((b) => b.textContent === "★ " + MODES[mode])
    .pop();

test("toggling favourites", async () => {
  const { scope: s } = await loadApp();
  s.toggleFav(3);
  s.toggleFav(7);
  s.toggleFav(7);
  s.toggleFav(11);
  assert.deepEqual([...s.favSet()], [3, 11]);
  const { u, ...fav } = JSON.parse(JSON.stringify(s.rounds.favorites));
  assert.deepEqual(fav, { section: "fav", list: [3, 11] });
  assert.ok(u > 0, "the time of the change, for syncing devices");
});

test("the block screen lists favourites and starts rounds from them", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  assert.equal(favButton(app, "cards"), undefined, "no favourite rounds while the list is empty");
  s.toggleFav(3);
  s.toggleFav(11);
  s.render();
  assert.ok(app.text().includes("★ 2"));

  for (const mode of Object.keys(MODES)) {
    s.render();
    favButton(app, mode).click();
    assert.equal(s.round.kind, "fav");
    assert.deepEqual(s.round.list.map((v) => v.de).sort(), ["gehen", "werden"]);
    playRound(app);
    s.render();
    assert.ok(app.button("Ещё раз"), "result screen offers another round");
    const saved = s.rounds[s.round.id];
    assert.equal(saved.kind, "fav");
    assert.equal(saved.block, null);
    s.round = null;
  }
});

test("persons: every favourite verb is asked in two random persons", async () => {
  const app = await loadApp();
  const s = app.scope;
  [1, 2, 3].forEach((n) => s.toggleFav(n));
  s.go("per");
  s.render();
  favButton(app, "type").click();
  assert.equal(s.round.list.length, 6);
  assert.deepEqual([...new Set(s.round.list.map((v) => v.vn))].sort(), [1, 2, 3]);
});

test("unfinished favourite round is listed under «Ещё»", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.toggleFav(3);
  s.toggleFav(5);
  s.go("inf");
  s.start("inf", s.favList("inf"), "cards", null, "fav");
  playRound(app, { limit: 1 });
  s.round = null;
  s.render();
  assert.ok(app.text().includes("★ Избранное · Карточки"));
});

test("statistics marks favourites", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.toggleFav(1);
  s.go("stats");
  assert.ok(
    app.nodes().some((e) => e.className.startsWith("sq") && e.className.includes("fav") && e._t === "★"),
  );
});
