# ABB-0a.0 — Концептуальный чертёж минимального производственного контракта `MIN` (`ABB_0A0_MIN_CONTRACT_BLUEPRINT.md`)

> **Статус:** `ABB-0a.0 — ANALYSIS / FOR OWNER REVIEW`  
> **Назначение:** описать минимальный непротиворечивый контракт **`MIN`**, который позволит станкам **BRN** и **ABB** обменяться первым реальным производственным пакетом `.bpkg` — **без преждевременного закрытия открытых вопросов (`G0-01b`, `G0-02b`, `G0-06`)**, без правок JSON-схем на этом шаге и без вовлечения слоёв `FULL` и `EXT`.

---

## 1. Область действия и строгие границы `MIN`

### Что гарантирует контракт `MIN` (8 базовых возможностей)
1. **Безопасная приёмка контейнера:** UTF-8 ZIP (потоковое чтение без жёсткого потолка 512 файлов / 128 МБ на стороне ABB), проверка отсутствия `..` / `\` / дублей / шифрования, проверка целостности `package-integrity.json` (`SHA-256` без self-hash) и обязательный неизменяемый **`source.pdf`** (`STORE`, тройная сверка `SHA-256`).
2. **Полный текст без усечения:** весь распознанный и структурированный текст книги в `content/book-source.json` с политикой `"never_truncate"` (`effective_text` + исходный `raw_text` при отличии или восстановлении, 64-hex `SHA-256` точных байтов UTF-8).
3. **Оглавление и порядок чтения:** дерево оглавления (`toc.json`), линейный `reading_order` (`0..N-1`), иерархия разделов (`parent_node_id`, `heading_level`), стабильные детерминированные `node_id` без `p{page}_b{idx}`.
4. **Переход к оригиналу PDF и координатам:** `navigation/page-map.json` для всех страниц `0..page_count-1` (`rotation_deg`, `width_pt`, `height_pt`, честный `media_box: pdfBox | null` при непустом `crop_box`) + привязка каждого блока (`page_anchor`, `region_anchor` в `display_normalized_top_left`, `text_anchor`).
5. **Аудит и визуализация малых восстановлений (`ABB-D06` / `G0-01`):** сохранение `StatusEnvelope` (`reliability_status: RECONSTRUCTED` отдельно от `RECOGNIZED` / `CHECKED` / `UNCERTAIN` / `LOST`), исходного/восстановленного текста и координат PDF для всплывающего окна проверки в приложении.
6. **Честность по пропускам и повреждениям (`ABB-D07` / `ABB-D08`):** поддержка неполных книг без автоотказа; явные маркеры физических лакун (`LOST` / `missing_page_gaps`, `continuity_break`), ошибок OCR (`OCR_REQUIRED` отдельно от `LOST`) и нераспознанных таблиц/формул/рисунков (заглушки `structure_ref` + `asset_refs[]`), плюс 7 независимых групп метрик в `reports/readiness-report.json` (без единого `%`, `A6`).
7. **Автономный одно-книжный поиск `v1`:** поиск по 5 базовым источникам (паспорт книги, оглавление, названия глав/подразделов, заголовки тем, основной текст `book-source.json`) с сохранением связи с `node_id`, страницей PDF, `bbox` и статусом реконструкции (`search.db` не блокирует поиск при утверждении `G0-06` Вариант В).
8. **Библиографический паспорт и происхождение:** `passport/metadata.json` (`preserve_null_never_fabricate`, 3 уровня классификации `ABB-D04` с ББК/УДК и пустым `[]` без заглушек при отсутствии данных) + `provenance/sources.json` (первичный `source.pdf` и учёт доп. источников без обязательного вложения копий PDF).

### Что осознанно ИСКЛЮЧЕНО из `MIN` (`DEFERRED` к `FULL` / `EXT`)
- Структурированные таблицы и формулы: `structures/tables.json`, `structures/formulas.json`.
- Полный каталог графики и извлечённых кропов: `assets/catalog.json`, `assets/cover.*` (отсутствие обложки и её каталога не снижает полноту и не блокирует `MIN`).
- Трассировка объектов и перевыпуски `rev > 1`: `provenance/source-mapping.json`, `navigation/id-aliases.json`.
- Уровень `EXT` и прочие расширения: `relations-ext` (корневой `relations.json` строго пустой массив `[]` по `D-06`), `content/concepts.json`, `content/book.md`, `navigation/indexes.json`, `provenance/corrections-summary.jsonl`, `reports/quality-report.json`, слой переводов, `Search M2/M3` (формулы/таблицы/эмбеддинги), внешний ИИ.

---

## 2. Состав файлов пакета `MIN` (обязательные vs условные/опциональные)

| Путь в `.bpkg` | Обязательность в `MIN` | Режим сжатия | Назначение и ключевой инвариант |
| :--- | :---: | :---: | :--- |
| **`source.pdf`** | **Обязателен** | **`STORE` (0)** | Неизменяемый оригинал (`A1`, `G0-01`). `SHA-256` единый в `manifest`, `package-integrity`, `sources.json`. |
| **`package-meta.json`** | **Обязателен** | `DEFLATE` | `format_version`, `package_kind: "production"`, идентификатор уровня, допуск, `capabilities[]`, `paths{}`. *(Параметры `G0-01b`, `G0-02b` зависят от выбора владельца.)* |
| **`manifest.json`, `classification.json`, `toc.json`, `nodes.json`, `relations.json` (`[]`), `package-integrity.json`** | **Обязательны** | `DEFLATE` | Замороженное ядро совместимости M0.2 (`BRN-DEC-10`, `D-06`). `package-integrity.json` покрывает **все** файлы архива, кроме себя. |
| **`content/book-source.json`** | **Обязателен** | `DEFLATE` | Полный текст (`never_truncate`), стабильные `node_id`, якоря, `StatusEnvelope` (`A2/A3/D-05`), заглушки `structure_ref` (`parse_state: "absent"` в `MIN`). |
| **`navigation/page-map.json`** | **Обязателен** | `DEFLATE` | Все страницы `0..page_count-1`, `rotation_deg`, `width_pt`/`height_pt`, честный `media_box \| null` при наличии `crop_box`, `node_ids[]`. |
| **`passport/metadata.json`** | **Обязателен** | `DEFLATE` | `missing_fields_policy: "preserve_null_never_fabricate"`, библиография, 3 раздельных массива классификации (`minItems` не ниже `0`), `reconstruction_passport`. |
| **`provenance/sources.json`** | **Обязателен** | `DEFLATE` | `primary_source_id` + запись `role: "primary_pdf"`, `file_path: "source.pdf"`, `embedded: true`, `sha256`. |
| **`reports/readiness-report.json`** | **Обязателен** | `DEFLATE` | 7 независимых групп метрик `{ status, counts, notes }` без общего `%` (`A6`), `consumer_warnings[]`, `missing_capabilities[]`. |
| **`search.db`** | **Зависит от `G0-06`** *(реком. `OPT`)* | **`STORE` (0)** | SQLite FTS5 `v1.1.0` (`metadata`, `documents`, `search_fts`). По рекомендации `G0-06` (Вариант В) опциональна; без неё ABB строит FTS5 из `book-source.json`. |
| **`assets/*` (только растры/кропы)** | **Опционально** | **`STORE` (0)** | При наличии в `MIN` (напр., кропы нераспознанных формул/таблиц или `page_*_img_*.png`) должны быть в `package-integrity.json`; `assets/catalog.json` в `MIN` **не требуется**. |
| **`reports/pqa-report.json`** | **Опционально** *(зависит от `G0-12`)* | `DEFLATE` | Дополнительный отчёт PQA с профильными вердиктами вне 7 групп `A6` (если разрешён `G0-12`). |

---

## 3. Учёт открытых развилок `Gate 0` (без преждевременного замораживания)

Чертёж `MIN` совместим со **всеми** возможными ответами владельца на открытые вопросы `Gate 0`, не фиксируя их за владельца:

1. **Матрица комплектности `package-meta.json` (`G0-01b` — `OPEN`):**
   - *Если владелец выберет Вариант (А):* в `MIN` обязательна пара `package_variant: "production_lite"` + `completeness_tier: "minimal"` (без `brn_variant_compat`).
   - *Если владелец выберет Вариант (Б):* в `MIN` обязателен только `completeness_tier: "minimal"` (а `brn_variant_compat` опционален или опускается).
   - *Примечание:* текущая запись `ABB_MIN_PRODUCTION_CONTRACT_PROPOSAL.md` (`production_lite + minimal`) описывает лишь Вариант (А) и не считается утверждённой до ответа владельца по `G0-01b`.
2. **Признак допуска и OCR-состояния (`G0-02b` — `OPEN`):**
   - *Если владелец выберет Вариант (А):* `production_readiness` принимает `"production" | "working"`, а потребность в OCR/неполнота записывается в `readiness-report.json → reconstruction_state`.
   - *Если владелец выберет Вариант (Б):* enum `production_readiness` расширяется значениями `"ocr_required"` и `"incomplete"`.
   - *В обоих случаях* принцип `ABB-D07` / `ABB-D08` сохраняется: неполнота и OCR-кандидаты не блокируют сборку при явном согласии заказчика.
3. **Поисковый индекс `search.db` (`G0-06` / `OD-03` — `OPEN`):**
   - *При Варианте (В) (рекомендация):* `search.db` (`capability: "search_fts5"`) строго опциональна, ABB реализует `packaged-first, rebuild-if-possible` по `content/book-source.json`.
   - *При Варианте (Б):* `search.db` становится обязательной в `MIN`, а BRN включает её во все экспорты.
   - *При Варианте (А):* пакеты без `search.db` допускаются к чтению с честным ограничением поиска.
4. **Нераспознанные спецобъекты в `MIN` (`G0-05` — `OPEN`) и якоря цитат (`G0-04` — `OPEN`):**
   - Фиксация `structure_ref` + `caption` vs `*_summary` и обязательности `target_text_layer` + `raw_text_hash` напрямую определяет финальную формулу `blocks[]` в `Draft rev. 3`.

---

## 4. Минимальная последовательность действий, чтобы «приземлить» 1 реальный `.bpkg` из BRN

1. **Шаг 1 (`Gate 0` — решение владельца):** закрыть 9 технических вопросов `ABB_0A0_OWNER_DECISION_BRIEF.md` (`G0-01b`, `G0-02b`, `G0-04`, `G0-05`, `G0-06`, `G0-08`, `G0-09`, `G0-10`, `G0-11`) и разрешить старт `ABB-0a` (`G0-17`).
2. **Шаг 2 (`ABB-0a` — минимальная правка контракта `MIN`):** обновить только 7 JSON-схем (`common.defs` + 6 схем `MIN`) до `Draft rev. 3` и поправить 4 текстовых места в документации ABB (`17_` §4.2, `18_` §5.1, `19_`, при согласовании `G0-14` — `05_` стр. 51). Слои `FULL` и `EXT` не трогаются (`relations-ext` маркируется `DEFERRED`).
3. **Шаг 3 (`BRN Stage 1 sync` — точечное выравнивание экспортёра):** синхронизировать `productionTypes.ts`, `productionExporter.ts` и `productionValidator.ts` в BRN с `Draft rev. 3` и заменить генерацию `p{page}_b{idx}` на детерминированный `node_id` (`G0-08`).
4. **Шаг 4 (`ABB-0b` — приёмка 1 реального пакета):** реализовать автономный `verify-bpkg` в ABB (включая потоковый ZIP, `Ajv2020`, проверку инвариантов `A1/A2/A3/A6/D-04/D-05/G0-01/G0-02`, отчёт `A/B/C/D` Человек+Агент) и добиться **`0` ошибок** на реальном `.bpkg` из `intro_mechanics_test_book.pdf` (с `search.db` и без неё) плюс граничной фикстуре (`G0-16`).
