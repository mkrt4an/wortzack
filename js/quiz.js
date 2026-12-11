// The round screen: card, choice and spelling.

import { exSpeak, ipaChip, wordSpeak } from "./audio.js";
import {
  abandon,
  badItems,
  blockItems,
  blockName,
  blockRange,
  blockWords,
  blocksOf,
  cdLeft,
  cdList,
  done,
  favList,
  fill,
  firstOpen,
  fmtLeft,
  fmtShort,
  guard,
  nBlocks,
  nextMode,
  openFor,
  openRounds,
  passes,
  resume,
  shuffle,
  total,
} from "./blocks.js";
import { CORE, FAV_ROUND, LOCKED, MODES, MODE_HINT, PAIRS, PASSES, PERSONS, ROUND, SECS } from "./config.js";
import { VERBS } from "./data.js";
import { TOPIC_SUB, lockIcon, pageTop, posOf, ruNum } from "./home.js";
import { render } from "./main.js";
import { options } from "./options.js";
import { ipaEl, ipaOf, selected, setUpdFavCard, showExBtn, subText, updFavCard } from "./prefs.js";
import { favGuest, favOn, favWords, starBtn } from "./progress.js";
import { advance, answer, grade, next, save, start } from "./round.js";
import { loaded, round, setRound, tab } from "./state.js";
import { $, btn, el, field, svgEl } from "./util.js";

