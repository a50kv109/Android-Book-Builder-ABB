# Матрица противоречий контракта BRN ↔ ABB (16 контрольных пунктов)

> **Статус документа:** `PROPOSED — FOR OWNER REVIEW`  
> **Этап:** `ABB-0 — Gate 0` (сводка расхождений без правки кода, схем и `DECISIONS_LOG.md`).  
> **База сверки:** BRN `5bf3d79f` (`Stage 1` + `PQA 0.2.1-draft` + `ABB_SANDBOX`) ↔ ABB `3f2490c` (`17_` `Draft rev. 2` + `18_` + `05_` + 13 схем `schemas/production-bpkg-v1.0.0-draft/`).

---

## Сводная классификация: аналитическое выравнивание vs решения владельца (`Gate 0`)

- **Решаются аналитически** *(техническое приведение к утверждённым `A1–A7`, `ABB-D01..05`, `D-04..D-06` и устранение багов `rev. 2`)*: **№ 5** *(единые имена `effective_text`/`role_tag`/`caption`)*, **№ 6** *(`media_box: null` по принципу невыдумывания)*, **№ 7** *(`publication_types: []` по принципу невыдумывания)*, **№ 9** *(`"search_fts5"` + `"toc"`)*, **№ 10** *(сохранение массива `relations.json` по `D-06`)*, **№ 14** *(разделение `page_index` и `printed_page_label`)*, **№ 15** *(канонический `page-map.json` без диагностических полей BRN)*. Часть из них вносится в пакет подтверждения `Gate 0` только как фиксация изменений схем `Draft rev. 3`.
- **Требуют явного утверждения владельца на `Gate 0`:** **№ 1** (`Q1/SD-01`), **№ 2** (`Q2` + `OD-06`), **№ 3** (`Q3/D-04` и опечатка `17_`), **№ 4** (`Q3a`), **№ 8** (`OD-03/Q5` vs `PROP-05`), **№ 11** (`Q6/SD-03`), **№ 12** (`merge → new_id` и 7 правил `node_id`), **№ 13** (импликация `StatusEnvelope` + цвет `RECONSTRUCTED` в `05_` стр. 51 по `PQA-OD-03`), **№ 16** (`continuity_break` и `AI Quarantine` в `v1.0 x_brn_*` vs `MINOR 1.1` по `PQA-OD-02`).

---

## Детальный разбор по 16 вопросам

### 1. `package_variant` и `completeness_tier` (`Q1` / `SD-01`)
- **BRN (`5bf3d79f`):** в `package-meta.json` (`productionTypes.ts`) использует два обязательных ортогональных поля `package_variant` (`"production_lite" | "production_full"`) и `completeness_tier` (`"minimal" | "full" | "extended"`) с матрицей пар `lite↔minimal`, `full↔full`.
- **ABB (`Draft rev. 2`):** требует обязательный `completeness_tier`, а вариант BRN вынесен в опциональное nullable поле `brn_variant_compat`; в `17_` §14 вопрос `SD-01` открыт.
- **Конфликт:** расхождение имён полей и необязательность `package_variant` в ABB дают ошибки `Ajv2020` (`additionalProperties: false` отклоняет `package_variant`) и мешают проверке пары `variant × tier`.
- **Варианты:** **(А)** ввести обязательные `package_variant` + `completeness_tier` и матрицу допустимых пар (`lite↔minimal`, `full↔full|extended`), убрав `brn_variant_compat`; **(Б)** перевести BRN на опциональный `brn_variant_compat`.
- **Рекомендуемое решение:** **Вариант (А)** (совпадает с `BRN_ABB_CONTRACT_RECONCILIATION.md`).
- **Последствия для BRN:** сохраняется существующая модель `SUPPORTED_PRODUCTION_COMBINATIONS`.
- **Последствия для ABB:** `package-meta.schema.json` меняет `brn_variant_compat` на обязательный `package_variant` и проверяет валидность пары; UI/сборка ABB по-прежнему зависят от `completeness_tier` и `capabilities[]`.
- **Утверждение владельца:** **ОТКРЫТО (`Gate 0`, `G0-01b` / `Q1`)**: техническое решение об обязательности `package_variant` / `completeness_tier`, исключении `brn_variant_compat` и допустимых парах владельцем не принималось и ожидает отдельного рассмотрения.

