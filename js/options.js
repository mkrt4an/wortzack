// The answer options of the choice mode.

import { shuffle } from "./blocks.js";
import { CONJ, ITEMS, VERBS } from "./data.js";

function perfOptions(v) {
  const { aux, part: P } = v,
    flip = aux === "hat" ? "ist" : "hat",
    south = (v.also || []).length > 0;
  const sep = /^(ein|an|auf|ab|aus|um|mit|zu|fern|teil|zurück)ge/,
    m = v.mid || "";
  const endT = P.endsWith("t") ? P.slice(0, -1) + "en" : P.endsWith("en") ? P.slice(0, -2) + "t" : P + "t";
  const geT = sep.test(P) ? P.replace(sep, "$1") : P.startsWith("ge") ? P.slice(2) : "ge" + P;
  const cand = [
    ...new Set([
      ...(south ? [] : [flip + " " + m + P]),
      aux + " " + m + endT,
      aux + " " + m + geT,
      aux + " " + VERBS[v.n - 1].de,
      ...(south ? [] : [flip + " " + m + endT, flip + " " + m + geT]),
    ]),
  ].filter((x) => x !== v.de && !(v.also || []).includes(x));
  const first = cand.slice(0, 1),
    rest = shuffle(cand.slice(1));
  const pad = shuffle(ITEMS.perf.filter((o) => o.key !== v.key).map((o) => aux + " " + m + o.part)).filter(
    (x) => x !== v.de && !cand.includes(x),
  );
  const picks = [...first, ...rest, ...pad].slice(0, 3);
  return shuffle([v, ...picks.map((x) => ({ key: "x" + x, de: x }))]);
}
// the plural: the same word with other endings and umlauts
// the "u" of "eu" (neu, teuer) is not a stem vowel
const umlaut = (w) =>
  w.replace(
    /(au|(?<![eE])[aou])(?!.*[aou])/i,
    (m) => ({ au: "äu", a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü" })[m] || m,
  );
function plurOptions(v) {
  const w = v.word,
    u = umlaut(w) === w ? null : umlaut(w);
  // endings that look possible for this kind of word
  const [ends, uends] = /e$/.test(w)
    ? [["n", "s", "", "r"], []]
    : /(el|er|en)$/.test(w)
      ? [
          ["n", "s", ""],
          ["", "n"],
        ]
      : /[sßzx]$/.test(w)
        ? [
            ["e", "en", "er"],
            ["e", "er"],
          ]
        : [
            ["e", "en", "er", "s", ""],
            ["e", "er"],
          ];
  const ok = (x) => x !== v.de && !v.also.includes(x);
  const form = (list) => [...new Set(list)].map((x) => "die " + x).filter(ok);
  let picks = shuffle(form([...ends.map((x) => w + x), ...(u ? uends.map((x) => u + x) : [])]));
  // too few: fill up with the plain endings
  if (picks.length < 3)
    picks = [
      ...picks,
      ...form(["e", "en", "er", "", "n", "s"].map((x) => w + x)).filter((x) => !picks.includes(x)),
    ];
  return shuffle([v, ...picks.slice(0, 3).map((x) => ({ key: "x" + x, de: x }))]);
}
// the article: the same word with the two other articles, and one other noun
function nounOptions(v) {
  const arts = ["der", "die", "das"].filter((a) => a !== v.art).map((a) => a + " " + v.word);
  const other = shuffle(ITEMS.noun.filter((o) => o.key !== v.key))[0];
  return shuffle([v, ...arts.map((x) => ({ key: "x" + x, de: x })), other]);
}
// the comparative: regular and umlauted -er, "mehr …", the base form
function compOptions(v) {
  const w = v.word,
    b = /e$/.test(w) ? w.slice(0, -1) : w,
    u = umlaut(b);
  const ok = (x) => x !== v.de && !v.also.includes(x);
  const all = (l) => [...new Set(l)].filter(ok);
  let picks = shuffle(all([b + "er", u + "er", "mehr " + w, w + "er"]));
  if (picks.length < 3)
    picks = [...picks, ...all([u + "erer", b + "erer", w]).filter((x) => !picks.includes(x))];
  return shuffle([v, ...picks.slice(0, 3).map((x) => ({ key: "x" + x, de: x }))]);
}
export function options(v) {
  if (v.sec === "perf") return perfOptions(v);
  if (v.sec === "plur") return plurOptions(v);
  if (v.sec === "noun") return nounOptions(v);
  if (v.sec === "comp") return compOptions(v);
  if (v.sec === "per") {
    const forms = [...new Set(CONJ[VERBS[v.vn - 1].de])].filter((x) => x !== v.de);
    const more = shuffle(VERBS.filter((o) => o.n !== v.vn).map((o) => CONJ[o.de][v.p])).filter(
      (x) => x !== v.de && !forms.includes(x),
    );
    const picks = [...shuffle(forms), ...more].slice(0, 3);
    return shuffle([v, ...picks.map((x) => ({ key: "x" + x, de: x }))]);
  }
  const others = ITEMS[v.sec]
    .filter((o) => o.key !== v.key && !v.alt.includes(o.de))
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  return [v, ...others].sort(() => Math.random() - 0.5);
}
