# ABB ↔ BRN Integration Gap Report — Честный аудит совместимости и расхождений

> **Статус документа:** `PROPOSED — FOR OWNER REVIEW`  
> **База сравнения:**  
> - **ABB:** `Android-Book-Builder-ABB` @ `4c4f97e7` (`17_...` `DRAFT rev. 2` + 13 схем `schemas/production-bpkg-v1.0.0-draft/`).  
> - **BRN (текущий):** `Book-Reconstruction-Navigator-BRN-` @ `5bf3d79f` (код `Stage 1` + `PQA 0.2.1-draft` + `ABB_SANDBOX/`).  
> - **Целевой ориентир:** согласованные предложения `ABB_SANDBOX/BRN_ABB_CONTRACT_RECONCILIATION.md` & `BRN_ABB_JOINT_INTEGRATION_PLAN.md` (**`Draft rev. 3`**).

---

## 1. Главный вывод (без сглаживания)

1. **Прорыв BRN после `e985fce`:** В BRN (`5bf3d79`) реализован экспортёр **Stage 1 (`production_lite + minimal`)**, который устранил критическую обрезку текста `slice(0, 320)` (`GAP-01`), обеспечил обязательный `source.pdf` (`STORE`) с тройной сверкой `SHA-256` (`A1`), выгрузил карту всех страниц (`24/24` стр. с `rotation_deg` и `[0..1]` `bbox`) и опциональный `search.db` (`FTS5 v1.1.0`). По **содержимому** оба варианта тестового пакета проходят контейнерные инварианты в `ABB_SANDBOX`.
2. **Жёсткая структурная несовместимость с текущим контрактом ABB (`Draft rev. 2`):** На текущий момент **ни один** реальный `.bpkg`, выпускаемый кодом Stage 1 BRN, **не проходит** JSON Schema валидацию ABB `Draft rev. 2`. По зафиксированному в `ABB_SANDBOX/SANDBOX_COMPATIBILITY_REPORT.md` прогону `Ajv2020`, пакеты дают **19 240** *(с `search.db`)* и **19 238** *(без `search.db`)* ошибок схемы по 6 файлам уровня `MIN`.
3. **Встречные дефекты в самом `ABB Draft rev. 2`:** Расхождение вызвано **не только** ранней версией кода BRN, но и **дефектами самих схем и документов ABB `rev. 2`**, которые провоцируют фабрикацию данных (`media_box != null`, `publication_types.minItems: 1`), ломают `MINOR`-эволюцию (`^x_*` отсутствует на вложенных объектах), конфликтуют с `D-06` (`relations-ext.schema.json`) и содержат текстовые расхождения внутри ABB (`17_` §4.2, `05_` стр. 51, `18_` §5.1).

---

## 2. Матрица сопоставления: `BRN e985fce` → `BRN Stage 1` ↔ `ABB Draft rev. 2` → `Draft rev. 3`