### 2. `production_readiness` и `reconstruction_state` (`Q2`)
- **BRN:** одно поле `production_readiness`: `"ready" | "working" | "ocr_required" | "incomplete"`; при наличии хотя бы одной отсканированной страницы выставляет `"ocr_required"`.
- **ABB:** строго два значения `production_readiness`: `"production" | "working"`, где `"working"` отклоняется без флага `--allow-working` (`OD-06`).
- **Конфликт:** BRN смешивает два разных факта — допуск пакета к выпуску в ABB и потребность книги в OCR. Частично отсканированный, но корректный `minimal`-пакет BRN в схеме ABB либо получает `"ocr_required"` (ошибка схемы), либо `"working"` (отказ ABB без флага).
- **Варианты:** **(А)** разделить оси: `production_readiness` (`"production" | "working"`) в `package-meta.json` и `readiness-report.json` + отдельное поле `reconstruction_state` (`"complete" | "partial_ocr_required" | "ocr_required" | "incomplete"`) в `readiness-report.json` (при запрете ставить `"production"`, если 0 блоков текста и 0% OCR); **(Б)** расширить `production_readiness` в ABB значением `"ocr_required"`.
- **Рекомендуемое решение:** **Вариант (А)** — чёткое разделение допуска контейнера и качества OCR.
- **Последствия для BRN:** `productionExporter.ts` перестаёт перезаписывать `production_readiness` при `ocrCandidatePages > 0` и вычисляет `reconstruction_state`.
- **Последствия для ABB:** простая приёмка (`"production"` vs `"working"`) + баннер о неполном OCR по `reconstruction_state` и `consumer_warnings[]`.
- **Утверждение владельца:** Принцип сохранения книги независимо от полноты и качества **УТВЕРЖДЁН ВЛАДЕЛЬЦЕМ (`Gate 0`, `G0-02`, 2026-12-27)** (`ABB-D07`); техническая схема полей (`production_readiness` vs `reconstruction_state`) остаётся открытой (**`OPEN`, `G0-02b` / `Q2`**).

### 3. `raw_text_hash` и `quote_hash` (`Q3` / `D-04` / `17_` §4.2)
- **BRN:** реализует утверждённое решение `D-04` (`64-hex SHA-256` точных байтов UTF-8 без нормализации и обрезки; `quote_hash_policy: "sha256_exact_utf8_64hex"`). В `book-source` есть `normalized_text_sha256`, а `text_anchor` несёт `quote_hash` и `quote_hash_algorithm`.
- **ABB (`Draft rev. 2`):** в блоках нет поля `raw_text_hash`; в `textAnchor` отсутствуют `quote_hash_algorithm`, `source_block_id`, `segment_index`, `printed_page_label`; вдобавок в `17_` §4.2 (стр. 314) осталась формулировка *«от нормализованного фрагмента»*.
- **Конфликт:** `17_` §4.2 противоречит `D-04`, а без отдельного `blocks[].raw_text_hash` и `quote_hash_algorithm` невозможно воспроизводимо проверять целостность `raw_text` и среза.
- **Варианты:** **(А)** разделить `blocks[].raw_text_hash` (полный UTF-8 `raw_text`) и `text_anchor.quote_hash` (срез `[char_start, char_end)` по точному UTF-8 с `quote_hash_algorithm: "sha256_exact_utf8"`), исправив опечатку `17_` §4.2; **(Б)** оставить единый `quote_hash` без `raw_text_hash`.
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** переходит с `normalized_text_sha256` на `raw_text_hash` (для `raw_text`), сохраняя `D-04`.
- **Последствия для ABB:** обновляет `common.defs.schema.json` (`textAnchor`), `book-source.schema.json` (`raw_text_hash`) и `17_` §4.2; получает проверяемую криптографическую привязку блока и цитаты.
- **Утверждение владельца:** **Да (`Gate 0`, `G0-04`)** — в связке с пунктом 4.

