"use strict";
// Favourite words and rounds made of them.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { cmp, loadApp, playRound } = require("./helpers/app.js");

const MODES = { cards: "Карточки", choice: "Выбор", type: "Написание" };
// the mode buttons of the favourites card, under the block
const favButton = (app, mode) => {
  const card = app.nodes().find((e) => e.className === "card favc");
  return app
    .buttons()
    .filter((b) => b.textContent === MODES[mode] && app.nodes().includes(b) && isIn(card, b))
    .pop();
};
const isIn = (box, node) => !!box && (box === node || box.kids.some((k) => isIn(k, node)));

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
  assert.ok(app.text().includes("2 слова"));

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
  for (const n of [1, 2, 3]) s.toggleFav(n);
  s.go("per");
  s.render();
  favButton(app, "type").click();
  assert.equal(s.round.list.length, 6);
  assert.deepEqual([...new Set(s.round.list.map((v) => v.vn))].sort(cmp), [1, 2, 3]);
});

test("the favourites round asks all of them, not a part, in a random order", async () => {
  const app = await loadApp();
  const s = app.scope;
  const marked = Array.from({ length: 30 }, (_, i) => i + 1);
  for (const n of marked) s.toggleFav(n);
  const list = s.favList("inf");
  assert.equal(list.length, 30, "all thirty, not twenty");
  assert.deepEqual(list.map((v) => v.n).sort(cmp), marked, "each of them once");
  assert.notDeepEqual(
    list.map((v) => v.n),
    marked,
    "not in the order they were marked",
  );
  assert.equal(
    s.favList("per").length,
    60,
    "conjugation (the same favourites): every verb twice, all of them",
  );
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

test("block words are a list of their own; favourites have their own section under the block", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  const t = app.text();
  assert.ok(t.includes("Слова блока"));
  assert.ok(t.includes("★ Избранное"));
  assert.ok(t.includes("Отмечайте трудные слова"), "an empty list says how to fill it");
  const stars = app.buttons().filter((b) => b.className === "star");
  assert.equal(stars.length, s.blockWords("inf", 0).length, "a star by every word of the block");
  stars[1].click();
  assert.deepEqual([...s.favSet()], [s.blockWords("inf", 0)[1].n]);
  assert.ok(app.text().includes("1 слово"), "the favourites card follows the star at once");
});

test("a guest sees no stars and is asked to sign in for favourites", async () => {
  const app = await loadApp({ signedIn: false });
  const s = app.scope;
  s.go("inf");
  assert.ok(app.text().includes("Избранное — после входа"));
  assert.equal(app.buttons().filter((b) => b.className === "star").length, 0);
  assert.ok(app.text().includes("Слова блока"), "the block's words are still listed");
  s.start("inf", s.blockItems("inf", 0, "choice"), "choice", 0);
  s.render();
  assert.equal(app.buttons().filter((b) => b.className === "star").length, 0, "no star in a round");
  s.round = null;
  // signing in shows them
  s.cloudUser = { uid: "u1" };
  s.go("inf");
  assert.ok(app.buttons().some((b) => b.className === "star"));
});

test("inside Claude, where there is no sign-in, favourites stay open", async () => {
  const app = await loadApp({ signedIn: false });
  const s = app.scope;
  s.local = false;
  s.go("inf");
  assert.ok(app.buttons().some((b) => b.className === "star"));
});