| Файл / область `.bpkg` | `BRN Stage 1` (`5bf3d79`, факт кода) | `ABB Draft rev. 2` (`4c4f97e7`, факт схем/доков) | Зафиксировано ошибок `Ajv2020` (`с / без search.db`) | Целевое согласование (`Draft rev. 3`, `PROPOSED`) |
| :--- | :--- | :--- | :---: | :--- |
| **Контейнер + M0.2 ядро** (`manifest`, `toc`, `nodes`, `relations`, `package-integrity`, `source.pdf`) | Полностью валидно по M0.2; `source.pdf` (`STORE`, тройной `SHA-256`); `relations.json = []` (`D-06`). | M0.2 не дублируется, но в каталоге схем лежит `relations-ext.schema.json` с обёрткой `{ schema_version, relations }`. | `0` ошибок (M0.2) | Сохранить M0.2 (`D-06`); `relations-ext` вынести в `DEFERRED` / `content/relations-ext.json` (`SD-04`). |
| **`package-meta.json`** | `package_variant` (`production_lite`), `production_readiness: "ocr_required"`, `capabilities` без `"toc"`, со строкой `"search_db"`, поля `source_pdf_sha256`, `relations_format`, `quote_hash_policy`, `producer.extraction_version`. | Ждёт `brn_variant_compat`, `production_readiness: "production" \| "working"`, обязательный `"toc"`, `"search_fts5"` (без `"search_db"`/`"passport"`), `additionalProperties: false` отклоняет поля BRN. | **`21` / `19`** | **`Q1 / G0-01b`:** `package_variant` + `completeness_tier` (`OPEN`). **`Q2 / G0-02b`:** `production_readiness` (`OPEN`, при утверждённом принципе `G0-02` не блокировать выпуск из-за дефектов/OCR). `"toc"` + `"search_fts5"` + `paths{}`; служебные поля BRN в `x_brn_*` или опц. поля. |
| **`content/book-source.json`** | `format_version`; `raw_text` + `normalized_text`; `role_tag: null` (`237` блоков); вложены `table_summary`/`formula_summary`/`figure_summary`, `page_index`, `printed_page_label`; `anchors[].kind: "page"\|"region"\|"text"`; `status` без `reliability_status`, lowercase `processing_state`, другой формат `auto_check`/`human_verification`; **ID `p{page}_b{idx}`** (`283` блока). | `schema_version`; `effective_text` + опц. `raw_text`; `role_tag` non-null; только `structure_ref` / `asset_refs[]` (`parse_state: "absent"` в `MIN`); `*_anchor` (в `textAnchor` урезаны `quote_hash_algorithm`, `source_block_id`, `segment_index`); 4-частный `StatusEnvelope` (без `basis_source_id`); запрет `p{page}_b{idx}`. | **`19 060` / `19 060`** | Детерминированные ID (`blk_`/`sec_`/...) уже в Stage 1; `effective_text` + `raw_text` + `raw_text_hash`; **`Q3/Q3a`:** `text_anchor` с **обязательным `target_text_layer`** без тихого fallback; 4-частный `StatusEnvelope` + `basis_source_id` (`A7`); **`Q4`:** `structure_ref` + `caption` для `figure`. |
| **`navigation/page-map.json`** | `format_version`; `media_box: null` (`pdfjs-dist` даёт только `crop_box`); `coverage_class: "digital_text" \| "scanned_page" \| "corrupted_text_layer" \| "mixed_page" \| "unknown"`; лишние `recommended_action`, `has_text_layer`, `has_encoding_warning`. | `schema_version`; `media_box` строго `[4 числа]` (**`null` запрещён**); `coverage_class: "text_layer" \| "ocr_layer" \| "hybrid" \| "image_only" \| "blank" \| "unprocessed"`; `additionalProperties: false`. | **`122` / `122`** | ABB: разрешить `media_box: pdfBox \| null` при non-null `crop_box` (запрет копировать `crop_box → media_box`). BRN: перейти на enum ABB, убрать лишние поля или вынести в `x_brn_*`. |
| **`passport/metadata.json`** | `format_version`; `bibliography` (`language`); `classification: { publication_types: string[], ... }`; плоские `source_pdf_sha256` и `reconstruction_disclaimer`. | `schema_version`; `missing_fields_policy`; `bibliographic` (`original_language`); корневые `publication_types` (**`minItems: 1`**!), `subject_domains`, `bibliographic_classifications` (с `verification_status`), `reconstruction_passport`. | **`12` / `12`** | BRN принимает структуру ABB. ABB **снимает `minItems: 1`** у `publication_types` (разрешить `[]` без заглушки `"unknown"`). |
| **`provenance/sources.json`** | `format_version`; нет `primary_source_id`; `role: "primary_original"`; `archive_path`, `included_in_archive`, `file_name`. | `schema_version`; `primary_source_id`; `role: "primary_pdf"`; `file_path`, `embedded`, `description`. | **`14` / `14`** | BRN полностью переходит на схему ABB `sources.schema.json`. |
| **`reports/readiness-report.json`** | `format_version`; `production_readiness: "ocr_required"`; `metrics.{...}`, `warnings: string[]`, `errors: string[]`; отличные имена групп (`text_coverage` и др.). | `schema_version`; `production_readiness: "production" \| "working"`; `metrics_groups` (7 групп `{ status, counts, notes }`); `consumer_warnings[]`; `missing_capabilities[]`. | **`11` / `11`** | BRN принимает `metrics_groups` и `consumer_warnings[]` (счётчики в `counts`, без единого %, `A6`) + **`Q2 / G0-02b`** `reconstruction_state` (`OPEN`, при утверждённом владельцем принципе сохранения книги `G0-02`). **`PQA-OD-01`:** судьба отдельного `reports/pqa-report.json`. |
| **`search.db`** | Опционально (`includeSearchDb: true\|false`), SQLite FTS5 `v1.1.0` (`metadata`, `documents`, `search_fts`, `yo_folded`), метод `STORE`. | `OPT` (`OD-03`), имя в `capabilities` — `"search_fts5"`, SQL-схема таблиц не описана в `17_`/`19_`. | n/a (`PASS` в `verify`) | **`Q5` / `OD-03`:** опциональна; ABB не зависит от неё и индексирует `book-source.json` сам; при наличии — формат FTS5 `v1.1.0`. |

