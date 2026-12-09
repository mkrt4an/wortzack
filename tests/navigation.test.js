"use strict";
// Home → part of speech → topic → blocks, with the sections still locked as in production.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp, playRound } = require("./helpers/app");

test("from home to a round and back, with the shipped LOCKED flags", async () => {
  const app = await loadApp({ unlock: false });
  const s = app.scope;
  const has = (t) => app.text().includes(t);

  assert.equal(s.tab, "home");
  for (const t of ["Части речи", "Глаголы", "Существительные", "Предлоги", "Прилагательные"])
    assert.ok(has(t), t);
  app.button("Местоимения").click();
  assert.equal(s.tab, "pos:pron");
  assert.ok(app.button("Вопросительные слова"), "question words are open");
  for (const t of ["Личные местоимения", "Притяжательные"]) {
    assert.ok(has(t), t);
    assert.equal(app.button(t), undefined, t + ": locked");
  }
  s.go("home");
  for (const t of ["Числительные", "Наречия", "Союзы"]) {
    assert.ok(has(t), t);
    assert.equal(app.button(t), undefined, t + ": locked, not a button");
  }
  assert.ok(app.button("Начать"), "start button without history");
  assert.ok(app.ids["tab-learn"].onclick && app.ids["tab-set"].onclick, "logo and settings in the app bar");
  assert.equal(app.ids["tab-stats"].disabled, true, "statistics is locked for now");

  app.button("Глаголы").click();
  assert.equal(s.tab, "pos:verb");
  assert.ok(has("Инфинитив") && has("Лица") && has("в разработке"));
  assert.ok(has("Модальные глаголы"), "modal verbs: a planned topic");
  assert.equal(app.button("Модальные глаголы"), undefined, "locked");
  assert.equal(app.button("Лица"), undefined, "locked topic is not a button");

  app.button("Инфинитив").click();
  assert.equal(s.tab, "inf");
  assert.ok(
    app.buttons().some((b) => b.title === "Назад: Глаголы"),
    "back to the verbs",
  );

  app.button("Прогон 1").click();
  assert.ok(s.round);
  playRound(app, { limit: 3 });
  app
    .buttons()
    .find((b) => b.title === "К блокам")
    .click();
  assert.equal(s.round, null);
  assert.equal(s.tab, "inf");

  s.go("home");
  assert.ok(has("Карточки, 3 из 10"));
  app.button("Продолжить").click();
  assert.equal(s.round.mode, "cards");
  assert.equal(s.round.i, 3);

  s.go("stats");
  assert.ok(has("Статистика"));
  s.go("set");
  assert.ok(has("Настройки") && has("Тренировка"));
});

test("locked sections cannot be opened from statistics", async () => {
  const app = await loadApp({ unlock: false });
  const s = app.scope;
  s.statSec = "per";
  s.go("stats");
  assert.equal(s.statSec, "inf");
  assert.equal(app.buttons().find((b) => b.textContent === "Лица").disabled, true);
});

test("statistics for every section", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  s.start("inf", s.blockItems("inf", 0, "type"), "type", 0);
  playRound(app, { typed: (v) => (v.n % 2 ? v.de : "falsch") });
  s.round = null;
  for (const sec of ["inf", "per", "perf"]) {
    s.statSec = sec;
    s.go("stats");
    assert.ok(app.text().includes("Статистика"), sec);
  }
  s.statSec = "inf";
  s.render();
  assert.ok(app.text().includes("50%"), "share of right answers");
  assert.ok(
    app.nodes().some((e) => e.className === "errs"),
    "list of mistakes",
  );
});

test("statistics: one row per block, a tap shows the word", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("stats");
  const squares = () => app.nodes().filter((e) => e.className.startsWith("sq"));
  assert.equal(app.byClass("brow").length, s.nBlocks("inf"));
  assert.equal(squares().length, s.VERBS.length);
  squares()[0].click();
  assert.equal(app.byClass("pick").length, 1);
  assert.ok(app.text().includes(s.VERBS[0].de), "the word under its row");
  squares()[0].click();
  assert.equal(app.byClass("pick").length, 0, "a second tap hides it");
});

