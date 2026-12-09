"use strict";
// Built-in word data: every item is complete and every question gets 4 distinct options.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp, readData } = require("./helpers/app");

const SECTIONS = ["inf", "per", "perf", "prep", "noun", "plur", "adj", "comp", "wfrag"];

// ---- the verbs-data block itself
const VERB_DATA = readData("verbs.json");
const nonEmpty = (x) => typeof x === "string" && x.trim() === x && x.length > 0;
const keysOf = (o) => Object.keys(o).sort();

test("verbs-data: every record has the expected shape", () => {
  for (const v of VERB_DATA) {
    const where = v.de;
    const extra = keysOf(v).filter(
      (k) => !["de", "ru", "en", "pic", "example", "present", "perfekt", "synonyms"].includes(k),
    );
    assert.deepEqual(extra, [], `${where}: unknown fields`);
    for (const f of ["de", "ru", "en", "pic"]) assert.ok(nonEmpty(v[f]), `${where}: ${f}`);
    assert.deepEqual(keysOf(v.example), ["de", "ru"], `${where}: example`);
    assert.ok(nonEmpty(v.example.de) && nonEmpty(v.example.ru), `${where}: example text`);
    assert.equal(v.present.length, 6, `${where}: six present forms`);
    assert.ok(v.present.every(nonEmpty), `${where}: present forms`);

    const p = v.perfekt;
    const extraP = keysOf(p).filter(
      (k) => !["aux", "participle", "reason", "alsoAux", "note", "example"].includes(k),
    );
    assert.deepEqual(extraP, [], `${where}: unknown perfekt fields`);
    assert.ok(["hat", "ist"].includes(p.aux), `${where}: aux`);
    assert.ok(nonEmpty(p.participle), `${where}: participle`);
    if (p.aux === "ist")
      assert.ok(["motion", "change", "exception", "event"].includes(p.reason), `${where}: reason for sein`);
    else assert.equal(p.reason, undefined, `${where}: reason only for sein`);
    if (p.alsoAux !== undefined) assert.notEqual(p.alsoAux, p.aux, `${where}: alsoAux differs from aux`);
    assert.ok(nonEmpty(p.example.de) && nonEmpty(p.example.ru), `${where}: perfekt example`);
    assert.ok(p.example.de.includes(p.participle), `${where}: perfekt example uses the participle`);
  }
});

test("verbs-data: infinitives are unique, synonyms exist and go both ways", () => {
  const names = VERB_DATA.map((v) => v.de);
  assert.equal(new Set(names).size, names.length, "duplicate infinitive");
  const byName = Object.fromEntries(VERB_DATA.map((v) => [v.de, v]));
  for (const v of VERB_DATA)
    for (const s of v.synonyms || []) {
      assert.ok(byName[s], `${v.de}: synonym ${s} is not in the list`);
      assert.ok((byName[s].synonyms || []).includes(v.de), `${s} should list ${v.de} back`);
    }
});

test("verbs-data: reflexive verbs keep sich in every form", () => {
  for (const v of VERB_DATA.filter((x) => x.de.startsWith("sich ")))
    assert.ok(
      v.present.every((f) => / (mich|dich|sich|uns|euch)$/.test(f)),
      `${v.de}: ${v.present}`,
    );
});

test("item counts", async () => {
  const { scope: s } = await loadApp();
  assert.equal(s.VERBS.length, 150);
  assert.equal(s.ITEMS.inf.length, 150);
  assert.equal(s.ITEMS.per.length, 900);
  assert.equal(s.ITEMS.perf.length, 150);
  assert.equal(s.nBlocks("inf") * s.ROUND, s.VERBS.length, "blocks cover all verbs");
  assert.equal(s.ITEMS.prep.length, 30);
  assert.equal(s.nBlocks("prep"), 3);
  assert.equal(s.ITEMS.noun.length, 150);
  assert.equal(s.ITEMS.plur.length, 150);
  assert.equal(s.nBlocks("noun"), 15);
  assert.equal(s.ITEMS.adj.length, 100);
  assert.equal(s.ITEMS.comp.length, 85, "colours and a few others have no comparative");
  assert.equal(s.nBlocks("comp"), 9);
  assert.equal(s.ITEMS.wfrag.length, 20);
  for (const v of s.ITEMS.noun) assert.match(v.de, /^(der|die|das) [A-ZÄÖÜ]/, v.de);
  for (const v of s.ITEMS.plur) assert.match(v.de, /^die [A-ZÄÖÜ]/, v.de);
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