---

## 3. Дефекты и противоречия внутри самой документации и схем ABB (`Draft rev. 2`)

1. **Жёсткий `media_box` провоцирует выдумывание данных (`page-map.schema.json`):**  
   `pdfjs-dist` в BRN сейчас извлекает только `crop_box`, честно отдавая `media_box: null`. Требование `media_box != null` толкает производителя к запрещённому копированию `crop_box → media_box`. *Исправление:* `oneOf [pdfBox, null]` при условии, что `media_box` и `crop_box` не могут быть `null` одновременно.
2. **`publication_types.minItems: 1` нарушает правило `preserve_null_never_fabricate` (`passport-metadata.schema.json`):**  
   При отсутствии достоверного типа издания схема вынуждает писать фиктивный объект `{ value: "unknown", ... }`, тогда как `subject_domains` и `bibliographic_classifications` допускают `[]`. *Исправление:* разрешить `publication_types: []`.
3. **Баг в политике расширений `^x_*` (`18_` §7 vs 13 схем `rev. 2`):**  
   В `schemas/production-bpkg-v1.0.0-draft/README.md` и `17_` §9.4 заявлена поддержка `^x_[a-z0-9_]+$`, но в реальных схемах `patternProperties` проставлен только на корневых объектах, а все вложенные (`producer`, `paths`, `blocks[]`, `anchors[]`, `StatusEnvelope`, `bibliographic`, `metricGroup`) закрыты глухим `additionalProperties: false`. В сочетании с отсутствием 3-режимного SemVer это ломает `MINOR`-эволюцию (`SD-03` / `Q6`).
4. **Противоречие по `quote_hash` в `17_` §4.2 vs `D-04`:**  
   В `17_PRODUCTION_BOOKPACKAGE_SPECIFICATION_V1.md` (стр. 314) написано про `SHA-256` *«от нормализованного фрагмента»*, тогда как принятое в BRN решение `D-04` и согласование `Q3/Q3a` требуют **точный UTF-8 срез** объявленного `target_text_layer` (`raw_text` или `effective_text`) без нормализации и без тихой подмены слоя. Также в `common.defs.schema.json` из `textAnchor` выпали `quote_hash_algorithm`, `source_block_id`, `segment_index`, `printed_page_label`, а из `humanVerification` — `basis_source_id` (`A7`).
