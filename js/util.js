// Small helpers: DOM, text normalisation, the status line.

export const $ = (id) => document.getElementById(id);
export function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  Object.assign(e, props || {});
  for (const k of kids) if (k != null && k !== false) e.append(k);
  return e;
}
export const btn = (text, fn, cls) =>
  el("button", { type: "button", textContent: text, onclick: fn, className: cls || "" });
export const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");
export const plain = (s) =>
  norm(s).replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
// in "Лица" a leading pronoun is allowed: "ich gehe" counts as "gehe"
export const strip = (v, t) =>
  v.sec === "plur"
    ? norm(t).replace(/^(die\s+)?/, "die ")
    : v.sec === "per" || v.sec === "perf"
      ? norm(t).replace(/^(ich|du|er\/sie\/es|er|sie|es|wir|ihr)\s+/, "")
      : norm(t);
export function setStatus(t) {
  const e = $("status");
  const msg = t === "Статистика сохраняется." ? "" : t;
  e.textContent = msg;
  e.hidden = !msg;
  e.className = "fb mid";
}
// An SVG drawn with DOM calls, not parsed from text: no HTML is ever built from strings.
// `shapes` are [tag, attributes] pairs. Without createElementNS (the stand-in DOM of the tests): null.
export function svgEl(attrs, shapes) {
  if (!document.createElementNS) return null;
  const node = (tag, a) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in a) n.setAttribute(k, a[k]);
    return n;
  };
  const svg = node("svg", attrs);
  for (const [tag, a] of shapes) svg.append(node(tag, a));
  return svg;
}