### 4. `target_text_layer` для `text_anchor` (`Q3a`)
- **BRN (`Stage 1` vs `ABB_SANDBOX`):** ранее `text_anchor` брал хеш `raw_text`, но не имел явного указателя слоя; при `raw_text === null` (ручная реконструкция без исходного слоя) неявно требовался fallback.
- **ABB (`Draft rev. 2`):** в `common.defs.schema.json#/$defs/textAnchor` поля `target_text_layer` нет вообще.
- **Конфликт:** без обязательного `target_text_layer` валидатор ABB не знает, от какого именно текста (`raw_text` или `effective_text`) вычислять `SHA-256`, а тихая подмена одного слоя другим при провале проверки разрушает доказательность якоря к первоисточнику.
- **Варианты:** **(А)** сделать `target_text_layer: "raw_text" | "effective_text"` **обязательным** на каждом `text_anchor` (без default); тихая автоподмена строго запрещена (`REJECT_QUOTE_HASH_UNVERIFIABLE` если указанный слой `null`/пуст); **(Б)** разрешить default `"raw_text"` с тихим fallback на `effective_text`.
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** явно проставляет `"raw_text"` (предпочтительно) или `"effective_text"` (когда `raw_text === null`); если оба `null` — `text_anchor` не создаётся.
- **Последствия для ABB:** детерминированная и честная проверка `quote_hash` в `verify-bpkg` без скрытого смешения слоёв.
- **Утверждение владельца:** **Да (`Gate 0`, `G0-04`)**.

### 5. `raw_text` и `effective_text` *(+ `role_tag`, `*_summary` vs `structure_ref` `Q4`, `caption`)*
- **BRN (`Stage 1`):** называет рабочий слой `normalized_text`, ставит `role_tag: null` (237 блоков), кладёт в блок `table_summary` / `formula_summary` / `figure_summary`.
- **ABB (`Draft rev. 2`):** каноническое имя рабочего слоя — `effective_text`, `role_tag` не может быть `null` (использует `"body"` / `"object"` / `"running_header"` ...), а для таблиц и формул требует `structure_ref` (`parse_state: "absent"` в `minimal`).
- **Конфликт:** 19 060 ошибок `Ajv2020` в `book-source.json` из-за несовпадения имён (`normalized_text` vs `effective_text`), `role_tag: null`, `*_summary` vs `structure_ref` и `additionalProperties: false`.
- **Варианты:** **(А)** принять `effective_text` + `raw_text` (не перезаписывается!) + не-null `role_tag` (`"body"`/`"object"` вместо `null`) + `structure_ref` (`parse_state: "absent"` в `minimal`) + опц. `caption` для `figure`; эвристики BRN (`table_summary`/`latex_hint`) опускать или выносить в `x_brn_*`; **(Б)** вносить `table_summary`/`formula_summary` в обязательное ядро `minimal`.
- **Рекомендуемое решение:** **Вариант (А)** (переименование и `role_tag`/`caption` — аналитически; запрет эвристик в ядре `minimal` по `Q4` — подтверждается владельцем).
- **Последствия для BRN:** переименование `normalized_text → effective_text`, заполнение `role_tag`, формирование `structure_ref` + `asset_refs[]` + `caption`.
- **Последствия для ABB:** добавление `caption` в `book-source.schema.json`; единый чистый источник для Reflow и FTS5.
- **Утверждение владельца:** **Частично: имя слоя/`role_tag`/`caption` — аналитически; отказ от `*_summary` в ядре `MIN` (`Q4`) — Да (`Gate 0`, `G0-05`)**.

