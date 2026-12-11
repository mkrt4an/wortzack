// The state shared by the screens; other modules change it through the setters.

export let db = null,
  uid = null,
  rounds = {},
  round = null,
  tab = "home",
  backFromSet = "home",
  backFromStats = "home",
  statSec = "inf",
  statPick = null,
  loaded = false,
  saving = false,
  local = false;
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
