// Names and fixed settings: sections, modes, which sections are still locked.

export const PERSONS = [
  ["ich", "я"],
  ["du", "ты"],
  ["er/sie/es", "он, она, оно"],
  ["wir", "мы"],
  ["ihr", "вы"],
  ["sie", "они"],
];
export const SECS = {
  inf: "Инфинитив",
  per: "Лица",
  perf: "Perfekt",
  modal: "Модальные глаголы",
  prep: "Предлоги",
  noun: "С артиклем",
  plur: "Множественное число",
  adj: "Слова",
  comp: "Сравнение",
  ppers: "Личные местоимения",
  pposs: "Притяжательные",
  wfrag: "Вопросительные слова",
};
// разделы в разработке: поставить false, чтобы открыть
// closed for now, shown with a lock. Verbs first: they are being completed to the whole A1 and A2 lists
// (Goethe/telc); nouns, prepositions, adjectives and pronouns wait until then. Saved progress stays.
export const LOCKED = {
  per: true,
  perf: true,
  modal: true,
  ppers: true,
  pposs: true,
  noun: true,
  plur: true,
  prep: true,
  adj: true,
  comp: true,
  wfrag: true,
};
export const ROUND = 10;
export const MODES = { cards: "Карточки", choice: "Выбор", type: "Написание" };
// what a mode asks of you: said under its name in a block's card
export const MODE_HINT = {
  cards: "вспомни перевод",
  choice: "выбери из вариантов",
  type: "напечатай слово сам",
};
export const CORE = ["cards", "choice", "type"];
export const PASSES = 3,
  FAV_ROUND = 20;
export const PAIRS = [
  [0, 1],
  [2, 3],
  [4, 5],
];
export const PREP_CASE = {
  A: "+ Akkusativ, всегда",
  D: "+ Dativ, всегда",
  W: "где? + Dativ · куда? + Akkusativ",
  G: "+ Genitiv (в разговоре часто Dativ)",
};

// the Firebase project (the key is public by design: access is set by the Firestore rules) and the SDK version
export const FB_VER = "13.4.0";
export const FB_CONFIG = {
  apiKey: "AIzaSyBnqI_tTsfAqM6nJTwetgopJE_LJA_FJLE",
  authDomain: "wortzack.firebaseapp.com",
  projectId: "wortzack",
  storageBucket: "wortzack.firebasestorage.app",
  messagingSenderId: "255318842478",
  appId: "1:255318842478:web:f3872b6a8cf5341c90da7f",
};
