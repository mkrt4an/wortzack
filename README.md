# Wortzack

Тренажёр немецких слов для уровней A1–A2: 275 глаголов, 150 существительных, 100 прилагательных, 30 предлогов, 20 вопросительных слов. Приложение — один HTML-файл без зависимостей, слова — в JSON-файлах в `data/`; рядом лежат файлы PWA, чтобы его можно было установить и открывать без сети.

Слова и уровни сверены с официальными списками экзаменов: [A1 Goethe/telc «Start Deutsch 1»](https://www.goethe.de/pro/relaunch/prf/de/A1_SD1_Wortliste_02.pdf), [Goethe-Zertifikat A2](https://www.goethe.de/pro/relaunch/prf/de/Goethe-Zertifikat_A2_Wortliste.pdf), [Goethe-Zertifikat B1](https://www.goethe.de/pro/relaunch/prf/de/Goethe-Zertifikat_B1_Wortliste.pdf), [telc «Deutsch-Test für Zuwanderer»](https://www.goethe.de/resources/files/pdf209/dtz_wortliste.pdf). В приложении они в «Настройки» → «Источники слов» (`SOURCES` в `index.html`).

## Как учится

- Иерархия: часть речи → тема → блоки по 10 слов.
- Режимы: «Карточки» (вспомнить перевод), «Выбор» (выбрать слово из вариантов), «Написание» (напечатать слово самому).
- 3 прохода на блок, пауза между повторами, статистика ошибок.
- Глаголы: инфинитив (открыт), лица и Perfekt (в разработке, закрыты флагом `LOCKED`).
- Существительные: с артиклем и множественное число. Предлоги: одна тема, падеж показывается с ответом.

## Структура

- `index.html` — весь тренажёр. При запуске загружает слова из `data/` и до этого ничего не показывает.
- `data/verbs.json`, `data/nouns.json`, `data/adjs.json`, `data/preps.json`, `data/questions.json` — слова, одна запись на слово (см. ниже). Это единственный источник данных.
- `privacy.html` — конфиденциальность: что собирается и как отозвать согласие.
- `fonts/` — шрифт Inter (латиница, расширенная латиница, кириллица; лицензия SIL OFL в `fonts/OFL.txt`): с самого сайта, без запросов к Google Fonts.
- `manifest.webmanifest`, `sw.js`, `icons/` — PWA: манифест, service worker (без сети отдаёт сохранённую копию; при сети берёт свежую версию) и иконки. PNG отрисованы из `icons/icon.svg`; новый файл, который нужен без сети, добавить в `FILES` в `sw.js`.
- `tests/` — тесты на `node:test` с заглушкой DOM (`tests/helpers/app.js`).

## Данные

Запись глагола (`data/verbs.json`):

```json
{
  "de": "gehen",
  "ru": "идти",
  "en": "to go",
  "pic": "🚶",
  "example": { "de": "Ich gehe nach Hause.", "ru": "Я иду домой." },
  "present": ["gehe", "gehst", "geht", "gehen", "geht", "gehen"],
  "perfekt": {
    "aux": "ist",
    "participle": "gegangen",
    "reason": "motion",
    "example": { "de": "Sie ist schon nach Hause gegangen.", "ru": "Она уже ушла домой." }
  },
  "synonyms": ["laufen"]
}
```

- `present` — формы ich, du, er/sie/es, wir, ihr, sie.
- `perfekt.reason` — только для `ist`: `motion`, `change`, `exception`, `event`.
- `perfekt.alsoAux` — второй допустимый вспомогательный глагол (stehen: на юге `ist`), `perfekt.note` — уточнение к объяснению.
- `synonyms` — близкие по смыслу глаголы: такой ответ не засчитывается ошибкой, а просит попробовать ещё раз. Связь должна быть в обе стороны.
  Запись существительного (`data/nouns.json`): `de` — слово без артикля, `art` — `der`/`die`/`das`, `pl` — множественное число без `die`, `plAlso` — другие допустимые формы мн. ч. (необязательно), плюс `ru`, `en`, `pic`, `example`.

Запись предлога (`data/preps.json`): `de`, `ru`, `en`, `pic`, `example`, `case` — `A` (Akkusativ), `D` (Dativ), `W` (Wechsel: Dativ или Akkusativ), `G` (Genitiv); `also` — другие допустимые ответы (необязательно).

Запись прилагательного (`data/adjs.json`): `de`, `ru`, `en`, `pic`, `example`; `comp` и `sup` — сравнительная и превосходная степень (`größer`, `größten` → «am größten»), у цветов и слов без сравнения их нет; `compAlso` — другие допустимые формы сравнения.

Запись вопросительного слова (`data/questions.json`): `de`, `ru`, `en`, `pic`, `example`; `note` — подсказка к употреблению, показывается с ответом; `also` — другие допустимые ответы (wieso для warum).

- Номер слова — его позиция в списке, по нему хранятся статистика и избранное: новые слова добавлять только в конец списка, порядок не менять.

`tests/data.test.js` проверяет структуру каждой записи.

## Запуск

Открыть через веб-сервер, например `python3 -m http.server` в папке проекта и http://localhost:8000: из файла (`file://`) браузер не даёт загрузить `data/*.json`. Установка как приложения и работа без сети — только с сайта по https (например, GitHub Pages) или с localhost: из файла и внутри Claude service worker не регистрируется. Статистика хранится в localStorage (в Claude-артефакте — в его базе). На сайте можно войти через Google («Настройки» → «Аккаунт»): тогда прогресс синхронизируется через Firebase (Firestore, проект `wortzack`, коллекция `data/users/{uid}`; правила пускают только владельца). Firebase SDK грузится с gstatic.com только после входа или при открытии настроек; копия в браузере остаётся, у каждой записи есть время изменения `u`, при расхождении побеждает более поздняя. Перенос между браузером и установленным приложением (на iPhone у них разное хранилище) и между устройствами — в «Настройки» → «Данные»: «Скопировать» / «Вставить» через буфер обмена или «Сохранить файл» / «Открыть файл».

### Сколько человек онлайн

Все, в том числе без входа, видят в шапке слева от кнопки статистики зелёный кружок с числом людей онлайн, и все в нём учитываются. Пока страница открыта и на экране, каждое устройство раз в минуту обновляет отметку `presence/{id}` = `{ t: время сервера }`: вошедший через Google — под своим uid (через SDK), гость — под случайным id устройства `g_` + 20 букв и цифр (хранится в localStorage; запрос к REST API Firestore, SDK для этого не грузится). Онлайн — отметки моложе 2,5 минуты; число берётся одним запросом подсчёта (`runAggregationQuery`) через REST API. Поправка на неверные часы устройства — по времени сервера из прошлого ответа. Когда страницу скрывают или закрывают и когда пользователь выходит, отметка удаляется. Имён и почты в отметке нет.

Правило для этой коллекции в консоли Firebase (Firestore → Rules), рядом с правилом для `data/users`:

```
match /presence/{id} {
  allow read: if true;
  // only the server time; a signed-in user under their uid, a guest under "g_" + 20 letters or digits
  allow create, update: if request.resource.data.keys().hasOnly(['t'])
    && request.resource.data.t == request.time
    && ((request.auth != null && request.auth.uid == id) || id.matches('g_[A-Za-z0-9]{20}'));
  allow delete: if (request.auth != null && request.auth.uid == id) || id.matches('g_[A-Za-z0-9]{20}');
}
```

Отметку гостя может поставить кто угодно, так что число можно накрутить; ничего, кроме счётчика, это не задевает.

### Статистика посещений

Google Analytics 4, только с согласия (GDPR). Работает только на сайте (https), не внутри Claude, не на localhost и не из файла, и только когда задан `GA_ID` в `index.html`. При первом заходе снизу появляется вопрос «Статистика посещений» с равными кнопками «Не надо» / «Разрешить» (в упражнении он не показывается, чтобы не закрывать ответы); ответ хранится в localStorage `wortzack.stats`. Пока не нажато «Разрешить», от Google ничего не грузится и cookie не ставятся. Изменить ответ — «Настройки» → «Данные» → «Статистика посещений»; при отказе cookie `_ga*` удаляются. Реклама и Google Signals выключены. Страница одна и перерисовывается, поэтому каждый экран уходит как отдельный `page_view`: `/`, `/pos/verb`, `/topic/inf`, `/round/inf/choice` (с `/fav` или `/err`), `/done/inf/choice` — итог прогона, `/stats`, `/settings`. Что собирается и как отозвать — `privacy.html`.

В самом Google Analytics: «Admin» → «Data collection and modification» → «Data retention» — 2 месяца; Google Signals не включать.

## Разработка

Нужен Node.js 22+.

```sh
npm ci               # Prettier
npm test             # тесты
npm run format       # отформатировать код
npm run format:check # проверка, как в CI
```

Тесты загружают скрипт из `index.html` (слова читают из `data/`) и по умолчанию открывают разделы, закрытые флагом `LOCKED`; `navigation.test.js` проверяет приложение с флагами как в продакшене.
