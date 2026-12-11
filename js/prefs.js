// Display and behaviour settings (saved in localStorage) and their cards in the settings.

import { render } from "./main.js";
import { round } from "./state.js";
import { $, btn, el } from "./util.js";

export let updFavCard = () => {};
export function setUpdFavCard(v) {
  updFavCard = v;
}

export const selected = {
  inf: null,
  per: null,
  perf: null,
  prep: null,
  noun: null,
  plur: null,
  adj: null,
  comp: null,
  modal: null,
  ppers: null,
  pposs: null,
  wfrag: null,
};
export let auto = true;
try {
  auto = localStorage.getItem("autoNext") !== "0";
} catch (e) {}
function autoToggle() {
  const box = el("input", { type: "checkbox", id: "auto", checked: auto });
  box.onchange = () => {
    auto = box.checked;
    try {
      localStorage.setItem("autoNext", auto ? "1" : "0");
    } catch (e) {}
  };
  return el(
    "label",
    { className: "auto" },
    box,
    el("span", { textContent: "Сразу дальше, если ответ верный" }),
  );
}
export let pics = true;
try {
  pics = localStorage.getItem("pics") !== "0";
} catch (e) {}
function picToggle() {
  const box = el("input", { type: "checkbox", id: "pics", checked: pics });
  box.onchange = () => {
    pics = box.checked;
    try {
      localStorage.setItem("pics", pics ? "1" : "0");
    } catch (e) {}
    const a = $("answer"),
      t = a ? a.value : "";
    render();
    const b = $("answer");
    if (b && t && !(round && round.result)) b.value = t;
  };
  return el("label", { className: "auto" }, box, el("span", { textContent: "Показывать картинки" }));
}
let showEn = false;
try {
  showEn = localStorage.getItem("en") === "1";
} catch (e) {}
function enToggle() {
  const box = el("input", { type: "checkbox", id: "en", checked: showEn });
  box.onchange = () => {
    showEn = box.checked;
    try {
      localStorage.setItem("en", showEn ? "1" : "0");
    } catch (e) {}
    const a = $("answer"),
      t = a ? a.value : "";
    render();
    const b = $("answer");
    if (b && t && !(round && round.result)) b.value = t;
  };
  return el(
    "label",
    { className: "auto" },
    box,
    el("span", { textContent: "Показывать английский перевод" }),
  );
}
// the pronunciation (IPA) under the German word: on unless switched off
let showIpa = true;
try {
  showIpa = localStorage.getItem("ipa") !== "0";
} catch (e) {}
function ipaToggle() {
  const box = el("input", { type: "checkbox", id: "ipa", checked: showIpa });
  box.onchange = () => {
    showIpa = box.checked;
    try {
      localStorage.setItem("ipa", showIpa ? "1" : "0");
    } catch (e) {}
    const a = $("answer"),
      t = a ? a.value : "";
    render();
    const b = $("answer");
    if (b && t && !(round && round.result)) b.value = t;
  };
  return el(
    "label",
    { className: "auto" },
    box,
    el("span", { textContent: "Показывать транскрипцию (IPA)" }),
  );
}
export const ipaOf = (v) => (showIpa && v.ipa ? "[" + v.ipa + "]" : "");
export const ipaEl = (v) => (ipaOf(v) ? el("div", { className: "ipa", textContent: ipaOf(v) }) : null);
export let showLvl = false;
try {
  showLvl = localStorage.getItem("lvl") === "1";
} catch (e) {}
function lvlToggle() {
  const box = el("input", { type: "checkbox", id: "lvl", checked: showLvl });
  box.onchange = () => {
    showLvl = box.checked;
    try {
      localStorage.setItem("lvl", showLvl ? "1" : "0");
    } catch (e) {}
    const a = $("answer"),
      t = a ? a.value : "";
    render();
    const b = $("answer");
    if (b && t && !(round && round.result)) b.value = t;
  };
  return el("label", { className: "auto" }, box, el("span", { textContent: "Показывать уровень слова" }));
}
// line under the Russian word: English only when switched on
export const subText = (v) =>
  ["inf", "prep", "noun", "adj", "wfrag"].includes(v.sec)
    ? showEn
      ? v.en
      : ""
    : showEn
      ? v.sub
      : v.sub.replace(" (" + v.en + ")", "");