5. **Конфликт цвета для `RECONSTRUCTED` в `05_ANDROID_APP_SPEC.md` (стр. 51) vs `A2/A3` / `PQA-OD-03`:**  
   В таблице статусов `05_ANDROID_APP_SPEC.md` указан «Синий / жёлтый» для `RECONSTRUCTED`, но в BRN `PQA_ARCHITECTURE_RECONCILIATION.md` (`R2`) запрещено вводить новые цвета (синий/фиолетовый) поверх 4 цветов `A2/A3` без явного решения владельца (`PQA-OD-03`).
6. **Несогласованность правил `merge` `node_id` в `18_` §5.1 проход 4 vs `PQA` §10:**  
   В `18_` §5.1 допускалось сохранять «доминирующий `old_id` при политике BRN», тогда как согласованное правило 5 (`PQA` §10, `BRN_BPKG_CONSUMER_SPEC.md` §3.7) требует **строго новый `new_id`** при `merge` (`N → 1`) и запрещает тихое переиспользование `old_id`.
7. **Устаревшие ссылки и статус матрицы `09_` / `16_` / `README.md`:**  
   Документы ABB `README.md`, `01_`, `09_`, `16_`, `research/BRN_AUDIT_e985fce.md` описывают BRN на коммите `e985fce` и **не отражают**, что в BRN `5bf3d79` уже реализован экспортёр Stage 1 (хоть и в несовместимом с `rev. 2` черновике), а также игнорируют `PQA 0.2.1-draft` (`missing_page_gaps`, `continuity_break`, `AI Quarantine`).
8. **Внутреннее противоречие ABB `OD-03` (`PROP-05` vs `17_`/`19_`):**  
   `DECISIONS_LOG.md` (`PROP-05`) предлагает включать `search.db` в `minimal`, а `17_` §8 и `19_` §8 рекомендуют делать `search.db` опциональной и строить FTS5 в ABB.

---

## 4. Актуальный статус пробелов `GAP-01 .. GAP-21` и новых рисков PQA

### 4.1. Реестр `GAP-01..GAP-21` (после BRN `Stage 1`)

