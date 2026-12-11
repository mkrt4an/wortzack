// Home and topic screens: parts of speech, topics, blocks.

import {
  blockItems,
  blockName,
  cdLeft,
  done,
  fill,
  firstOpen,
  nBlocks,
  nextMode,
  openRounds,
  passes,
  resume,
  shuffle,
} from "./blocks.js";
import { LOCKED, MODES, PASSES, SECS } from "./config.js";
import { ITEMS, VERBS } from "./data.js";
import { go, render } from "./main.js";
import { selected } from "./prefs.js";
import { state, stats } from "./progress.js";
import { start } from "./round.js";
import { moveHint } from "./settings.js";
import { dirty, loaded, rounds, setTab } from "./state.js";
import { flush } from "./store.js";
import { btn, el } from "./util.js";

// ---- navigation: home (parts of speech) -> topics -> blocks
export const POS = [
  {
    id: "verb",
    name: "Глаголы",
    pic: "🏃",
    topics: ["inf", "per", "perf", "modal"],
    open: true,
    unit: "слов",
  },
  {
    id: "noun",
    name: "Существительные",
    pic: "🏠",
    topics: ["noun", "plur"],
    open: true,
    unit: "слов",
  },
  { id: "prep", name: "Предлоги", pic: "🧭", topics: ["prep"], open: true, unit: "предлогов" },
  { id: "adj", name: "Прилагательные", pic: "🎨", topics: ["adj", "comp"], open: true, unit: "слов" },
  // in the works: shown on the home screen with a lock
  {
    id: "pron",
    name: "Местоимения",
    pic: "👤",
    topics: ["wfrag", "ppers", "pposs"],
    open: true,
    unit: "слов",
  },
  { id: "num", name: "Числительные", pic: "🔢" },
  { id: "adv", name: "Наречия", pic: "⏱️" },
  { id: "conj", name: "Союзы", pic: "🔗" },
];
const TOPIC_PIC = {
  inf: "🔤",
  per: "👤",
  perf: "⏪",
  prep: "🧭",
  noun: "🏷️",
  plur: "👥",
  adj: "🎨",
  comp: "📈",
  modal: "🔑",
  ppers: "🙋",
  pposs: "👜",
  wfrag: "❓",
};
// "1 слово", "2 слова", "5 слов"
export const ruNum = (n, one, few, many) =>
  n +
  " " +
  (n % 10 === 1 && n % 100 !== 11
    ? one
    : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)
      ? few
      : many);
