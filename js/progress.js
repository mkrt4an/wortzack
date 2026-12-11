// Statistics of a word and of a section, the favourites.

import { pool } from "./blocks.js";
import { cloudUser, fb, loadFirebase, signIn } from "./cloud.js";
import { ITEMS } from "./data.js";
import { lockIcon } from "./home.js";
import { dirty, local, rounds } from "./state.js";
import { flush } from "./store.js";
import { btn, el } from "./util.js";

// what one answer does to the numbers of its word
function tally(x, a, roundAt) {
  x.seen++;
  x.last = a.t || roundAt;
  x.lastOk = !!a.ok;
  if (a.ok) {
    x.ok++;
    if ((a.m || "type") === "type") x.streak = a.hint ? 0 : x.streak + 1;
  } else {
    x.streak = 0;
    x.wrong.push(String(a.a || "—"));
  }
}
export function stats(sec) {
  const s = {};
  for (const v of ITEMS[sec]) s[v.key] = { seen: 0, ok: 0, streak: 0, last: 0, lastOk: false, wrong: [] };
  const played = Object.values(rounds)
    .filter((r) => r.section === sec && Array.isArray(r.answers))
    .sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  for (const r of played)
    for (const a of r.answers ?? []) {
      if (a.m === "spell") continue; // the old spelling mode, removed
      if (s[a.n]) tally(s[a.n], a, r.at);
    }
  return s;
}
// good: 3 correct in a row without hint; bad: last answer wrong
export function state(x) {
  if (!x.seen) return "new";
  if (x.streak >= 3) return "good";
  return x.lastOk ? "mid" : "bad";
}
// favourites: one list for the verbs (all their sections), one for the prepositions
const favDoc = (sec) =>
  sec === "prep"
    ? "favprep"
    : sec === "noun" || sec === "plur"
      ? "favnoun"
      : sec === "adj" || sec === "comp"
        ? "favadj"
        : sec === "wfrag"
          ? "favwfrag"
          : "favorites";
export const favSet = (sec = "inf") => new Set((rounds[favDoc(sec)] && rounds[favDoc(sec)].list) || []);
export const favWords = (sec = "inf") => {
  const f = favSet(sec);
  return pool(sec).filter((v) => f.has(v.n));
};
function toggleFav(n, sec = "inf") {
  const f = favSet(sec),
    id = favDoc(sec);
  if (f.has(n)) f.delete(n);
  else f.add(n);
  rounds[id] = { section: "fav", list: [...f].sort((a, b) => a - b), u: Date.now() };
  dirty.add(id);
  flush();
}
// favourites are for signed-in users; inside Claude there is no sign-in, so there they stay open
export const favOn = () => !local || !!cloudUser;
// what a guest sees in place of the favourites
export function favGuest() {
  const b = btn(fb ? "Войти через Google" : "Загружаю…", signIn, "primary");
  b.disabled = !fb;
  if (!fb)
    loadFirebase().then(
      () => {
        b.textContent = "Войти через Google";
        b.disabled = false;
      },
      () => {
        b.textContent = "Нет связи";
      },
    );
  const h = el(
    "div",
    { className: "lockh" },
    lockIcon(),
    el("b", { textContent: "Избранное — после входа" }),
  );
  return [
    h,
    el("p", {
      className: "mute",
      textContent:
        "Отмечайте трудные слова звёздочкой ☆ и тренируйте их отдельным раундом. Избранное хранится в аккаунте и есть на всех устройствах.",
    }),
    el("div", { className: "acts" }, b),
  ];
}
export function starBtn(v, after) {
  if (!favOn()) return null;
  const n = v.vn || v.n;
  const b = el("button", { type: "button", className: "star" });
  const upd = () => {
    const on = favSet(v.sec).has(n);
    b.textContent = on ? "★" : "☆";
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", on ? "Убрать из избранного" : "Добавить в избранное");
    b.title = b.getAttribute("aria-label") ?? "";
  };
  upd();
  b.onclick = () => {
    toggleFav(n, v.sec);
    upd();
    if (after) after();
  };
  return b;
}