| Группа GAP | Фактический статус на BRN `5bf3d79` + ABB `4c4f97e7` | Влияние на старт ABB |
| :--- | :--- | :--- |
| **`GAP-01`** *(полный текст)* | **Функционально реализован в Stage 1** (`blocksOver320Chars: 6`, `never_truncate`), **но заблокирован по схеме** (`book-source.json`: `19 060` ошибок в `rev. 2`). | Блокирует `ABB-0` выход до `Draft rev. 3` + правки Stage 1. |
| **`GAP-05`** *(карта страниц, `rotation_deg`)* | **Функционально реализован в Stage 1** (`24/24` стр., `[0..1]` `bbox`), **несовместим по схеме** (`122` ошибки: `media_box: null`, `coverage_class` enum, лишние поля). | Блокирует `ABB-0` выход до `Draft rev. 3` + правки Stage 1. |
| **`GAP-04`, `GAP-06`** *(`package-meta`, паспорт, 7 метрик, статусы A2–A3)* | **Частично в Stage 1:** файлы `MIN`-слоя генерируются, `humanConfirmedCount === 0`, но имена полей, `StatusEnvelope` и `metrics_groups` расходятся с `rev. 2`. Поля `FULL` (`source-mapping.json`, `catalog.json`) — не реализованы (`Этап 2` BRN). | `MIN`-слой блокирует `ABB-0`; `FULL`-слой отложен до `ABB-3`. |
| **`GAP-09`** *(устойчивые `node_id` + `id-aliases.json`)* | **НЕ закрыт в Stage 1:** BRN по-прежнему генерирует хрупкие `p{page}_b{idx}` и `p{page}_img{idx}` (`283` блока). `id-aliases.json` отложен до Stage 2. | **Блокер `ABB-0` (для `node_id`):** детерминированный `node_id` должен появиться уже в Stage 1 до старта `ABB-1`. |
| **`GAP-02`, `GAP-03`, `GAP-07`, `GAP-08`** *(таблицы `rows`, формулы/кропы, обложка/каталог, граф `relations`)* | **НЕ реализованы в BRN (`Stage 2 / M2+`).** Схемы `FULL` в ABB `rev. 2` написаны, но для `EXT` не хватает 4 схем (`concepts`, `indexes`, `corrections-summary`, `quality-report`). | Не блокируют `ABB-1` (`minimal` MVP), **блокируют `ABB-3` и `ABB-5`**. |
| **`GAP-10` / `OD-03`** *(`search.db`)* | Технически работает (`STORE`, FTS5 `v1.1.0`, но в `no_search.bpkg` может отсутствовать). | Требует закрытия `OD-03` (`Q5`). |
| **`GAP-11`** *(потоковый ZIP >128 МБ / 512 записей)* | В BRN `safeZip.ts` всё ещё ограничен `512` записями / `128 МБ` в RAM; в ABB парсера нет вообще. | Обязательное требование к новому парсеру ABB с самого начала (`ABB-0`/`ABB-1`). |
| **`GAP-12` (`ISS-01..12`)** | Все `12` замечаний M0.2 открыты в `docs/02_BOOKPACKAGE/SCHEMA_ISSUES.md` до `M0.2.1`. | Передаются в BRN по `OD-07`. |
| **`GAP-13`, `GAP-14`, `GAP-15`** *(раздельная классификация, ББК/УДК, библиография)* | Схема `passport-metadata.schema.json` есть в `rev. 2` (кроме `minItems: 1` дефекта), но в Stage 1 BRN пока старая структура `classification: {}` без ББК/УДК. | Выравнивается на фазе синхронизации Stage 1. |
| **`GAP-16..GAP-21`** *(`BNE`, `semantic_title`, `UNRESOLVED`, `ObjectContextPackage`, эпистемические метки, `SOURCE+FLOW+STATE`)* | Зафиксированы в аудите `15_`, но **не воплощены** в отдельные спецификации ABB и не покрыты в `Book IR`. | `GAP-16`, `18`, `19`, `20` закрываются в `ABB-0` до написания кода `ABB-1`; `GAP-17`, `21` — в `FULL` (`ABB-3`). |

### 4.2. Интеграционные риски PQA (`0.2.1-draft`) и среды тестирования

1. **Пропущенные страницы, дефекты и принцип сохранения неполных изданий (`G0-02` / `ABB-D07`):** В соответствии с утверждённым решением владельца `G0-02`, создание Android-приложения не блокируется из-за неполноты, повреждений или недостаточного качества исходного материала книги. ABB поддерживает немонотонные `printed_page_label` при плотном `page_index`, визуализирует разрыв связанности `continuity_break` и лакуны, строго разграничивает физическое отсутствие в оригинале (`missing_page_gaps`) от ошибок обнаружения/распознавания (`OCR_REQUIRED`), запрашивает явное подтверждение заказчика на сборку и отображает дефекты читателю без скрытого склеивания и без генерации текста ИИ.
2. **`AI Quarantine` (`PQA-OD-02`):** если BRN приложит `x_brn_ai_proposals`, импортёр ABB обязан не допустить попадания непроверенных гипотез ИИ в основной текст `Book IR` (`effective_text`) и в `CHECKED`.
3. **Некалиброванные пороги `node_id` (`PQA-OD-04`):** числовые значения (`IoU >= 0.50/0.60/0.40`, `Jaccard >= 0.70/0.85`, `norm_bbox_distance <= 0.15`, `score_1 - score_2 >= 0.15`) помечены как `PROVISIONAL / UNCALIBRATED`. Закладки в `Room` не должны автоматически перепривязываться при сомнении.
4. **Разрыв воспроизводимости бинарных тестов (`inbox/`):** поскольку `.bpkg` исключены из git BRN, для автономной проверки ABB в фазе `ABB-0` понадобится собственный генератор/набор детерминированных фикстур (или CI-артефакт из BRN), а не ссылка на локальный игнорируемый путь `inbox/`.