function picEl(v) {
  const d = el("div", {
    className: "pic" + (Array.from(v.pic).filter((c) => c !== "\uFE0F").length > 1 ? " two" : ""),
    textContent: v.pic,
  });
  d.setAttribute("aria-hidden", "true");
  return d;
}
// round header: back to the blocks, where you are and the count; the progress bar under it
function roundTop(v, rd) {
  const back = Object.assign(
    btn(
      "←",
      () => {
        setRound(null);
        render();
      },
      "back",
    ),
    { title: "К блокам" },
  );
  back.setAttribute("aria-label", "К блокам");
  const what =
    rd.kind === "fav"
      ? "Избранное"
      : rd.kind === "err"
        ? "Повторение ошибок"
        : "Блок " + blockName(rd.sec, rd.block);
  return el(
    "div",
    { className: "top" },
    back,
    el(
      "div",
      { className: "rtitle" },
      // the block on the first line (it fits a phone with its level), the mode and the topic under it
      el("b", { textContent: what }),
      el("small", { textContent: MODES[rd.mode] + " · " + SECS[rd.sec] }),
    ),
    v ? el("span", { className: "mute cnt", textContent: rd.i + 1 + "/" + rd.list.length }) : null,
  );
}
// the level of the word and its star, in the top right corner of the word card
const corner = (v) => {
  const lvl = v.level ? el("span", { className: "lvl", textContent: v.level }) : null;
  const star = starBtn(v);
  return lvl || star ? el("div", { className: "corner" }, lvl, star) : null;
};
/** @returns {[HTMLElement, HTMLElement, HTMLElement, null]} the top, the bar, the question (the answer is added to it), a spare */
const header = (v, rd) => [
  roundTop(v, rd),
  el(
    "div",
    { className: "pb acc rbar" },
    el("i", {
      style: "width:" + ((rd.i + (rd.result ? 1 : 0)) / rd.list.length) * 100 + "%",
    }),
  ),
  el(
    "div",
    { className: "qrow wcard" },
    corner(v),
    v.pic ? picEl(v) : null,
    el(
      "div",
      {},
      el("div", { className: "wline" }, el("div", { className: "ru", textContent: v.q })),
      subText(v) ? el("div", { className: "mute", textContent: subText(v) }) : null,
    ),
  ),
  null,
];
const exBtn = (rd) => {
  const b = btn("Пример предложения", toggleEx, rd.ex ? "open" : "");
  b.setAttribute("aria-expanded", String(!!rd.ex));
  const chevron = svgEl(
    {
      viewBox: "0 0 24 24",
      width: "18",
      height: "18",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    [["path", { d: "M6 9l6 6 6-6" }]],
  );
  if (chevron) b.append(chevron);
  return b;
};
const exFoot = (rd) => {
  if (!showExBtn) return el("span");
  const f = el("div", { className: "exfoot" }, exBtn(rd));
  const v = rd.list[rd.i];
  if (rd.ex && v.sde)
    f.append(
      el(
        "div",
        { className: "exbox" },
        el(
          "div",
          { className: "exline" },
          el("div", { className: "exde", lang: "de", textContent: v.sde }),
          exSpeak(v),
        ),
        el("div", { className: "exru", textContent: v.sru }),
      ),
    );
  return f;
};
function toggleEx() {
  if (!round) return;
  const a = field("answer"),
    t = a && !round.result ? a.value : "";
  if (!round.ex && !round.result) round.exSeen = true;
  round.ex = !round.ex;
  render();
  const b = field("answer");
  if (b && t) b.value = t;
}
const nextBtn = () => Object.assign(btn("Дальше", next, "primary"), { id: "next" });
function renderCard(view, v, rd) {
  const parts = header(v, rd),
    group = parts[2];
  const card = el("div", { className: "card" }, ...parts);
  const answerBox = (cls) =>
    el(
      "div",
      { className: cls },
      el("b", { lang: "de", textContent: v.show }),
      ipaChip(v),
      v.ex ? el("span", { lang: "de", textContent: v.ex }) : null,
    );
  if (!rd.open) {
    // the place of the answer is kept (invisible), so the picture and the word do not jump when it appears
    const room = answerBox("fb ans");
    room.style.setProperty("visibility", "hidden");
    group.append(room);
    const show = btn(
      "Показать ответ",
      () => {
        rd.open = true;
        render();
      },
      "primary",
    );
    card.append(el("div", { className: "acts" }, show), exFoot(rd));
    view.append(card);
    show.focus({ preventScroll: true });
    return;
  }
  // the answer appears under the word; the pair stays in the middle
  group.append(answerBox("fb ans"));
  card.append(
    el(
      "div",
      { className: "acts" },
      btn("Знал", () => grade(true), "primary"),
      btn("Не знал", () => grade(false)),
    ),
    exFoot(rd),
  );
  view.append(card);
}
function renderChoice(view, v, rd) {
  const res = rd.result;
  rd.options = rd.options || options(v);
  const box = el("div", { className: "opts" });
  for (const o of rd.options) {
    const right = o.key === v.key || o.de === v.de;
    const mark = !res ? "" : right ? "good" : o.de === res.text ? "bad" : "";
    const b = btn(
      o.de,
      () => {
        if (rd.result) return;
        const ok = right;
        rd.result = { ok, text: o.de };
        save(v, ok, o.de);
        render();
        advance();
      },
      mark,
    );
    b.disabled = !!res;
    box.append(b);
  }
  const parts = header(v, rd);
  // how the word sounds, under the Russian word: shown after the answer, but its line is there from the
  // start (invisible), so the picture and the word do not jump when it appears
  const chip = ipaEl(v);
  if (chip) {
    if (!res) chip.style.setProperty("visibility", "hidden");
    parts[2].append(chip);
  }
  const card = el(
    "div",
    { className: "card" },
    ...parts,
    box,
    // the slot of "Дальше" is kept empty before the answer, so the options do not move
    res ? el("div", { className: "acts" }, nextBtn()) : el("div", { className: "acts slot" }),
  );
  card.append(exFoot(rd));
  view.append(card);
  if (res) $("next").focus({ preventScroll: true });
}
document.addEventListener("keydown", (e) => {
  if (
    tab === "stats" ||
    !round ||
    round.mode !== "choice" ||
    round.result ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  const b = /** @type {HTMLButtonElement | undefined} */ (
    document.querySelectorAll(".opts button")[Number(e.key) - 1]
  );
  if (b) b.click();
});
function renderLocked(view, sec) {
  view.append(
    el(
      "div",
      { className: "card lockcard" },
      el("div", { className: "lockico", textContent: "🔒" }),
      el("h2", { textContent: SECS[sec] }),
      el("p", { className: "mute", textContent: "Раздел в разработке. Скоро откроется." }),
    ),
  );
}

// ---- the block screen: tiles, the three modes, the open rounds, the word list, favourites ----

// one tile of the block grid: the range, the fill, the passes done; a cooling block counts down
// after a tile is tapped its modes are the thing to reach: they lie under the grid, so the page brings them in
function showModes() {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  document
    .querySelector?.(".modes")
    ?.scrollIntoView?.({ block: "nearest", behavior: calm ? "auto" : "smooth" });
}
function blockTile(sec, i, b) {
  const t = total(sec, i),
    all = PASSES * CORE.length,
    cnt = t === all ? "✓" : " ",
    small = el("small", { textContent: cnt }),
    left = cdLeft(sec, i);
  const x = btn(
    blockRange(sec, i),
    () => {
      selected[sec] = i;
      render();
      showModes();
    },
    t === all ? "done" : "",
  );
  x.style.setProperty("--fill", Math.round(fill(sec, i) * 100) + "%");
  const idle = "Блок " + blockName(sec, i) + ", прогонов " + t + " из " + all;
  x.setAttribute("aria-label", idle);
  if (left > 0) {
    x.className = (x.className + " cooling").trim();
    small.textContent = "❄ " + fmtShort(left);
    x.setAttribute("aria-label", "Блок " + blockName(sec, i) + " отдыхает");
    cdList.push({
      el: small,
      sec,
      b: i,
      text: (l) => "❄ " + fmtShort(l),
      restore: () => {
        x.className = x.className.replace(/\s*cooling/, "");
        small.textContent = cnt;
        x.setAttribute("aria-label", idle);
      },
    });
  }
  x.append(small);
  x.setAttribute("aria-pressed", String(i === b));
  return x;
}
function blockGrid(sec, b) {
  const grid = el("div", { className: "blocks" });
  for (let i = 0; i < nBlocks(sec); i++) {
    const lv = blocksOf(sec)[i].level;
    if (!i || blocksOf(sec)[i - 1].level !== lv)
      grid.append(el("div", { className: "blv", textContent: lv }));
    grid.append(blockTile(sec, i, b));
  }
  // B1 is coming: a closed tile under its own heading, in every topic
  const b1 = el(
    "button",
    { type: "button", className: "lockb", disabled: true, title: "B1 — в разработке" },
    lockIcon(),
    el("small", { textContent: "скоро" }),
  );
  b1.setAttribute("aria-label", "Уровень B1 в разработке");
  grid.append(el("div", { className: "blv", textContent: "B1" }), b1);
  return grid;
}

const SEC_HINT = {
  per: " · в прогоне 20 вопросов",
  perf: " · пример ответа: ist gegangen",
  prep: " · падеж покажется с ответом",
  noun: " · ответ с артиклем: der Tisch",
  plur: " · ответ: die Tische",
  comp: " · ответ: größer",
};

// what is unfinished, with a small action after it: start over, or drop it
function openNote(r, act, fn) {
  const n = el("small", { className: "unf" }, "Не закончен: " + done(r) + " из " + r.size);
  if (act) n.append(" · ", btn(act, fn, "inl"));
  return n;
}
// one mode of the block: its label, the dots of passes done, and the button to go on or start
function stageRow(sec, b, m, i, lead, o) {
  const n = passes(sec, b, m);
  const extra =
    sec === "per" && n < PASSES ? " (" + PERSONS[PAIRS[n][0]][0] + ", " + PERSONS[PAIRS[n][1]][0] + ")" : "";
  const fresh = () => {
    selected[sec] = b;
    start(sec, shuffle(blockItems(sec, b, m)), m, b);
  };
  const label = el(
    "span",
    {},
    i + 1 + ". " + MODES[m],
    el("small", { className: "hint", textContent: MODE_HINT[m] }),
  );
  if (o) label.append(openNote(o, "Заново", fresh));
  const kind = m === lead ? "primary" : "";
  const go = o
    ? btn(
        "Продолжить",
        () => {
          selected[sec] = b;
          resume(o.id);
        },
        kind,
      )
    : guard(btn(n >= PASSES ? "Ещё раз" : "Прогон " + (n + 1) + extra, fresh, kind), sec, b);
  return el(
    "div",
    { className: "stage" },
    label,
    el("span", {
      className: "dots",
      textContent: "●".repeat(n) + "○".repeat(PASSES - n),
      title: n + " из " + PASSES,
    }),
    go,
  );
}
function modesCard(sec, b) {
  const card = el("div", { className: "card lst modes" });
  const todo = nextMode(sec, b);
  // one primary button: an unfinished pass of the next mode, else any unfinished one, else the next pass
  const openOf = Object.fromEntries(Object.keys(MODES).map((m) => [m, openFor(sec, b, m)]));
  const lead = todo && openOf[todo] ? todo : Object.keys(MODES).find((m) => openOf[m]) || todo;
  for (const [i, m] of Object.keys(MODES).entries()) card.append(stageRow(sec, b, m, i, lead, openOf[m]));
  return card;
}

// favourite and error rounds that were left unfinished
function otherRounds(sec) {
  return openRounds(sec)
    .filter((r) => r.kind !== "block")
    .map((r) =>
      el(
        "div",
        { className: "stage" },
        el(
          "span",
          {},
          (r.kind === "fav" ? "★ Избранное" : "Повторение ошибок") + " · " + MODES[r.mode],
          openNote(r, "Сбросить", () => {
            abandon(r.id);
            render();
          }),
        ),
        btn("Продолжить", () => resume(r.id)),
      ),
    );
}
function badRow(sec, bad) {
  return el(
    "div",
    { className: "stage" },
    el(
      "span",
      {},
      "Ошибки из всех блоков",
      el("small", {
        className: "mute",
        style: "display:block",
        textContent: ruNum(bad.length, "слово", "слова", "слов"),
      }),
    ),
    btn("Повторить", () => start(sec, shuffle(bad).slice(0, ROUND), "choice", null, "err")),
  );
}
// the block's words, each with its star (for those who may keep favourites)
function wordsDetails(sec, b) {
  const words = blockWords(sec, b);
  return el(
    "details",
    { className: "more" },
    el(
      "summary",
      {},
      el("span", { textContent: "Слова блока" }),
      el("span", { textContent: String(words.length) }),
    ),
    el(
      "div",
      { className: "wlist" },
      ...words.map((w) =>
        el(
          "div",
          { className: "wrow" },
          el(
            "span",
            { className: "wde", lang: "de" },
            w.de,
            ipaOf(w) ? el("small", { className: "ipa", textContent: ipaOf(w) }) : null,
          ),
          el("span", { className: "wru", textContent: w.ru }),
          wordSpeak(sec, w),
          favOn() ? starBtn({ sec, n: w.n }, () => updFavCard()) : null,
        ),
      ),
    ),
  );
}
function moreCard(sec, b) {
  const more = el("div", { className: "card lst" }),
    bad = badItems(sec);
  more.append(...otherRounds(sec));
  if (bad.length) more.append(badRow(sec, bad));
  more.append(wordsDetails(sec, b));
  // the whole list as a page of its own (words.html, for search too)
  if (sec === "inf") {
    const n = VERBS.filter((w) => w.level === "A1" || w.level === "A2").length;
    more.append(
      el(
        "a",
        { className: "lrow", href: "words.html#verbs" },
        el("span", { textContent: "Все глаголы A1–A2 списком" }),
        el("span", { className: "mute", textContent: String(n) }),
      ),
    );
  }
  return more;
}

// favourites: a section of their own, right under the block; the second value redraws it
/** @returns {[HTMLElement, () => void]} */
function favSection(sec) {
  const favCard = el("div", { className: "card favc" });
  const filled = (fw) => [
    el(
      "div",
      { className: "fhead" },
      el("span", { textContent: ruNum(fw.length, "слово", "слова", "слов") }),
      el("small", { className: "mute", textContent: "из всех блоков" }),
    ),
    el(
      "div",
      { className: "chips" },
      ...fw.map((w) => el("span", { className: "fchip", lang: "de", textContent: "★ " + w.de })),
    ),
    el("p", {
      className: "mute",
      textContent:
        sec === "per"
          ? "Раунд: до " + FAV_ROUND + " вопросов, каждый глагол в двух случайных лицах."
          : "Раунд берёт до " + FAV_ROUND + " слов вперемешку.",
    }),
    el(
      "div",
      { className: "acts fmodes" },
      ...Object.keys(MODES).map((m, i) =>
        btn(MODES[m], () => start(sec, favList(sec), m, null, "fav"), i ? "" : "primary"),
      ),
    ),
  ];
  const fillFav = () => {
    favCard.textContent = "";
    const fw = favOn() ? favWords(sec) : [];
    if (!favOn()) favCard.append(...favGuest());
    else if (!fw.length)
      favCard.append(
        el("p", {
          className: "mute",
          textContent:
            "Отмечайте трудные слова звёздочкой ☆ в «Словах блока» или в раунде — они соберутся здесь из всех блоков.",
        }),
      );
    else favCard.append(...filled(fw));
  };
  return [favCard, fillFav];
}

function renderBlocks(view, sec) {
  if (!loaded) {
    view.append(el("div", { className: "card", textContent: "Загружаю прогресс…" }));
    return;
  }
  const b = selected[sec] ?? firstOpen(sec);
  const grid = blockGrid(sec, b),
    card = modesCard(sec, b),
    more = moreCard(sec, b);
  const [favCard, fillFav] = favSection(sec);
  const pp = posOf(sec);
  view.append(
    pp.topics.length > 1
      ? pageTop(SECS[sec], pp.name, "pos:" + pp.id, pp.name)
      : pageTop(pp.name, TOPIC_SUB[sec], "home", "Учить"),
    grid,
    el(
      "div",
      { className: "sec" },
      "Блок " + blockName(sec, b),
      el("i", { textContent: SEC_HINT[sec] ?? "" }),
    ),
    card,
    el("div", { className: "sec", textContent: "★ Избранное" }),
    favCard,
    el("div", { className: "sec", textContent: "Ещё" }),
    more,
  );
  setUpdFavCard(fillFav);
  fillFav();
}

// ---- the end of a round: the score, the mistakes, where to go next ----

function resultLabel(rs, rd) {
  if (rd.kind === "fav") return "Избранное, " + MODES[rd.mode];
  if (rd.block === null) return "Повторение ошибок";
  return (
    "Блок " +
    blockName(rs, rd.block) +
    ", " +
    MODES[rd.mode] +
    ": пройдено " +
    passes(rs, rd.block, rd.mode) +
    " из " +
    PASSES
  );
}
function missList(miss) {
  const list = el("div", { className: "errs" });
  for (const r of miss)
    list.append(
      el(
        "div",
        { className: "err" },
        el("span", { textContent: r.v.q }),
        el(
          "span",
          {},
          r.text ? el("s", { textContent: r.text }) : el("s", { textContent: "—" }),
          el("b", { lang: "de", textContent: r.v.show }),
        ),
      ),
    );
  return list;
}
// "Дальше": the next pass in this or another block that is not resting; else say when it opens
function nextRun(rs, b, row, mid) {
  const order = [b, ...Array.from({ length: nBlocks(rs) }, (_, i) => i).filter((i) => i !== b)];
  const target = order.find((i) => nextMode(rs, i) && cdLeft(rs, i) <= 0);
  if (target === undefined) {
    if (nextMode(rs, b) && cdLeft(rs, b) > 0)
      mid.append(
        el("div", {
          className: "mute",
          textContent: "Следующий прогон этого блока через " + fmtLeft(cdLeft(rs, b)) + ".",
        }),
      );
    return;
  }
  const m = nextMode(rs, target);
  const go = btn(
    "Дальше: " + MODES[m] + " · прогон " + (passes(rs, target, m) + 1),
    () => {
      selected[rs] = target;
      start(rs, shuffle(blockItems(rs, target, m)), m, target);
    },
    "primary",
  );
  // another block: said under the label, so the button stays one line
  if (target !== b) go.append(el("small", { textContent: "блок " + blockName(rs, target) }));
  row.append(go);
}
function renderResults(view, rd) {
  const good = rd.results.filter((r) => r.ok).length,
    miss = rd.results.filter((r) => !r.ok),
    rs = rd.sec;
  // the score, the note and the mistakes sit in the middle of the free space, the buttons at the bottom
  const mid = el(
    "div",
    { className: "ctr" },
    el("div", { className: "score", textContent: good + " из " + rd.results.length }),
    el("div", { className: "mute cap", textContent: SECS[rs] + " · " + resultLabel(rs, rd) }),
  );
  const card = el("div", { className: "card" }, roundTop(null, rd), mid);
  if (miss.length) mid.append(el("div", { className: "sec", textContent: "Ошибки" }), missList(miss));
  else mid.append(el("div", { className: "cap good", textContent: "Без ошибок" }));
  const again = miss.map((r) => r.v),
    mode = rd.mode,
    kind = rd.kind;
  const row = el("div", { className: "acts col" });
  if (rd.block !== null) nextRun(rs, rd.block, row, mid);
  if (kind === "fav") row.append(btn("Ещё раз", () => start(rs, favList(rs), mode, null, "fav"), "primary"));
  if (again.length)
    row.append(btn("Повторить ошибки", () => start(rs, again, mode, null, kind === "fav" ? "fav" : "err")));
  row.append(
    btn(
      "К блокам",
      () => {
        setRound(null);
        render();
      },
      "link",
    ),
  );
  card.append(row);
  view.append(card);
}

// ---- the spelling mode: type the German word ----

const SPELL_HOLD = { inf: "Infinitiv", per: "Форма глагола" };
const SPELL_LABEL = { inf: "Инфинитив по-немецки", per: "Форма глагола по-немецки" };
function spellInput(v, res) {
  const input = el("input", {
    id: "answer",
    type: "text",
    lang: "de",
    autocomplete: "off",
    spellcheck: false,
    placeholder: SPELL_HOLD[v.sec] ?? "hat/ist + Partizip II",
    value: res ? res.text : "",
    readOnly: !!res,
  });
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocorrect", "off");
  input.setAttribute("aria-label", SPELL_LABEL[v.sec] ?? "Perfekt по-немецки");
  return input;
}
function hintText(v) {
  if (v.sec !== "perf") return "Начинается на «" + v.de.slice(0, 2) + "», букв: " + v.de.length;
  return (
    "Вспомогательный: " +
    v.aux +
    (v.mid ? ", с sich" : "") +
    ". Причастие начинается на «" +
    v.part.slice(0, 2) +
    "», букв: " +
    v.part.length
  );
}
// before the answer: the umlaut keys, the hint, "Не знаю", "Проверить"
function spellTools(form, input, v, rd) {
  const keys = el("div", { className: "keys" });
  for (const c of ["ä", "ö", "ü", "ß"])
    keys.append(
      Object.assign(
        btn(c, () => {
          input.setRangeText(c, input.selectionStart, input.selectionEnd, "end");
          input.focus();
        }),
        // keep the keyboard up: the field does not lose focus on a tap
        { onpointerdown: (e) => e.preventDefault() },
      ),
    );
  const note = el("div", { id: "note" });
  if (rd.hint) {
    note.className = "fb mid";
    note.textContent = hintText(v);
  }
  // on a short screen the picture hides while the keyboard is up
  input.onfocus = () => form.classList?.add("kb");
  input.onblur = () => form.classList?.remove("kb");
  form.append(
    keys,
    note,
    el(
      "div",
      { className: "acts sub" },
      btn(
        "Подсказка",
        () => {
          const t = input.value;
          rd.hint = true;
          render();
          const a = field("answer");
          if (a) a.value = t;
        },
        "link",
      ),
      btn("Не знаю", () => answer("", true), "link"),
    ),
    el(
      "div",
      { className: "acts" },
      el("button", { type: "submit", className: "primary", textContent: "Проверить" }),
    ),
  );
}
// after the answer: right or wrong, the correct form, "Дальше"
function spellVerdict(form, v, res) {
  let head = "Неверно. Правильно:";
  if (res.ok) head = res.exact ? "Верно" : "Верно, но обрати внимание на написание";
  form.append(
    el(
      "div",
      { className: "fb " + (res.ok ? "good" : "bad") },
      el("span", { textContent: head }),
      el("b", { textContent: v.show }),
      v.ex ? el("span", { lang: "de", textContent: v.ex }) : null,
    ),
    el(
      "div",
      { className: "acts" },
      el("button", { type: "submit", id: "next", className: "primary", textContent: "Дальше" }),
    ),
  );
}
function renderSpelling(view, v, rd) {
  const res = rd.result;
  const input = spellInput(v, res);
  const form = el(
    "form",
    {
      className: "card",
      onsubmit: (e) => {
        e.preventDefault();
        if (res) next();
        else answer(input.value);
      },
    },
    ...header(v, rd),
    input,
  );
  if (res) spellVerdict(form, v, res);
  else spellTools(form, input, v, rd);
  form.append(exFoot(rd));
  view.append(form);
  if (res) $("next").focus({ preventScroll: true });
  else input.focus();
}

export function renderQuiz(view) {
  const sec = tab;
  if (LOCKED[sec]) return renderLocked(view, sec);
  if (!round) return renderBlocks(view, sec);
  if (round.i >= round.list.length) return renderResults(view, round);
  const v = round.list[round.i];
  if (round.mode === "cards") return renderCard(view, v, round);
  if (round.mode === "choice") return renderChoice(view, v, round);
  return renderSpelling(view, v, round);
}