test("settings open over a round and the back arrow returns into it; text size is adjustable", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  s.start("inf", s.blockItems("inf", 0, "choice"), "choice", 0);
  const run = s.round;
  s.go("set");
  assert.ok(app.text().includes("Размер текста"));
  const sizeBtn = (name) => app.buttons().find((b) => b.getAttribute("aria-label") === name);
  assert.deepEqual(
    s.SIZES.map((z) => z[1]),
    ["Мелкий", "Мельче", "Обычный", "Крупнее", "Крупный"],
  );
  sizeBtn("Мелкий").click();
  assert.equal(s.size, "xs");
  sizeBtn("Крупнее").click();
  assert.equal(s.size, "m");
  app
    .buttons()
    .find((b) => b.title === "Назад: упражнение")
    .click();
  assert.equal(s.tab, "inf");
  assert.equal(s.round, run, "the same round is still open");
});

test("prepositions: straight from home to their blocks; the case comes with the answer", async () => {
  const app = await loadApp({ unlock: false });
  const s = app.scope;
  const has = (t) => app.text().includes(t);

  assert.ok(has("30 предлогов"), "home card counts the prepositions");
  app.button("Предлоги").click();
  assert.equal(s.tab, "prep", "one topic: no in-between screen");
  assert.deepEqual(
    app
      .buttons()
      .filter((b) => /^\d+–\d+/.test(b.textContent))
      .map((b) => b.textContent.split(/\s/)[0]),
    ["1–10", "11–21", "1–9"],
    "21 A1 words in 2 blocks, then 9 A2 words",
  );
  assert.deepEqual(
    app.byClass("blv").map((x) => x.textContent),
    ["A1", "A2", "B1"],
    "a heading before each level, B1 too",
  );
  const b1 = app.byClass("lockb");
  assert.equal(b1.length, 1, "B1: one closed tile");
  assert.equal(b1[0].disabled, true, "it does not open");
  assert.equal(b1[0].getAttribute("aria-label"), "Уровень B1 в разработке");
  assert.ok(
    app.buttons().some((b) => b.title === "Назад: Учить"),
    "back to home",
  );

  app.button("Прогон 1").click();
  const v = s.round.list[0];
  assert.equal(v.sec, "prep");
  assert.ok(has("Предлоги"), "where you are, in the round header");
  assert.equal(app.byClass("star").length, 1, "a star by the word");
  app.byClass("star")[0].click();
  assert.deepEqual([...s.favSet("prep")], [v.n], "starred in the prepositions list");
  assert.deepEqual([...s.favSet()], [], "the verbs list is untouched");
  assert.equal(s.favItems("prep")[0], v, "a favourites round takes it");
  app.button("Показать ответ").click();
  assert.ok(has(v.de) && has(v.ex), "the word and its case");
  assert.match(v.ex, /Akkusativ|Dativ|Genitiv/);

  s.start("prep", [s.ITEMS.prep.find((x) => x.de === "statt")], "type", null, "err");
  s.answer("anstatt");
  assert.equal(s.round.result.ok, true, "anstatt is accepted for statt");
});

test("nouns: two topics; the article is required, the plural may be typed without die", async () => {
  const app = await loadApp({ unlock: false });
  const s = app.scope;
  const has = (t) => app.text().includes(t);
  app.button("Существительные").click();
  assert.equal(s.tab, "pos:noun");
  assert.ok(has("С артиклем") && has("Множественное число"));
  app.button("С артиклем").click();
  assert.equal(s.tab, "noun");
  assert.ok(app.buttons().some((b) => b.title === "Назад: Существительные"));

  const tisch = s.ITEMS.noun.find((x) => x.word === "Tisch");
  s.start("noun", [tisch, tisch], "type", null, "err");
  s.answer("Tisch");
  assert.equal(s.round.result, null, "without an article: asked again, not counted");
  s.answer("die Tisch");
  assert.equal(s.round.result.ok, false, "wrong article");
  s.next();
  s.answer("der tisch");
  assert.equal(s.round.result.ok, true);

  const opts = s.options(tisch).map((o) => o.de);
  assert.ok(opts.includes("die Tisch") && opts.includes("das Tisch"), "the other two articles are offered");

  const pl = s.ITEMS.plur.find((x) => x.word === "Apfel");
  s.start("plur", [pl, pl], "type", null, "err");
  s.answer("Äpfel");
  assert.equal(s.round.result.ok, true, "die may be left out");
  s.next();
  s.answer("die Apfel");
  assert.equal(s.round.result.ok, false);
  assert.equal(s.favWords("plur").length, 0);
});

