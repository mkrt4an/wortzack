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
import {
  ipaEl,
  ipaOf,
  pics,
  selected,
  setUpdFavCard,
  showExBtn,
  showLvl,
  showNum,
  subText,
  updFavCard,
} from "./prefs.js";
import { favGuest, favOn, favWords, starBtn } from "./progress.js";
import { advance, answer, grade, next, save, start } from "./round.js";
import { loaded, round, setRound, tab } from "./state.js";
import { $, btn, el, svgEl } from "./util.js";

function picEl(v) {
  const d = el("div", {
    className: "pic" + (Array.from(v.pic).filter((c) => c !== "\uFE0F").length > 1 ? " two" : ""),
    textContent: v.pic,
  });
  d.setAttribute("aria-hidden", "true");
  return d;
}
// round header: back to the blocks, where you are and the count; the progress bar under it
function roundTop(v) {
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
    round.kind === "fav"
      ? "Избранное"
      : round.kind === "err"
        ? "Повторение ошибок"
        : "Блок " + blockName(round.sec, round.block);
  return el(
    "div",
    { className: "top" },
    back,
    el(
      "div",
      { className: "rtitle" },
      // the block on the first line (it fits a phone with its level), the mode and the topic under it
      el("b", { textContent: what }),
      el("small", { textContent: MODES[round.mode] + " · " + SECS[round.sec] }),
    ),
    v ? el("span", { className: "mute cnt", textContent: round.i + 1 + "/" + round.list.length }) : null,
  );
}
const header = (v) => [
  roundTop(v),
  el(
    "div",
    { className: "pb acc rbar" },
    el("i", {
      style: "width:" + ((round.i + (round.result ? 1 : 0)) / round.list.length) * 100 + "%",
    }),
  ),
  el(
    "div",
    { className: "qrow" },
    pics && v.pic ? picEl(v) : null,
    el(
      "div",
      {},
      el("div", { className: "wline" }, el("div", { className: "ru", textContent: v.q }), starBtn(v)),
      subText(v) || (showLvl && v.level)
        ? el(
            "div",
            { className: "mute" },
            showLvl && v.level ? el("span", { className: "lvl", textContent: v.level }) : null,
            subText(v) || null,
          )
        : null,
    ),
  ),
  null,
];
const exBtn = () => {
  const b = btn("Пример предложения", toggleEx, round.ex ? "open" : "");
  b.setAttribute("aria-expanded", !!round.ex);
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
const exFoot = () => {
  if (!showExBtn) return el("span");
  const f = el("div", { className: "exfoot" }, exBtn());
  const v = round.list[round.i];
  if (round.ex && v.sde)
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
  const a = $("answer"),
    t = a && !round.result ? a.value : "";
  if (!round.ex && !round.result) round.exSeen = true;
  round.ex = !round.ex;
  render();
  const b = $("answer");
  if (b && t) b.value = t;
}
const solution = (v, label, ok) =>
  el(
    "div",
    { className: "fb " + (ok ? "good" : "bad") },
    el("span", { textContent: label }),
    el("b", { lang: "de", textContent: v.show }),
    ipaEl(v),
    v.ex ? el("span", { lang: "de", textContent: v.ex }) : null,
  );
const nextBtn = () => Object.assign(btn("Дальше", next, "primary"), { id: "next" });
function renderCard(view, v) {
  const parts = header(v),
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
  if (!round.open) {
    const show = btn(
      "Показать ответ",
      () => {
        round.open = true;
        render();
      },
      "primary",
    );
    card.append(el("div", { className: "acts" }, show), exFoot());
    view.append(card);
    show.focus();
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
    exFoot(),
  );
  view.append(card);
}
function renderChoice(view, v) {
  const res = round.result;
  round.options = round.options || options(v);
  const box = el("div", { className: "opts" });
  round.options.forEach((o, i) => {
    const right = o.key === v.key || o.de === v.de;
    const mark = !res ? "" : right ? "good" : o.de === res.text ? "bad" : "";
    const b = btn(
      (showNum ? i + 1 + ". " : "") + o.de,
      () => {
        if (round.result) return;
        const ok = right;
        round.result = { ok, text: o.de };
        save(v, ok, o.de);
        render();
        advance();
      },
      mark,
    );
    b.disabled = !!res;
    box.append(b);
  });
  const parts = header(v);
  // after the answer, how the word sounds, under the Russian word
  if (res && ipaOf(v)) parts[2].append(ipaEl(v));
  const card = el(
    "div",
    { className: "card" },
    ...parts,
    box,
    // the slot of "Дальше" is kept empty before the answer, so the options do not move
    res ? el("div", { className: "acts" }, nextBtn()) : el("div", { className: "acts slot" }),
  );
  card.append(exFoot());
  view.append(card);
  if (res) $("next").focus();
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
  const b = document.querySelectorAll(".opts button")[Number(e.key) - 1];
  if (b) b.click();
});
export function renderQuiz(view) {
  const sec = tab;
  if (LOCKED[sec]) {
    view.append(
      el(
        "div",
        { className: "card lockcard" },
        el("div", { className: "lockico", textContent: "🔒" }),
        el("h2", { textContent: SECS[sec] }),
        el("p", { className: "mute", textContent: "Раздел в разработке. Скоро откроется." }),
      ),
    );
    return;
  }
  if (!round) {
    if (!loaded) {
      view.append(el("div", { className: "card", textContent: "Загружаю прогресс…" }));
      return;
    }
    const b = selected[sec] ?? firstOpen(sec),
      todo = nextMode(sec, b),
      bad = badItems(sec);
    const grid = el("div", { className: "blocks" });
    for (let i = 0; i < nBlocks(sec); i++) {
      const lv = blocksOf(sec)[i].level;
      if (!i || blocksOf(sec)[i - 1].level !== lv)
        grid.append(el("div", { className: "blv", textContent: lv }));
      const x = btn(
        blockRange(sec, i),
        () => {
          selected[sec] = i;
          render();
        },
        total(sec, i) === PASSES * CORE.length ? "done" : "",
      );
      x.style.setProperty("--fill", Math.round(fill(sec, i) * 100) + "%");
      const t = total(sec, i),
        all = PASSES * CORE.length,
        cnt = t === all ? "✓" : "\u00a0",
        small = el("small", { textContent: cnt }),
        left = cdLeft(sec, i);
      x.setAttribute("aria-label", "Блок " + blockName(sec, i) + ", прогонов " + t + " из " + all);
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
            x.setAttribute("aria-label", "Блок " + blockName(sec, i) + ", прогонов " + t + " из " + all);
          },
        });
      }
      x.append(small);
      x.setAttribute("aria-pressed", i === b);
      grid.append(x);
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
    const hint =
      sec === "per"
        ? " · в прогоне 20 вопросов"
        : sec === "perf"
          ? " · пример ответа: ist gegangen"
          : sec === "prep"
            ? " · падеж покажется с ответом"
            : sec === "noun"
              ? " · ответ с артиклем: der Tisch"
              : sec === "plur"
                ? " · ответ: die Tische"
                : sec === "comp"
                  ? " · ответ: größer"
                  : "";
    const card = el("div", { className: "card lst" }),
      more = el("div", { className: "card lst" });
    // what is unfinished, with a small action after it: start over, or drop it
    const openNote = (r, act, fn) => {
      const n = el("small", { className: "unf" }, "Не закончен: " + done(r) + " из " + r.size);
      if (act) n.append(" · ", btn(act, fn, "inl"));
      return n;
    };
    // one primary button: an unfinished pass of the next mode, else any unfinished one, else the next pass
    const openOf = Object.fromEntries(Object.keys(MODES).map((m) => [m, openFor(sec, b, m)]));
    const lead = openOf[todo] ? todo : Object.keys(MODES).find((m) => openOf[m]) || todo;
    Object.keys(MODES).forEach((m, i) => {
      const n = passes(sec, b, m),
        o = openOf[m];
      const extra =
        sec === "per" && n < PASSES
          ? " (" + PERSONS[PAIRS[n][0]][0] + ", " + PERSONS[PAIRS[n][1]][0] + ")"
          : "";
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
      card.append(
        el(
          "div",
          { className: "stage" },
          label,
          el("span", {
            className: "dots",
            textContent: "●".repeat(n) + "○".repeat(PASSES - n),
            title: n + " из " + PASSES,
          }),
          o
            ? btn(
                "Продолжить",
                () => {
                  selected[sec] = b;
                  resume(o.id);
                },
                m === lead ? "primary" : "",
              )
            : guard(
                btn(
                  n >= PASSES ? "Ещё раз" : "Прогон " + (n + 1) + extra,
                  fresh,
                  m === lead ? "primary" : "",
                ),
                sec,
                b,
              ),
        ),
      );
    });
    openRounds(sec)
      .filter((r) => r.kind !== "block")
      .forEach((r) => {
        const label = el(
          "span",
          {},
          (r.kind === "fav" ? "★ Избранное" : "Повторение ошибок") + " · " + MODES[r.mode],
          openNote(r, "Сбросить", () => {
            abandon(r.id);
            render();
          }),
        );
        more.append(
          el(
            "div",
            { className: "stage" },
            label,
            btn("Продолжить", () => resume(r.id)),
          ),
        );
      });
    if (bad.length)
      more.append(
        el(
          "div",
          { className: "stage" },
          el(
            "span",
            {},
            "Ошибки из всех блоков",
            el("small", {
              className: "mute",
              style: "display:block",
              textContent:
                bad.length +
                " " +
                (bad.length % 10 === 1 && bad.length % 100 !== 11
                  ? "слово"
                  : bad.length % 10 >= 2 &&
                      bad.length % 10 <= 4 &&
                      (bad.length % 100 < 10 || bad.length % 100 >= 20)
                    ? "слова"
                    : "слов"),
            }),
          ),
          btn("Повторить", () => start(sec, shuffle(bad).slice(0, ROUND), "choice", null, "err")),
        ),
      );
    // the block's words, each with its star (for those who may keep favourites)
    const det = el("details", { className: "more" }),
      words = blockWords(sec, b);
    det.append(
      el(
        "summary",
        {},
        el("span", { textContent: "Слова блока" }),
        el("span", { textContent: String(words.length) }),
      ),
      el(
        "div",
        { className: "wlist" },
        ...words.map((v) =>
          el(
            "div",
            { className: "wrow" },
            el(
              "span",
              { className: "wde", lang: "de" },
              v.de,
              ipaOf(v) ? el("small", { className: "ipa", textContent: ipaOf(v) }) : null,
            ),
            el("span", { className: "wru", textContent: v.ru }),
            wordSpeak(sec, v),
            favOn() ? starBtn({ sec, n: v.n }, () => updFavCard()) : null,
          ),
        ),
      ),
    );
    more.append(det);
    // the whole list as a page of its own (words.html, for search too)
    if (sec === "inf") {
      const n = VERBS.filter((v) => v.level === "A1" || v.level === "A2").length;
      more.append(
        el(
          "a",
          { className: "lrow", href: "words.html#verbs" },
          el("span", { textContent: "Все глаголы A1–A2 списком" }),
          el("span", { className: "mute", textContent: String(n) }),
        ),
      );
    }
    // favourites: a section of their own, right under the block
    const favCard = el("div", { className: "card favc" });
    function fillFav() {
      favCard.textContent = "";
      if (!favOn()) return favCard.append(...favGuest());
      const fw = favWords(sec);
      if (!fw.length) {
        favCard.append(
          el("p", {
            className: "mute",
            textContent:
              "Отмечайте трудные слова звёздочкой ☆ в «Словах блока» или в раунде — они соберутся здесь из всех блоков.",
          }),
        );
        return;
      }
      favCard.append(
        el(
          "div",
          { className: "fhead" },
          el("span", { textContent: ruNum(fw.length, "слово", "слова", "слов") }),
          el("small", { className: "mute", textContent: "из всех блоков" }),
        ),
        el(
          "div",
          { className: "chips" },
          ...fw.map((v) => el("span", { className: "fchip", lang: "de", textContent: "★ " + v.de })),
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
      );
    }
    const pp = posOf(sec);
    view.append(
      pp.topics.length > 1
        ? pageTop(SECS[sec], pp.name, "pos:" + pp.id, pp.name)
        : pageTop(pp.name, TOPIC_SUB[sec], "home", "Учить"),
      grid,
      el("div", { className: "sec" }, "Блок " + blockName(sec, b), el("i", { textContent: hint })),
      card,
      el("div", { className: "sec", textContent: "★ Избранное" }),
      favCard,
    );
    view.append(el("div", { className: "sec", textContent: "Ещё" }), more);
    setUpdFavCard(fillFav);
    fillFav();
    return;
  }
  if (round.i >= round.list.length) {
    const good = round.results.filter((r) => r.ok).length,
      miss = round.results.filter((r) => !r.ok),
      rs = round.sec;
    const label =
      round.kind === "fav"
        ? "Избранное, " + MODES[round.mode]
        : round.block === null
          ? "Повторение ошибок"
          : "Блок " +
            blockName(rs, round.block) +
            ", " +
            MODES[round.mode] +
            ": пройдено " +
            passes(rs, round.block, round.mode) +
            " из " +
            PASSES;
    // the score, the note and the mistakes sit in the middle of the free space, the buttons at the bottom
    const mid = el(
      "div",
      { className: "ctr" },
      el("div", { className: "score", textContent: good + " из " + round.results.length }),
      el("div", { className: "mute cap", textContent: SECS[rs] + " · " + label }),
    );
    const card = el("div", { className: "card" }, roundTop(null), mid);
    if (!miss.length) mid.append(el("div", { className: "cap good", textContent: "Без ошибок" }));
    if (miss.length) {
      const list = el("div", { className: "errs" });
      miss.forEach((r) =>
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
        ),
      );
      mid.append(el("div", { className: "sec", textContent: "Ошибки" }), list);
    }
    const again = miss.map((r) => r.v),
      mode = round.mode,
      b = round.block,
      kind = round.kind;
    const row = el("div", { className: "acts col" });
    if (b !== null) {
      const order = [b, ...Array.from({ length: nBlocks(rs) }, (_, i) => i).filter((i) => i !== b)];
      const target = order.find((i) => nextMode(rs, i) && cdLeft(rs, i) <= 0);
      if (target !== undefined) {
        const m = nextMode(rs, target);
        row.append(
          (() => {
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
            return go;
          })(),
        );
      } else if (nextMode(rs, b) && cdLeft(rs, b) > 0)
        mid.append(
          el("div", {
            className: "mute",
            textContent: "Следующий прогон этого блока через " + fmtLeft(cdLeft(rs, b)) + ".",
          }),
        );
    }
    if (kind === "fav")
      row.append(btn("Ещё раз", () => start(rs, favList(rs), mode, null, "fav"), "primary"));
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
    return;
  }
  const v = round.list[round.i],
    res = round.result;
  if (round.mode === "cards") return renderCard(view, v);
  if (round.mode === "choice") return renderChoice(view, v);
  const input = el("input", {
    id: "answer",
    type: "text",
    lang: "de",
    autocomplete: "off",
    spellcheck: false,
    placeholder: v.sec === "inf" ? "Infinitiv" : v.sec === "per" ? "Форма глагола" : "hat/ist + Partizip II",
    value: res ? res.text : "",
    readOnly: !!res,
  });
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocorrect", "off");
  input.setAttribute(
    "aria-label",
    v.sec === "inf"
      ? "Инфинитив по-немецки"
      : v.sec === "per"
        ? "Форма глагола по-немецки"
        : "Perfekt по-немецки",
  );
  const form = el(
    "form",
    {
      className: "card",
      onsubmit: (e) => {
        e.preventDefault();
        res ? next() : answer(input.value);
      },
    },
    ...header(v),
    input,
  );
  if (!res) {
    const keys = el("div", { className: "keys" });
    ["ä", "ö", "ü", "ß"].forEach((c) =>
      keys.append(
        Object.assign(
          btn(c, () => {
            input.setRangeText(c, input.selectionStart, input.selectionEnd, "end");
            input.focus();
          }),
          // keep the keyboard up: the field does not lose focus on a tap
          { onpointerdown: (e) => e.preventDefault() },
        ),
      ),
    );
    const note = el("div", { id: "note" });
    if (round.hint) {
      note.className = "fb mid";
      note.textContent =
        v.sec === "perf"
          ? "Вспомогательный: " +
            v.aux +
            (v.mid ? ", с sich" : "") +
            ". Причастие начинается на «" +
            v.part.slice(0, 2) +
            "», букв: " +
            v.part.length
          : "Начинается на «" + v.de.slice(0, 2) + "», букв: " + v.de.length;
    }
    // on a short screen the picture hides while the keyboard is up
    input.onfocus = () => form.classList && form.classList.add("kb");
    input.onblur = () => form.classList && form.classList.remove("kb");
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
            round.hint = true;
            render();
            $("answer").value = t;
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
  } else {
    form.append(
      el(
        "div",
        { className: "fb " + (res.ok ? "good" : "bad") },
        el("span", {
          textContent: res.ok
            ? res.exact
              ? "Верно"
              : "Верно, но обрати внимание на написание"
            : "Неверно. Правильно:",
        }),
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
  form.append(exFoot());
  view.append(form);
  (res ? $("next") : input).focus();
}