### 6. `media_box`: `pdfBox` или `null`
- **BRN (`Stage 1`):** `pdfjs-dist` выдаёт только эффективный `crop_box`, поэтому BRN честно пишет `media_box: null` и заполняет `crop_box: [x0, y0, x1, y1]`.
- **ABB (`Draft rev. 2`):** `page-map.schema.json` запрещает `media_box: null` (`media_box: pdfBox`, `crop_box: pdfBox | null`).
- **Конфликт:** `122` ошибки `Ajv2020`; схема ABB подталкивает BRN к фабрикации `/MediaBox` путём копирования `crop_box → media_box`, что нарушает принцип честного происхождения данных (`preserve_null_never_fabricate`).
- **Варианты:** **(А)** разрешить `media_box: oneOf [pdfBox, null]` в `page-map.schema.json` при инварианте «хотя бы одно из `media_box` или `crop_box` не `null`», а в `ABB` использовать `crop_box ?? media_box`; **(Б)** заставить BRN подключать низкоуровневый PDF-парсер уже в `Stage 1` или копировать `crop_box`.
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** не переписывает `pdfjs-dist` на `Stage 1` и не выдумывает `/MediaBox`.
- **Последствия для ABB:** точечная правка `page-map.schema.json` в `Draft rev. 3`; геометрия `PdfRenderer` не страдает.
- **Утверждение владельца:** **Нет (аналитический фикс дефекта `rev. 2` по уже утверждённому правилу невыдумывания; фиксируется в `Draft rev. 3`)**.

### 7. `publication_types`: допускается ли пустой массив `[]`
- **BRN (`Stage 1`):** разрешает `publication_types: []`, если тип книги не определён достоверно.
- **ABB (`Draft rev. 2`):** `passport-metadata.schema.json` содержит `"minItems": 1` и допускает заглушку `"unknown"`, хотя для `subject_domains` и `bibliographic_classifications` разрешён `[]`.
- **Конфликт:** прямое противоречие правилу `missing_fields_policy: "preserve_null_never_fabricate"` внутри самой схемы `passport-metadata.schema.json`.
- **Варианты:** **(А)** убрать `"minItems": 1` (допустить `publication_types: []`); **(Б)** требовать минимум 1 элемент `{ value: "unknown", verification_status: "unverified" }`.
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** при переходе на объектную структуру паспорта ABB не генерирует фиктивную запись `"unknown"`.
- **Последствия для ABB:** удаление `"minItems": 1` в `passport-metadata.schema.json`; экран «О книге» честно показывает «Тип издания не определён». *(Связанный вопрос о дефолтном профиле UI при `[]` разбирается в `PQA-OD-03`.)*
- **Утверждение владельца:** **Нет по самой схеме (аналитическое снятие дефекта `minItems: 1`); Да по дефолтному профилю UI (`Gate 0`, `G0-15` / `PQA-OD-03`)**.

### 8. `search.db`: обязательность или опциональность (`OD-03` / `Q5` / `PROP-05`)
- **BRN:** `includeSearchDb` по умолчанию `true`, но умеет выпускать валидный `no_search.bpkg` без `search.db`; передаточный комплект `ABB_SANDBOX` рекомендует опциональность.
- **ABB:** в `DECISIONS_LOG.md` `OD-03` открыт (плюс старое предложение `PROP-05` включить `search.db` в `minimal`), тогда как `17_` §8 и `19_` §8 единогласно рекомендуют вариант (В): `search.db` опциональна, а ABB индексирует `book-source.json` сам.
- **Конфликт:** внутреннее противоречие ABB (`PROP-05` vs `17_`/`19_`) и открытый `OD-03` блокируют определение обязательных зависимостей ABB при сборке APK.
- **Варианты:** **(А)** отключать поиск без `search.db`; **(Б)** требовать `search.db` от BRN в каждом `.bpkg`; **(В)** сделать `search.db` строго опциональной (`OPT`), а ABB самостоятельно строит FTS5-индекс из `book-source.json` (переиспользуя `search.db`, если она приложена и валидна).
- **Рекомендуемое решение:** **Вариант (В)**.
- **Последствия для BRN:** не обязан тратить ресурсы или менять контракт индекса ради новых возможностей поиска ABB (`semantic_title`, формулы).
- **Последствия для ABB:** гарантированный оффлайн-поиск в любом `minimal` APK независимо от наличия `search.db`; разрешение конфликта `PROP-05`.
- **Утверждение владельца:** **Да (`Gate 0`, `G0-06`)**.

