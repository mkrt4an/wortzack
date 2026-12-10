"use strict";
// Display settings: pictures, English line, option numbers, example sentences.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp, MemoryStorage } = require("./helpers/app");

const checkbox = (app, id) => app.nodes().find((e) => e.tag === "input" && e.id === id);
const pictures = (app) => app.nodes().filter((e) => /(^| )pic( |$)/.test(e.className));

test("settings screen has all switches", async () => {
  const app = await loadApp();
  app.scope.go("set");
  for (const id of ["auto", "pics", "en", "ipa", "num", "exbtn", "coolOn"]) assert.ok(checkbox(app, id), id);
  assert.ok(app.text().includes("Нумерация вариантов"));
  assert.ok(app.text().includes("Показывать английский перевод"));
});

test("pictures: on by default in every mode, switch is saved", async () => {
  const app = await loadApp();
  const s = app.scope;
  assert.equal(s.pics, true);
  for (const sec of ["inf", "per"])
    for (const mode of ["cards", "choice", "type"]) {
      s.go(sec);
      s.start(sec, s.blockItems(sec, 0, mode), mode, 0);
      assert.equal(pictures(app).length, 1, `${sec} ${mode}`);
    }
  s.round = null;
  s.go("set");
  const box = checkbox(app, "pics");
  box.checked = false;
  box.onchange();
  assert.equal(s.pics, false);
  assert.equal(app.storage.getItem("pics"), "0");
});

test("pictures made of two emoji get a smaller size", async () => {
  const app = await loadApp();
  const s = app.scope;
  const twoEmoji = s.ITEMS.inf.find((x) => x.de === "finden");
  s.go("inf");
  s.start("inf", [twoEmoji], "cards", 0);
  assert.equal(pictures(app)[0].className, "pic two");
});

test("switches are read back from storage", async () => {
  const storage = new MemoryStorage();
  Object.entries({ pics: "0", en: "1", num: "1", exbtn: "1", autoNext: "0", coolOn: "0" }).forEach(([k, v]) =>
    storage.setItem(k, v),
  );
  const { scope: s } = await loadApp({ storage });
  assert.deepEqual(
    [s.pics, s.showEn, s.showNum, s.showExBtn, s.auto, s.cool],
    [false, true, true, true, false, 0],
  );
});

test("English line only when switched on", async () => {
  const app = await loadApp();
  const s = app.scope;
  for (const [sec, i] of [
    ["inf", 10],
    ["per", 62],
    ["perf", 10],
  ]) {
    const item = s.ITEMS[sec][i];
    s.go(sec);
    s.showEn = false;
    s.start(sec, [item], "choice", 0);
    assert.ok(!s.subText(item).includes(item.en), `${sec} off`);
    assert.ok(!app.text().includes(item.en), `${sec} off on screen`);
    s.showEn = true;
    s.render();
    assert.ok(s.subText(item).includes(item.en), `${sec} on`);
  }
});

test("option numbers only when switched on", async () => {
  const app = await loadApp();
  const s = app.scope;
  const options = () => app.byClass("opts")[0].kids.map((b) => b.textContent);
  s.go("inf");
  s.start("inf", [s.ITEMS.inf[10]], "choice", 0);
  assert.ok(options().every((t) => !/^\d\. /.test(t)));
  s.showNum = true;
  s.render();
  assert.deepEqual(
    options().map((t) => t.slice(0, 3)),
    ["1. ", "2. ", "3. ", "4. "],
  );
});

