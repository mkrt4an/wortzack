# Статистика посещений

Google Analytics 4, только с согласия (GDPR). Работает только на сайте (https): не внутри Claude, не на localhost, не из файла, и только когда в `js/analytics.js` задан `GA_ID`.

- При первом заходе снизу появляется вопрос с равными кнопками «Не надо» / «Разрешить» (в упражнении он не показывается). Ответ хранится в `localStorage` под ключом `wortzack.stats`. Пока не нажато «Разрешить», от Google ничего не грузится и cookie не ставятся.
- Изменить ответ: «Настройки» → «Данные» → «Статистика посещений». При отказе cookie `_ga*` удаляются.
- Реклама и Google Signals выключены.
- Страница одна и перерисовывается, поэтому каждый экран уходит как отдельный `page_view`: `/`, `/pos/verb`, `/topic/inf`, `/round/inf/choice` (с `/fav` или `/err`), `/done/inf/choice` (итог прогона), `/stats`, `/settings`.

Что собирается и как отозвать согласие, написано в `privacy.html`.

В самом Google Analytics: Admin → Data collection and modification → Data retention — 2 месяца; Google Signals не включать.