### 9. `search_fts5` capability *(и состав `capabilities[]` в `MIN`)*
- **BRN (`Stage 1`):** передаёт `["source_pdf", "full_text", "page_map", "passport", "provenance", "readiness_report"]` и `"search_db"` при наличии `search.db` (забывая `"toc"`!).
- **ABB (`Draft rev. 2`):** требует минимум `["source_pdf", "full_text", "toc", "page_map"]`, использует имя `"search_fts5"`, а `"passport"`, `"provenance"`, `"readiness_report"` и `"search_db"` в enum отсутствуют.
- **Конфликт:** ошибки `Ajv2020` в `package-meta.json` (`21/19` ошибок), смешение «базовых файлов контейнера» с опциональными возможностями и отсутствие точной SQL-схемы `search.db` в документах ABB `rev. 2`.
- **Варианты:** **(А)** закрепить единое имя `"search_fts5"` + обязательный `"toc"` + формат SQLite FTS5 `v1.1.0` (`metadata`, `documents`, `search_fts`, `yo_folded`), не включать обязательные файлы `passport`/`provenance`/`readiness_report` в `capabilities[]`; **(Б)** расширять enum `capabilities` под имена BRN.
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** 3 строки правки в `productionExporter.ts` и `productionValidator.ts`.
- **Последствия для ABB:** документирует точную схему `search.db v1.1.0` (`metadata`/`documents`/`search_fts`) и строго проверяет `"search_fts5" ↔ search.db`.
- **Утверждение владельца:** **Нет (аналитическое приведение имён; зависит от решения по п. 8 для самой `search.db`)**.

### 10. `relations.json` и `relations-ext` (`D-06` / `SD-04` / `ISS-09`)
- **BRN:** по утверждённому `D-06` корневой `relations.json` остаётся замороженным массивом M0.2 (`[]` в `minimal`).
- **ABB (`Draft rev. 2`):** в `17_` §2.6 заявлена совместимость с M0.2, но в `schemas/production-bpkg-v1.0.0-draft/` лежит `relations-ext.schema.json` с корневым объектом-обёрткой `{ schema_version, book_id, relations: [...] }`.
- **Конфликт:** прямая несовместимость типа корня (массив M0.2 vs объект-обёртка) и нарушение `D-06` при попытке применить `relations-ext.schema.json` к `relations.json`.
- **Варианты:** **(А)** оставить корневой `relations.json` строго массивом M0.2 (`[]` в `MIN`); `relations-ext.schema.json` перевести в `DEFERRED` (для будущего `EXT` — новый путь `content/relations-ext.json`); **(Б)** заменить `relations.json` обёрткой (ломает M0.2 и `D-06`).
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** сохраняет замороженные схемы и тесты M0.2 без изменений.
- **Последствия для ABB:** снимает внутреннее противоречие `relations-ext.schema.json`; `ABB-0a` не трогает `relations.json`.
- **Утверждение владельца:** **Да (`Gate 0`, `G0-11` / закрытие `SD-04`)**.