export let showExBtn = false;
try {
  showExBtn = localStorage.getItem("exbtn") === "1";
} catch (e) {}
function exToggle() {
  const box = el("input", { type: "checkbox", id: "exbtn", checked: showExBtn });
  box.onchange = () => {
    showExBtn = box.checked;
    try {
      localStorage.setItem("exbtn", showExBtn ? "1" : "0");
    } catch (e) {}
    const a = $("answer"),
      t = a && round && !round.result ? a.value : "";
    render();
    const b = $("answer");
    if (b && t) b.value = t;
  };
  return el("label", { className: "auto" }, box, el("span", { textContent: "Кнопка «Пример предложения»" }));
}
export let showNum = false;
try {
  showNum = localStorage.getItem("num") === "1";
} catch (e) {}
function numToggle() {
  const box = el("input", { type: "checkbox", id: "num", checked: showNum });
  box.onchange = () => {
    showNum = box.checked;
    try {
      localStorage.setItem("num", showNum ? "1" : "0");
    } catch (e) {}
    render();
  };
  return el(
    "label",
    { className: "auto" },
    box,
    el(
      "span",
      {},
      "Нумерация вариантов",
      el("small", { className: "mute", textContent: "Клавиши 1–4 работают всегда" }),
    ),
  );
}
function coolSetting() {
  const keep = () => {
    const a = $("answer"),
      v = a && round && !round.result ? a.value : "";
    render();
    const x = $("answer");
    if (x && v) x.value = v;
  };
  const save = () => {
    cool = coolOn ? coolMin : 0;
    try {
      localStorage.setItem("coolOn", coolOn ? "1" : "0");
      localStorage.setItem("cool", String(coolMin));
    } catch (e) {}
    keep();
  };
  const box = el("input", { type: "checkbox", id: "coolOn", checked: coolOn });
  box.onchange = () => {
    coolOn = box.checked;
    save();
  };
  const wrap = el(
    "div",
    {},
    el(
      "label",
      { className: "auto" },
      box,
      el(
        "span",
        {},
        "Охлаждение блоков",
        el("small", { className: "mute", textContent: "Перерыв между прогонами одного блока" }),
      ),
    ),
  );
  if (coolOn) {
    const row = el("div", { className: "segc cools" });
    COOLS.forEach(([m, t]) => {
      const x = btn(t, () => {
        coolMin = m;
        save();
      });
      x.setAttribute("aria-pressed", coolMin === m);
      row.append(x);
    });
    wrap.append(row);
  }
  return wrap;
}
// text size in rounds: the word and the answers (options, field, umlaut keys) together
const SIZES = [
  ["xs", "Мелкий", 22, 16],
  ["sm", "Мельче", 25, 18],
  ["s", "Обычный", 28, 20],
  ["m", "Крупнее", 32, 24],
  ["l", "Крупный", 36, 28],
];
let size = "s";
try {
  size = localStorage.getItem("size") || "s";
} catch (e) {}
function applySize() {
  const z = SIZES.find((x) => x[0] === size) || SIZES[2];
  const st = document.documentElement && document.documentElement.style;
  if (!st || !st.setProperty) return;
  st.setProperty("--fs-word", z[2] + "px");
  st.setProperty("--fs-answer", z[3] + "px");
}
applySize();
function sizeSetting() {
  const row = el("div", { className: "segc" });
  // five steps do not fit as words on a phone: each button is "Аа" in its own size
  SIZES.forEach(([k, t], i) => {
    const x = btn("Аа", () => {
      size = k;
      try {
        localStorage.setItem("size", k);
      } catch (e) {}
      applySize();
      render();
    });
    x.setAttribute("aria-pressed", size === k);
    x.setAttribute("aria-label", t);
    x.title = t;
    x.setAttribute("style", "font-size:" + (13 + i * 3) + "px");
    row.append(x);
  });
  const z = SIZES.find((x) => x[0] === size) || SIZES[2];
  return el(
    "div",
    { className: "sizes" },
    el(
      "span",
      {},
      "Размер текста в упражнениях",
      el("small", {
        className: "mute",
        textContent: z[1] + ": слово " + z[2] + " px, ответы " + z[3] + " px",
      }),
    ),
    row,
  );
}
export const toggles = () =>
  el(
    "div",
    { className: "setts" },
    el("div", { className: "sec", textContent: "Текст" }),
    el("div", { className: "card lst" }, sizeSetting()),
    el("div", { className: "sec", textContent: "Тренировка" }),
    el("div", { className: "card lst" }, autoToggle(), picToggle(), enToggle(), ipaToggle(), lvlToggle()),
    el("div", { className: "sec", textContent: "Выбор и примеры" }),
    el("div", { className: "card lst" }, numToggle(), exToggle()),
    el("div", { className: "sec", textContent: "Блоки" }),
    el("div", { className: "card lst" }, coolSetting()),
  );
// rest between passes of one block (minutes; 0 = off)
export let coolOn = true,
  coolMin = 5,
  cool = 5;
try {
  const c = localStorage.getItem("cool"),
    o = localStorage.getItem("coolOn");
  if (c !== null && c !== "" && !isNaN(+c)) {
    if (+c === 0) coolOn = false;
    else coolMin = +c;
  }
  if (o === "0") coolOn = false;
  if (o === "1") coolOn = true;
} catch (e) {}
cool = coolOn ? coolMin : 0;
const COOLS = [
  [5, "5 мин"],
  [60, "1 ч"],
  [480, "8 ч"],
  [1440, "24 ч"],
];
