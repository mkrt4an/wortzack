// The state shared by the screens; other modules change it through the setters.

/** @type {any} the Claude artifact database, when the page runs inside Claude */
export let db = null;
/** @type {string | null} */
export let uid = null;
/** @type {Record<string, StoredRound>} */
export let rounds = {};
/** @type {Round | null} */
export let round = null;
export let tab = "home";
export let backFromSet = "home";
export let backFromStats = "home";
export let statSec = "inf";
/** @type {number | null} */
export let statPick = null;
export let loaded = false;
export let saving = false;
export let local = false;
export function setDb(v) {
  db = v;
}

export function setUid(v) {
  uid = v;
}

export function setRounds(v) {
  rounds = v;
}

export function setRound(v) {
  round = v;
}

export function setTab(v) {
  tab = v;
}

export function setBackFromSet(v) {
  backFromSet = v;
}

export function setBackFromStats(v) {
  backFromStats = v;
}

export function setStatSec(v) {
  statSec = v;
}

export function setStatPick(v) {
  statPick = v;
}

export function setLoaded(v) {
  loaded = v;
}

export function setSaving(v) {
  saving = v;
}

export function setLocal(v) {
  local = v;
}

export const LSKEY = "wortzack.rounds.v1";
export const dirty = new Set();