test("example sentence button in every section and mode", async () => {
  const app = await loadApp();
  const s = app.scope;
  const box = () => app.byClass("exbox");
  s.showExBtn = true;
  for (const sec of ["inf", "per", "perf"])
    for (const mode of ["cards", "choice", "type"]) {
      const where = `${sec} ${mode}`;
      s.go(sec);
      s.start(sec, s.blockItems(sec, 0, mode).slice(0, 2), mode, 0);
      assert.equal(box().length, 0, `${where}: hidden at first`);
      app.button("Пример").click();
      assert.equal(box().length, 1, `${where}: shown`);
      assert.ok(
        box()[0].kids.every((k) => k.textContent),
        `${where}: German and Russian text`,
      );
      if (mode === "type") assert.equal(s.round.exSeen, true, `${where}: counts as a hint`);
      app.button("Пример").click();
      assert.equal(box().length, 0, `${where}: hidden again`);

      app.button("Пример").click();
      if (mode === "cards") {
        app.button("Показать").click();
        assert.equal(box().length, 1, `${where}: kept after reveal`);
        app.button("Знал").click();
      } else if (mode === "choice") {
        app.firstOption().click();
        assert.equal(box().length, 1, `${where}: kept after answer`);
        app.button("Дальше").click();
      } else {
        s.answer(s.round.list[s.round.i].de);
        assert.ok(app.button("Пример"), `${where}: button after answer`);
        s.next();
        assert.equal(s.rounds[s.round.id].answers[0].hint, true, `${where}: hint saved`);
      }
      assert.equal(box().length, 0, `${where}: closed on the next question`);
    }
});

test("pronunciation (IPA): on by default, under the answer, switch is saved", async () => {
  const app = await loadApp();
  const s = app.scope;
  const v = s.ITEMS.inf.find((x) => x.de === "wollen");
  assert.equal(v.ipa, "ˈvɔlən");
  assert.equal(s.showIpa, true);
  s.go("inf");
  s.start("inf", [v], "cards", 0);
  assert.ok(!app.text().includes("[ˈvɔlən]"), "not before the answer");
  app.button("Показать ответ").click();
  assert.ok(app.text().includes("[ˈvɔlən]"), "under the answer");
  s.showIpa = false;
  s.render();
  assert.ok(!app.text().includes("[ˈvɔlən]"), "switched off");
  const reflexive = s.ITEMS.inf.find((x) => x.de === "sich freuen");
  assert.ok(reflexive.ipa.startsWith("zɪç "), "the pronoun of a reflexive verb is part of it");
});

test("pronunciation (IPA): the switch is read back from storage", async () => {
  const storage = new MemoryStorage();
  storage.setItem("ipa", "0");
  const { scope: s } = await loadApp({ storage });
  assert.equal(s.showIpa, false);
});

test("pronunciation (IPA): after a choice answer and in the block word list", async () => {
  const app = await loadApp();
  const s = app.scope;
  const v = s.ITEMS.inf.find((x) => x.de === "wollen");
  s.go("inf");
  s.start("inf", [v], "choice", 0);
  assert.ok(!app.text().includes("[ˈvɔlən]"));
  app
    .buttons()
    .find((b) => b.textContent === "wollen")
    .click();
  assert.ok(app.text().includes("[ˈvɔlən]"));
  s.round = null;
  s.render();
  assert.ok(app.text().includes("["), "the word list shows it");
});

test("pronunciation (IPA): a pill with a speaker reads the word aloud", async () => {
  const spoken = [];
  const app = await loadApp();
  const s = app.scope;
  globalThis.window.speechSynthesis = {
    getVoices: () => [{ lang: "en-US" }, { lang: "de-DE", name: "German" }],
    cancel: () => {},
    speak: (u) => spoken.push(u),
  };
  globalThis.SpeechSynthesisUtterance = function (text) {
    this.text = text;
  };
  try {
    const v = s.ITEMS.inf.find((x) => x.de === "wollen");
    s.go("inf");
    s.start("inf", [v], "cards", 0);
    app.button("Показать ответ").click();
    const pill = app.nodes().find((e) => e.tag === "button" && /(^| )ipachip( |$)/.test(e.className));
    assert.ok(pill, "the pill is a button");
    assert.equal(pill.textContent, "🔊 [ˈvɔlən]");
    pill.click();
    assert.equal(spoken.length, 1);
    assert.equal(spoken[0].text, "wollen");
    assert.equal(spoken[0].lang, "de-DE");
    assert.equal(spoken[0].voice.name, "German");
  } finally {
    delete globalThis.window.speechSynthesis;
    delete globalThis.SpeechSynthesisUtterance;
  }
});