test("adjectives: words and comparison; favourites shared by both topics", async () => {
  const app = await loadApp({ unlock: false });
  const s = app.scope;
  const has = (t) => app.text().includes(t);

  app.button("Прилагательные").click();
  assert.equal(s.tab, "pos:adj");
  assert.ok(has("Слова") && has("Сравнение"));
  app.button("Сравнение").click();
  assert.equal(s.tab, "comp");

  const gross = s.ITEMS.comp.find((x) => x.word === "groß");
  assert.equal(gross.de, "größer");
  assert.match(gross.ex, /am größten/);
  const opts = s.options(gross).map((o) => o.de);
  assert.ok(opts.includes("größer") && opts.includes("großer"), "the -er without umlaut is offered");

  s.start("comp", [gross], "type", null, "err");
  s.answer("groesser");
  assert.equal(s.round.result.ok, true, "oe for ö");

  const nass = s.ITEMS.comp.find((x) => x.word === "nass");
  s.start("comp", [nass], "type", null, "err");
  s.answer("nässer");
  assert.equal(s.round.result.ok, true, "both comparatives of nass");

  s.toggleFav(gross.n, "comp");
  assert.deepEqual(
    s.favWords("adj").map((v) => v.de),
    ["groß"],
    "starred in comparison, seen in words",
  );
  assert.equal(s.ITEMS.adj.find((x) => x.de === "rot").ex, "", "colours: no comparison line");
});

test("no umlaut inside eu: neu and teuer get plausible wrong comparatives", async () => {
  const { scope: s } = await loadApp();
  for (const w of ["neu", "teuer"]) {
    const v = s.ITEMS.comp.find((x) => x.word === w);
    for (let i = 0; i < 10; i++)
      assert.ok(!s.options(v).some((o) => o.de.includes("eü")), w + ": " + s.options(v).map((o) => o.de));
  }
  assert.equal(s.umlaut("Haus"), "Häus");
  assert.equal(s.umlaut("neu"), "neu");
});

test("question words: open from Местоимения; synonyms and other forms are accepted", async () => {
  const app = await loadApp({ unlock: false });
  const s = app.scope;
  const has = (t) => app.text().includes(t);

  assert.ok(has("20 слов"), "the home card counts the open topic");
  app.button("Местоимения").click();
  app.button("Вопросительные слова").click();
  assert.equal(s.tab, "wfrag");
  assert.ok(app.buttons().some((b) => b.title === "Назад: Местоимения"));

  const q = (de) => s.ITEMS.wfrag.find((x) => x.de === de);
  s.start("wfrag", [q("warum"), q("welcher"), q("wie viel")], "type", null, "err");
  s.answer("Wieso");
  assert.equal(s.round.result.ok, true, "wieso for warum");
  s.next();
  s.answer("welche");
  assert.equal(s.round.result.ok, true, "welche for welcher");
  s.next();
  s.answer("wie  viel");
  assert.equal(s.round.result.ok, true, "extra spaces do not matter");
  assert.match(q("wem").ex, /Dativ/);
});

test("the level badge on the card follows its setting", async () => {
  const app = await loadApp();
  const s = app.scope;
  s.go("inf");
  s.start("inf", s.blockItems("inf", 0, "choice"), "choice", 0);
  assert.equal(app.byClass("lvl").length, 0, "off by default");
  s.showLvl = true;
  s.render();
  assert.deepEqual(
    app.byClass("lvl").map((x) => x.textContent),
    [s.round.list[0].level],
  );
});

test("B1 comes under a lock in every open topic", async () => {
  const app = await loadApp({ unlock: false });
  const s = app.scope;
  for (const sec of Object.keys(s.SECS).filter((k) => !s.LOCKED[k])) {
    s.go(sec);
    assert.equal(app.byClass("blv").at(-1).textContent, "B1", sec + ": B1 is the last level");
    assert.equal(app.byClass("lockb").length, 1, sec + ": one closed tile");
  }
});

test("visits: each screen has its own path; nothing is sent off the site", async () => {
  const app = await loadApp();
  const s = app.scope;
  assert.equal(s.gcOn, false, "not counted in tests (no https page)");
  s.go("home");
  assert.deepEqual(s.screenOf(), { path: "/", title: "Главная" });
  s.go("stats");
  assert.equal(s.screenOf().path, "/stats");
  s.go("set");
  assert.equal(s.screenOf().path, "/settings");
  s.go("inf");
  assert.equal(s.screenOf().path, "/topic/inf");
  s.start("inf", s.blockItems("inf", 0, "choice"), "choice", 0);
  assert.deepEqual(s.screenOf(), { path: "/round/inf/choice", title: "Глаголы · Инфинитив · Выбор" });
  s.round.i = s.round.list.length;
  assert.equal(s.screenOf().path, "/done/inf/choice");
  assert.equal(s.gcLast, null, "nothing counted");
});