### 11. `x_*` extensions на корневых и вложенных объектах *(и SemVer `MINOR` — `Q6` / `SD-03`)*
- **BRN (`Stage 1`):** передаёт служебные поля (`extraction_version`, `relations_format`, `quote_hash_policy`, `recommended_action`, др.), отклонённые из-за `additionalProperties: false`.
- **ABB (`Draft rev. 2`):** в `README.md` и `17_` §9.4 обещана поддержка `^x_[a-z0-9_]+$`, но фактически в схемах `patternProperties` есть только в корне, а все вложенные объекты (`producer`, `paths`, `blocks[]`, `anchors[]`, `StatusEnvelope`, `bibliographic`, `metricGroup`) его лишены. Также `additionalProperties: false` ломает `MINOR`-совместимость при `pkg.MINOR > abb.MINOR`.
- **Конфликт:** баг в схемах ABB делает невозможным расширение вложенных структур через `x_brn_*` и ломает прямое чтение пакетов версии `1.1.0` парсером `1.0.0`.
- **Варианты:** **(А)** добавить `patternProperties: { "^x_[a-z0-9_]+$": {} }` на все расширяемые вложенные объекты (с лимитами глубины `<=8` и `<5%` размера, `x_brn_*` / `x_abb_*` / `x_ext_*` / `x_vendor_*`) + ввести 3-режимную проверку SemVer (`pkg.MINOR > abb.MINOR` пропускает неизвестные необязательные поля с `WARN`, но неизвестные `capabilities[]` всё равно дают `REJECT`); **(Б)** открыть `additionalProperties: true` везде (теряется защита от опечаток в стандартных ключах).
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** переносит диагностические/переходные поля под `x_brn_*`, получая 0 ошибок схемы.
- **Последствия для ABB:** переписывает `patternProperties` в `MIN`-схемах `Draft rev. 3` и реализует 3 режима SemVer в `verify-bpkg`.
- **Утверждение владельца:** **Да (`Gate 0`, `G0-10` / закрытие `Q6`, `SD-03`)**.

### 12. `node_id`: создание, сохранение, `split`, `merge`, неоднозначность (`GAP-09`)
- **BRN (`Stage 1`):** в коде до сих пор генерирует порядковые ID `p{page}_b{idx}` (`283` блока); одновременно в `PQA` §10 разработал 7 сценарных правил, где при `merge (N→1)` обязательно создаётся новый `new_id`, а при неоднозначности авто-сохранение `old_id` запрещено (`UNCERTAIN` + `needs_review`).
- **ABB (`Draft rev. 2`):** запрещает `p{page}_b{idx}` для `production` (`17_` §3.1), но в §13.3 допускал `WARN`; кроме того, в `18_` §5.1 проход 4 написано *«либо сохранить доминирующий [old_id] при политике BRN»*.
- **Конфликт:** 1) в реальном пакете `Stage 1` всё ещё хрупкие `p{page}_b{idx}`; 2) конфликт `18_` §5.1 vs `PQA` §10 по правилу `merge`; 3) завышенная трактовка `TPASS` (числовые пороги остаются некалиброванными).
- **Варианты:** **(А)** внедрить 7 единых правил: детерминированный ID уже в `Stage 1` (`<prefix>_p<page4>_<hash8>`), `REJECT` для `p{page}_b{idx}` в `production v1.0+`, **строго новый `new_id` при `split` и `merge`** (синхронизировать `18_` §5.1), запрет авто-сохранения при неоднозначности и запрет авто-переноса закладок ABB без единого порога `TPASS` (`PROVISIONAL / UNCALIBRATED`); **(Б)** допустить сохранение доминирующего `old_id` при `merge`.
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** замена генератора ID на сквозной детерминированный в `Stage 1` до сборки всех файлов пакета.
- **Последствия для ABB:** правка `18_` §5.1 и `id-aliases.schema.json` (описание), защита закладок `Room` многофакторным резервным якорем.
- **Утверждение владельца:** **Да (`Gate 0`, `G0-09`)** *(калибровка числовых порогов `PQA-OD-04` отложена к `Gate 3`)*.

