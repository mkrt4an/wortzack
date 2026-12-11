// Saving progress: the browser copy, then the cloud.

import { cloudDirty, pushCloud } from "./cloud.js";
import { LSKEY, db, dirty, local, rounds, saving, setSaving, uid } from "./state.js";
import { setStatus } from "./util.js";

function saveLocal() {
  try {
    localStorage.setItem(LSKEY, JSON.stringify(rounds));
    dirty.clear();
    setStatus("Статистика сохраняется.");
  } catch (e) {
    setStatus("Не удалось сохранить ответ в браузере. Сделайте экспорт данных в настройках.");
  }
}
export async function flush() {
  if (local) {
    dirty.forEach((id) => cloudDirty.add(id));
    saveLocal();
    return pushCloud();
  }
  if (!db || !uid || saving) return;
  setSaving(true);
  while (dirty.size) {
    const id = dirty.values().next().value;
    dirty.delete(id);
    try {
      await db
        .collection("data/users/" + uid)
        .doc(id)
        .set(JSON.parse(JSON.stringify(rounds[id])));
      setStatus("Статистика сохраняется.");
    } catch (e) {
      dirty.add(id);
      setStatus("Не удалось сохранить ответ. Повторю после следующего ответа.");
      break;
    }
  }
  setSaving(false);
}
