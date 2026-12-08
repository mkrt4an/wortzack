"use strict";
// Built-in word data: every item is complete and every question gets 4 distinct options.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./helpers/app");

const SECTIONS = ["inf", "per", "perf"];

test("item counts", async () => {
  const { scope: s } = await loadApp();
  assert.equal(s.VERBS.length, 150);
  assert.equal(s.ITEMS.inf.length, 150);
  assert.equal(s.ITEMS.per.length, 900);
  assert.equal(s.ITEMS.perf.length, 150);
  assert.equal(s.BLOCKS * s.ROUND, s.VERBS.length, "blocks cover all verbs");
});

test("every verb has conjugation, picture and examples", async () => {
  const { scope: s } = await loadApp();
  for (const v of s.VERBS) {
    assert.equal(s.CONJ[v.de]?.length, 6, `conjugation of ${v.de}`);
    assert.ok(s.PIC[v.de], `picture for ${v.de}`);
    assert.ok(s.EXS[v.de], `examples for ${v.de}`);
  }
  for (const sec of SECTIONS)
    for (const item of s.ITEMS[sec])
      assert.ok(item.sde && item.sru, `example sentence for ${sec}: ${item.q}`);
});

test("options: 4 distinct, one correct, no accepted alternative among wrong ones", async () => {
  const { scope: s } = await loadApp();
  for (const sec of SECTIONS)
    for (const item of s.ITEMS[sec])
      for (let i = 0; i < 5; i++) {
        const de = s.options(item).map((o) => o.de);
        assert.equal(new Set(de).size, 4, `${sec} ${item.q}: ${de}`);
        assert.ok(de.includes(item.de), `${sec} ${item.q}: right answer missing in ${de}`);
        for (const also of item.also || [])
          assert.ok(!de.includes(also), `${item.q}: accepted form ${also} offered as wrong`);
      }
});

test("spelling options: 4 distinct, one correct", async () => {
  const { scope: s } = await loadApp();
  for (const sec of SECTIONS)
    for (const item of s.ITEMS[sec].slice(0, 40)) {
      const de = s.spellOptions(item).map((o) => o.de);
      assert.equal(new Set(de).size, 4, `${sec} ${item.q}: ${de}`);
      assert.ok(de.includes(item.de));
    }
});

test("reflexive and separable Perfekt forms", async () => {
  const { scope: s } = await loadApp();
  const freuen = s.ITEMS.perf.find((x) => x.q === "Perfekt: sich freuen");
  assert.equal(freuen.de, "hat sich gefreut");
  assert.ok(
    s.options(freuen).every((o) => o.de.includes("sich")),
    "reflexive options keep sich",
  );
  const teil = s.ITEMS.perf.find((x) => x.q === "Perfekt: teilnehmen");
  assert.equal(teil.de, "hat teilgenommen");
  assert.ok(s.ITEMS.perf.filter((x) => x.mid).length >= 8, "reflexive verbs present");
});

test("pronoun is optional in the persons section", async () => {
  const { scope: s } = await loadApp();
  const refl = s.BYKEY.per[s.VERBS.find((v) => v.de === "sich freuen").n * 10];
  assert.equal(s.strip(refl, "ich freue mich"), "freue mich");
  assert.equal(s.strip(refl, "freue mich"), "freue mich");
  const geht = s.BYKEY.per[11 * 10 + 2];
  assert.equal(s.strip(geht, "Er geht"), "geht");
  assert.equal(s.strip(s.BYKEY.per[100 * 10 + 5], "sie weinen"), "weinen");
});