const nWords = (sec) => ruNum(ITEMS[sec].length, "слово", "слова", "слов");
const nVerbs = () => ruNum(VERBS.length, "глагол", "глагола", "глаголов");
// counted from the data, so they follow new words
export const TOPIC_SUB = {
  inf: nWords("inf"),
  per: ruNum(ITEMS.per.length, "форма", "формы", "форм") + ": " + nVerbs() + " × 6 лиц",
  perf: nVerbs(),
  prep: ruNum(ITEMS.prep.length, "предлог", "предлога", "предлогов") + " A1–A2",
  noun: nWords("noun") + ": der, die, das",
  plur: nWords("plur"),
  adj: nWords("adj"),
  comp: nWords("comp") + ": größer, am größten",
  wfrag: nWords("wfrag") + ": wer, wo, wann…",
};
// a part of speech is open while at least one of its topics is
const posOpen = (p) => !!p.open && !!p.topics && p.topics.some((t) => !LOCKED[t]);
export const posOf = (sec) => POS.find((p) => p.topics && p.topics.includes(sec)) || POS[0];
// "Глаголы · Инфинитив", or just "Предлоги" when the part of speech has one topic
export const secLabel = (sec) => {
  const p = posOf(sec);
  return p.topics.length > 1 ? p.name + " · " + SECS[sec] : p.name;
};
export const lockSvg =
  '<svg class="lk" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function lockNote(text) {
  const m = el(
    "div",
    { className: "m", style: "display:flex;align-items:center;gap:4px" },
    el("span", { textContent: text }),
  );
  if (m.insertAdjacentHTML) m.insertAdjacentHTML("afterbegin", lockSvg);
  return m;
}
// a share as percent with tenths, a comma, no ",0": 0%, 0,4%, 12,7%, 50%
const pct = (f) => String(Math.round(f * 1000) / 10).replace(".", ",") + "%";
const bar = (f) => el("div", { className: "pb" }, el("i", { style: "width:" + Math.round(f * 100) + "%" }));
// page header for nested screens: back like in a round, a big title, where you are under it
export function pageTop(title, sub, to, toName) {
  const back = Object.assign(
    btn("←", () => go(to), "back"),
    { title: "Назад: " + toName },
  );
  back.setAttribute("aria-label", "Назад: " + toName);
  return el(
    "div",
    { className: "top ph" },
    back,
    el(
      "div",
      { className: "rtitle" },
      el("b", { textContent: title }),
      sub ? el("small", { textContent: sub }) : null,
    ),
  );
}
function resumeInfo() {
  let best = null,
    bt = 0;
  for (const r of Object.values(rounds)) {
    if (!r || !Array.isArray(r.answers) || !r.answers.length || r.kind !== "block" || LOCKED[r.section])
      continue;
    const t = Math.max(...r.answers.map((a) => a.t || 0));
    if (t > bt) {
      bt = t;
      best = r;
    }
  }
  const sec = best ? best.section : "inf",
    open = openRounds(sec).find((r) => r.kind === "block");
  if (open)
    return {
      sec,
      b: open.block,
      run: open,
      sub:
        "Блок " +
        blockName(sec, open.block) +
        " · " +
        MODES[open.mode] +
        ", " +
        done(open) +
        " из " +
        open.size,
      prog: fill(sec, open.block),
      label: "Продолжить",
    };
  const b = best ? firstOpen(sec) : 0,
    m = nextMode(sec, b);
  return {
    sec,
    b,
    m,
    sub:
      "Блок " +
      blockName(sec, b) +
      " · " +
      (m ? MODES[m] + ", прогон " + (passes(sec, b, m) + 1) + " из " + PASSES : "всё пройдено"),
    prog: fill(sec, b),
    label: best ? "Продолжить" : "Начать",
  };
}
function goResume(ri) {
  setTab(ri.sec);
  selected[ri.sec] = ri.b;
  if (ri.run) return resume(ri.run.id);
  if (ri.m && cdLeft(ri.sec, ri.b) <= 0)
    return start(ri.sec, shuffle(blockItems(ri.sec, ri.b, ri.m)), ri.m, ri.b);
  render();
}
export function renderHome(view) {
  if (loaded) {
    const h = moveHint();
    if (h) view.append(h);
  }
  if (loaded) {
    const ri = resumeInfo();
    view.append(
      el(
        "div",
        { className: "card cont" },
        el("div", { className: "cap", textContent: "Следующий шаг" }),
        el("div", { className: "t", textContent: secLabel(ri.sec) }),
        el("div", { className: "s", textContent: ri.sub }),
        bar(ri.prog),
        btn(ri.label, () => goResume(ri), "primary"),
      ),
    );
  } else view.append(el("div", { className: "card", textContent: "Загружаю прогресс…" }));
  view.append(el("div", { className: "sec", textContent: "Части речи" }));
  POS.filter(posOpen).forEach((p) => {
    const k = p.topics.find((t) => !LOCKED[t]) || p.topics[0],
      st = loaded ? stats(k) : {},
      learned = Object.values(st).filter((x) => state(x) === "good").length,
      all = ITEMS[k].length;
    // one topic: straight to its blocks
    const to = p.topics.length > 1 ? "pos:" + p.id : k;
    view.append(
      el(
        "button",
        { type: "button", className: "row2 pos", onclick: () => go(to) },
        el("div", { className: "ico", textContent: p.pic }),
        el(
          "div",
          { className: "b" },
          el("div", { className: "n", textContent: p.name }),
          el("div", {
            className: "m",
            textContent: all + " " + p.unit + " · выучено " + learned + " (" + pct(learned / all) + ")",
          }),
          bar(learned / all),
        ),
        el("span", { className: "chv", textContent: "›" }),
      ),
    );
  });
  view.append(
    el("p", {
      className: "foot mute",
      textContent: "Выучено — 3 верных ответа подряд в режиме «Написание» без подсказки.",
    }),
  );
  // the parts still in the works: dimmed rows with a lock, like a locked topic;
  // one with planned topics opens to show them
  POS.filter((p) => !posOpen(p)).forEach((p) => {
    const n = p.topics ? p.topics.length : 0;
    view.append(
      el(
        n ? "button" : "div",
        n
          ? { type: "button", className: "row2 pos off", onclick: () => go("pos:" + p.id) }
          : { className: "row2 pos off" },
        el("div", { className: "ico", textContent: p.pic }),
        el(
          "div",
          { className: "b" },
          el("div", { className: "n", textContent: p.name }),
          lockNote(
            n ? "в разработке · " + n + " " + (n === 1 ? "тема" : n < 5 ? "темы" : "тем") : "в разработке",
          ),
        ),
        n ? el("span", { className: "chv", textContent: "›" }) : null,
      ),
    );
  });
}
export function renderTopics(view, id) {
  const p = POS.find((x) => x.id === id) || POS[0];
  view.append(pageTop(p.name, "", "home", "Учить"));
  p.topics.forEach((k) => {
    if (LOCKED[k]) {
      view.append(
        el(
          "div",
          { className: "row2 off" },
          el("div", { className: "ico", textContent: TOPIC_PIC[k] }),
          el(
            "div",
            { className: "b" },
            el("div", { className: "n", textContent: SECS[k] }),
            lockNote("в разработке"),
          ),
        ),
      );
      return;
    }
    let f = 0;
    if (loaded) for (let b = 0; b < nBlocks(k); b++) f += fill(k, b);
    f /= nBlocks(k);
    view.append(
      el(
        "button",
        { type: "button", className: "row2", onclick: () => go(k) },
        el("div", { className: "ico", textContent: TOPIC_PIC[k] }),
        el(
          "div",
          { className: "b" },
          el("div", { className: "n", textContent: SECS[k] }),
          el("div", {
            className: "m",
            textContent: TOPIC_SUB[k] + " · пройдено " + Math.round(f * 100) + "%",
          }),
          bar(f),
        ),
        el("span", { className: "chv", textContent: "›" }),
      ),
    );
  });
}
export function exportData() {
  return JSON.stringify({ app: "wortzack", v: 1, rounds }, null, 0);
}
export function importData(text) {
  let o;
  try {
    o = JSON.parse(text);
  } catch (e) {
    return -1;
  }
  const src = o && typeof o === "object" ? (o.rounds && typeof o.rounds === "object" ? o.rounds : o) : null;
  if (!src) return -1;
  let n = 0;
  for (const [id, r] of Object.entries(src)) {
    if (!r || typeof r !== "object" || !(Array.isArray(r.answers) || r.section === "fav")) continue;
    rounds[id] = r;
    dirty.add(id);
    n++;
  }
  if (n) flush();
  return n;
}