### 13. `StatusEnvelope` и человеческая проверка *(включая конфликт цвета `05_` стр. 51)*
- **BRN (`Stage 1`):** в `productionTypes.ts` нет `reliability_status`, `processing_state` в lowercase (`'processed'`), а `reconstructed`/`uncertain`/`confirmed_lost` смешаны внутри `human_verification.status`; в `human_verification` есть `basis_source_id` (`A7`). Одновременно `PQA` §7 жёстко запрещает добавлять новые цвета (синий) сверх 4 цветов `A2/A3` без решения владельца (`PQA-OD-03`).
- **ABB (`Draft rev. 2`):** 4-компонентный `StatusEnvelope` (`reliability_status` + UPPERCASE `processing_state` + `auto_check` + `human_verification` без `basis_source_id`), но в `05_ANDROID_APP_SPEC.md` (стр. 51) уже написано «Синий / жёлтый» для `RECONSTRUCTED`!
- **Конфликт:** 1) несовместимость формата `StatusEnvelope` (`19 060` ошибок); 2) риск двусторонней трактовки `CHECKED ⇔ confirmed` (подтверждённые `LOST` и `RECONSTRUCTED` не должны становиться `CHECKED`); 3) прямое нарушение `05_` стр. 51 против `PQA R2` (`PQA-OD-03`).
- **Варианты:** **(А)** единый 4-частный `StatusEnvelope` ABB + `basis_source_id` + `^x_*` + односторонняя импликация `CHECKED => (PROCESSED && confirmed && verified_at != null)` (`not ⇔`!) и матрица `A2/A3`; по UI `RECONSTRUCTED` — оставить только 4 цвета `A2/A3` + не-цветовой маркер `[↺]`; **(Б)** утвердить отдельный синий цвет для `RECONSTRUCTED`.
- **Рекомендуемое решение:** **Вариант (А)** (или осознанный выбор владельца по цвету в `PQA-OD-03`).
- **Последствия для BRN:** миграция `StatusEnvelope` в `Stage 1` на модель ABB + добавление `basis_source_id` в `ABB`.
- **Последствия для ABB:** усиление инвариантов `common.defs.schema.json` (запрет `CHECKED` при `auto_check.failed`, запрет `RECOGNIZED` при `rejected`), правка `05_` стр. 51 по решению владельца.
- **Утверждение владельца:** **Да (`Gate 0`, `G0-15` по цвету `PQA-OD-03` и подтверждение матрицы `StatusEnvelope`)**.

### 14. `page_index` и `printed_page_number` (`printed_page_label`)
- **BRN:** физический `page_index` (0-based, от `0` до `page_count - 1`) и `printed_page_label: string | null`; в `book-source.json` эти поля были вынесены также на уровень каждого блока `blocks[]`, хотя в схеме ABB они живут в `page-map.json` и элементах `anchors[]`.
- **ABB (`Draft rev. 2`):** требует 0-based плотный `page_index` в `page-map.json` и `anchors[]`, отдельный `printed_page_label: string | null` (для римских цифр, префиксов, пропущенных страниц). В корне `blocks[]` `book-source.schema.json` этих полей нет.
- **Конфликт:** лишние корневые поля `page_index`/`printed_page_label` на `blocks[]` в `BRN Stage 1` падают по `additionalProperties: false` в `book-source.schema.json`, так как один блок может пересекать границу страниц (`T8`: `anchors[]` с разными `page_index`).
- **Варианты:** **(А)** хранить `page_index` и `printed_page_label` строго в `navigation/page-map.json` и внутри каждого элемента `blocks[].anchors[]` (плюс в `textAnchor`), не дублируя на корневом объекте многостраничного блока (либо `x_brn_primary_page_index` при необходимости); **(Б)** добавить `primary_page_index` в корень `blocks[]`.
- **Рекомендуемое решение:** **Вариант (А)** (корректнее для `T8` — многостраничных блоков и таблиц).
- **Последствия для BRN:** убирает `page_index` и `printed_page_label` из корня `BookSourceBlock`, оставляя их в `anchors[]` и `page-map.json`.
- **Последствия для ABB:** добавляет опциональный `printed_page_label` в `textAnchor` (`common.defs.schema.json`) и использует `page-map.json` как канонический словарь `page_index ↔ printed_page_label`.
- **Утверждение владельца:** **Нет (аналитическое согласование; не требует отдельного голосования)**.

