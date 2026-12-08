"use strict";
// Loads the app script from index.html into Node with a minimal DOM stub.
// The returned `scope` reads and writes the app's top-level variables:
//   const app = await loadApp(); app.scope.go("inf"); app.scope.round.i
const fs = require("node:fs");
const path = require("node:path");

const HTML_PATH = path.join(__dirname, "..", "..", "index.html");

function readHtml() {
  return fs.readFileSync(HTML_PATH, "utf8");
}

/** JSON data blocks: <script type="application/json" id="...">, by id */
function dataBlocks(html) {
  const blocks = {};
  for (const m of html.matchAll(/<script type="application\/json" id="([^"]+)">([\s\S]*?)<\/script>/g))
    blocks[m[1]] = m[2];
  return blocks;
}

function appSource(html, { unlock }) {
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!match) throw new Error("index.html: inline <script> not found");
  let js = match[1];
  if (unlock) {
    const locked = /const LOCKED\s*=\s*\{[^}]*\};?/;
    if (!locked.test(js)) throw new Error("index.html: LOCKED declaration not found");
    js = js.replace(locked, "const LOCKED = {};");
  }
  return js;
}

class FakeElement {
  constructor(tag) {
    this.tag = tag;
    this.kids = [];
    this.className = "";
    this.attrs = {};
    this.disabled = false;
    this.hidden = false;
    this.value = "";
    this._t = "";
  }
  append(...kids) {
    for (const k of kids) this.kids.push(typeof k === "string" ? FakeElement.text(k) : k);
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }
  getAttribute(k) {
    return this.attrs[k] ?? "";
  }
  set textContent(v) {
    this._t = String(v);
    this.kids = [];
  }
  get textContent() {
    return this._t;
  }
  focus() {}
  select() {}
  setRangeText() {}
  click() {
    if (!this.disabled && this.onclick) this.onclick();
  }
  static text(s) {
    const t = new FakeElement("#text");
    t._t = s;
    return t;
  }
}

class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.map.set(k, String(v));
  }
  removeItem(k) {
    this.map.delete(k);
  }
}

const brokenStorage = {
  getItem() {
    throw new Error("storage blocked");
  },
  setItem() {
    throw new Error("storage blocked");
  },
  removeItem() {},
};

function walk(node, out = []) {
  if (node instanceof FakeElement) {
    out.push(node);
    node.kids.forEach((k) => walk(k, out));
  }
  return out;
}

/**
 * @param {object} [opts]
 * @param {boolean} [opts.unlock=true]  open the sections hidden behind LOCKED
 * @param {object|null} [opts.storage]  localStorage stand-in; null = no storage at all
 */
async function loadApp({ unlock = true, storage = new MemoryStorage() } = {}) {
  const html = readHtml();
  const ids = {};
  for (const [id, text] of Object.entries(dataBlocks(html))) ids[id] = FakeElement.text(text);
  const view = new FakeElement("div");
  ids.view = view;
  globalThis.window = {};
  globalThis.document = {
    createElement: (t) => new FakeElement(t),
    getElementById: (id) => ids[id] || (ids[id] = new FakeElement("x")),
    addEventListener() {},
    querySelectorAll: () => [],
  };
  if (storage) globalThis.localStorage = storage;
  else delete globalThis.localStorage;

  // eval inside the function body sees the app's top-level const/let
  const run = new Function(appSource(html, { unlock }) + "\n;return (code) => eval(code);")();
  const scope = new Proxy(
    {},
    {
      get: (_, name) => run(name),
      set: (_, name, value) => {
        run(`(v) => { ${name} = v; }`)(value);
        return true;
      },
    },
  );
  await new Promise((r) => setTimeout(r, 0));

  const nodes = () => walk(view);
  const buttons = () => nodes().filter((e) => e.tag === "button");
  return {
    run,
    scope,
    ids,
    view,
    storage,
    nodes,
    buttons,
    /** all text on screen, joined */
    text: () =>
      nodes()
        .map((e) => e._t)
        .join(" | "),
    /** first button whose own text, or the text of a child, starts with `prefix` */
    button: (prefix) => buttons().find((b) => walk(b).some((e) => e._t.startsWith(prefix))),
    byClass: (cls) => nodes().filter((e) => e.className === cls),
    /** first option button in a choice/spelling round */
    firstOption: () => nodes().find((e) => e.className === "opts").kids[0],
  };
}

/**
 * Answers the current round to the end, always correctly unless `typed` says otherwise.
 * `typed(item)` returns the text to type in the "type" mode (default: the right answer).
 * `limit` stops after that many questions.
 */
function playRound(app, { typed = (item) => item.de, limit = Infinity } = {}) {
  const s = app.scope;
  let count = 0;
  while (s.round.i < s.round.list.length && count < limit) {
    const mode = s.round.mode;
    if (mode === "cards") {
      app.button("Показать").click();
      app.button("Знал").click();
    } else if (mode === "choice" || mode === "spell") {
      app.firstOption().click();
      app.button("Дальше").click();
    } else {
      s.answer(typed(s.round.list[s.round.i]));
      s.next();
    }
    count++;
  }
}

module.exports = { readHtml, dataBlocks, loadApp, playRound, MemoryStorage, brokenStorage, walk };
