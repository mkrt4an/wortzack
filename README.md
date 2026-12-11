# Wortzack

Тренажёр немецких слов A1–A2 для русскоговорящих, которые готовятся к экзаменам Goethe, telc и ÖSD (A1 для визы, A2, B1 для гражданства).

**Сайт: https://wortzack.github.io/**

Сейчас открыты 275 глаголов: перевод, транскрипция (IPA), озвучка слова и примера (обычная и медленная), форма Perfekt. Существительные, прилагательные, предлоги и вопросительные слова уже лежат в данных, но в приложении пока закрыты (`LOCKED` в `index.html`).

Слова и уровни сверены с официальными списками: [Start Deutsch 1 (A1)](https://www.goethe.de/pro/relaunch/prf/de/A1_SD1_Wortliste_02.pdf), [Goethe A2](https://www.goethe.de/pro/relaunch/prf/de/Goethe-Zertifikat_A2_Wortliste.pdf), [Goethe B1](https://www.goethe.de/pro/relaunch/prf/de/Goethe-Zertifikat_B1_Wortliste.pdf), [telc DTZ](https://www.goethe.de/resources/files/pdf209/dtz_wortliste.pdf).

## Как учится

- Слова идут блоками по 10, по уровням: сначала A1, потом A2.
- Три режима: «Карточки» (вспомнить перевод), «Выбор» (выбрать слово), «Написание» (напечатать).
- Три прохода на блок с паузой между ними, повторение ошибок.
- Слово считается выученным после трёх верных ответов подряд в «Написании» без подсказки.
- Звёздочка ☆ и «Избранное» (отдельная тренировка) для вошедших через Google; прогресс тогда синхронизируется между устройствами.
- Работает без сети и ставится на экран телефона (PWA).

## Из чего состоит

| Что                                            | Где                                                           |
| ---------------------------------------------- | ------------------------------------------------------------- |
| Приложение целиком (HTML, CSS, JS)             | `index.html`                                                  |
| Слова, по записи на слово                      | `data/*.json`                                                 |
| Озвучка слов и примеров                        | `audio/`                                                      |
| Тексты для поиска и ИИ                         | `words.html`, `llms.txt`, `sitemap.xml`, `robots.txt`         |
| Офлайн и установка                             | `sw.js`, `manifest.webmanifest`, `icons/`                     |
| Шрифт Inter (с сайта, без Google Fonts)        | `fonts/`                                                      |
| Политика конфиденциальности                    | `privacy.html`                                                |
| Скрипты                                        | `tools/`                                                      |
| Тесты                                          | `tests/` (`node:test`, заглушка DOM в `tests/helpers/app.js`) |
| Подробности (вход, счётчик онлайн, статистика) | `docs/`                                                       |

Сайт лежит в корне домена `wortzack.github.io` (репозиторий `wortzack/wortzack.github.io`, GitHub Pages из `main`), поэтому `robots.txt`, `favicon.ico` и `llms.txt` там, где их ищут.

## Данные

Номер слова — его место в списке: по нему хранятся статистика и избранное. **Новые слова добавлять только в конец, порядок не менять.**

Глагол (`data/verbs.json`):

```json
{
  "de": "gehen",
  "level": "A1",
  "ru": "идти",
  "en": "to go",
  "ipa": "ˈɡeːən",
  "pic": "🚶",
  "example": { "de": "Ich gehe nach Hause.", "ru": "Я иду домой." },
  "present": ["gehe", "gehst", "geht", "gehen", "geht", "gehen"],
  "perfekt": {
    "aux": "ist",
    "participle": "gegangen",
    "reason": "motion",
    "example": { "de": "…", "ru": "…" }
  },
  "synonyms": ["laufen"]
}
```

- `ipa` из немецкого Викисловаря (CC BY-SA 4.0); у возвратных глаголов начинается с «zɪç».
- `perfekt.reason` для `ist`: `motion`, `change`, `exception`, `event`; необязательные `alsoAux` и `note`.
- `synonyms` связаны в обе стороны: ответ-синоним не считается ошибкой.
- Существительное (`nouns.json`): `de`, `art`, `pl`, `plAlso`. Прилагательное (`adjs.json`): `comp`, `sup`, `compAlso`. Предлог (`preps.json`): `case` (`A`, `D`, `W`, `G`), `also`. Вопросительное слово (`questions.json`): `note`, `also`. У всех ещё `ru`, `en`, `pic`, `example`.

`tests/data.test.js` проверяет структуру каждой записи.

## После изменения слов

```sh
node tools/build-words.js    # перестроить words.html (тест проверяет, что страница не отстала)
python3 tools/make-audio.py <модель .onnx> --only-new   # озвучить новые слова
```

Озвучка: голос Thorsten (Piper, CC0). Как поставить Piper и скачать модель — в начале `tools/make-audio.py`. Для каждого глагола нужны четыре файла: `audio/<слово>.mp3`, `audio/slow/…`, `audio/ex/…`, `audio/ex/slow/…`; тест проверяет, что они есть. Имя файла строится из слова (`ä ö ü ß` → `ae oe ue ss`, остальное → `_`).

## Разработка

Нужен Node.js 22+.

```sh
npm ci                # Prettier
npm test              # тесты
npm run format        # отформатировать
npm run format:check  # как в CI
```

Запуск: `python3 -m http.server` в папке проекта и `http://localhost:8000` (из `file://` браузер не загрузит `data/*.json`). Офлайн-режим работает только по https или на localhost.

Новый файл, нужный без сети, добавьте в `FILES` в `sw.js`. Тесты по умолчанию открывают закрытые разделы; `navigation.test.js` проверяет приложение с флагами как в продакшене.

## Подробнее

- [docs/cloud.md](docs/cloud.md): вход через Google, синхронизация, счётчик «онлайн», правила Firestore.
- [docs/analytics.md](docs/analytics.md): Google Analytics с согласием, какие экраны уходят в статистику.