### 15. `page-map` как основа навигации ABB (`coverage_class` и геометрия)
- **BRN (`Stage 1`):** отдаёт `coverage_class` (`'digital_text' | 'scanned_page' | 'corrupted_text_layer' | 'mixed_page' | 'unknown'`) + лишние диагностические поля `recommended_action`, `has_text_layer`, `has_encoding_warning`.
- **ABB (`Draft rev. 2`):** использует `coverage_class` (`"text_layer" | "ocr_layer" | "hybrid" | "image_only" | "blank" | "unprocessed"`), вычисляет экраны PDF-навигации и переходы `Reflow ⇄ PDF` по `page-map.json` + `display_normalized_top_left`, и запрещает лишние поля по `additionalProperties: false`.
- **Конфликт:** несовпадение словаря `coverage_class` и лишние диагностические ключи в `page-map.json` дают `122` ошибки `Ajv2020`.
- **Варианты:** **(А)** `page-map.json` — единая геометрическая основа навигации ABB; BRN переходит на enum ABB (`digital_text → text_layer`, `mixed_page → hybrid`, `scanned_page → image_only`, `blank → blank`, `unknown → unprocessed`, `corrupted_text_layer → image_only|hybrid` + предупреждение в `readiness-report.json`), убирая лишние поля или перенося их в `x_brn_*`; **(Б)** расширять `page-map.schema.json` диагностическими полями BRN.
- **Рекомендуемое решение:** **Вариант (А)**.
- **Последствия для BRN:** маппинг enum и очистка `PageMapEntry` (или `x_brn_*`).
- **Последствия для ABB:** `PageInfo` в `Book IR` (`04_`) переходит на канонический enum ABB (`text_layer`, `ocr_layer`, ...), а не на старый enum `e985fce`.
- **Утверждение владельца:** **Нет (аналитическое согласование; статус `page-map` как основы навигации уже соответствует `ABB-D02` и `BRN-DEC-02`)**.

### 16. `missing_page_gaps` и `continuity_break` (`PQA-OD-02`)
- **BRN (`PQA` §5–6):** выявляет пропуски бумажных страниц (`missing_page_gaps`) и семантические обрывы на стыках (`continuity_break`), запрещая тихую склейку текста и синтез страниц; в `v1.0` предлагает класть их в `reports/pqa-report.json` или `x_brn_continuity_break`, а в корневую схему выносить в `MINOR 1.1` (аналогично `AI Quarantine` / `x_brn_ai_proposals`).
- **ABB (`Draft rev. 2`):** схемы `Draft rev. 2` вообще не знают про `missing_page_gaps`, `continuity_break` и `AI Quarantine`, а документация ABB не регламентирует отображение разрывов оригинала в Reflow.
- **Конфликт:** без договорённости по формату передачи `continuity_break` и `AI Quarantine` либо ABB проигнорирует критический разрыв текста в частично утраченной книге, либо придётся задерживать стабилизацию контракта `v1.0` под расширение схем PQA.
- **Варианты:** **(А)** в `v1.0` передавать `continuity_break` и `ai_proposals` через опциональные `x_brn_continuity_break` / `x_brn_ai_proposals` (и/или `reports/pqa-report.json`) со строгим правилом для ABB: *никогда не сшивать разорванные блоки и никогда не помещать `ai_proposals` в основной текст*; стандартные поля внести в `MINOR 1.1`; **(Б)** заблокировать выпуск `Draft rev. 3` до включения всех структур PQA в ядро `v1.0`.
- **Рекомендуемое решение:** **Вариант (А)** (сохраняет темп стабилизации `MIN v1.0`, не теряя безопасность).
- **Последствия для BRN:** не блокирует синхронизацию `Stage 1`; на этапе PQA пишет разрывы и карантин в `x_brn_*` / `pqa-report.json`.
- **Последствия для ABB:** прописывает в спецификации приёмки и `Book IR` запрет попадания `x_brn_ai_proposals` в `Book IR` и отображение системного маркера разрыва при наличии `x_brn_continuity_break`.
- **Утверждение владельца:** **Да (`Gate 0`, `G0-14` / `PQA-OD-02`)**.
