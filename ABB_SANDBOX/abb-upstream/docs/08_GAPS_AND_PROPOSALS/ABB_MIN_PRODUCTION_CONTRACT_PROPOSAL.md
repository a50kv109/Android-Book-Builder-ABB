# Минимальный производственный контракт `.bpkg` (`MIN` — `production_lite + minimal`)

> **Статус документа:** `PROPOSED — FOR OWNER REVIEW`  
> **Этап:** `ABB-0 — Gate 0` (архитектурное проектирование; код, схемы и действующие контракты не изменялись).  
> **Проверенные контрольные версии:**  
> - **ABB:** `Android-Book-Builder-ABB` @ `3f2490cca225f9e91782e11d162d02d553a87062` (включает `4c4f97e7bec30d3b806a464e74c8ee30e93fef07` и отчёты аудита; локальный workspace идентичен upstream).  
> - **BRN:** `Book-Reconstruction-Navigator-BRN-` @ `5bf3d79f6cbd654b546beb75863329284a94ab37`.  
> **Источники:** ABB `17_`, `18_`, `19_`, `04_`, `05_`, `14_`, `15_`, `DECISIONS_LOG.md`, `schemas/production-bpkg-v1.0.0-draft/`; BRN `ABB_SANDBOX/*`, `docs/01_ARCHITECTURE/PRODUCTION_QUALITY_ASSESSMENT.md`, `docs/00_PROJECT/DECISIONS_LOG.md`, `src/lib/bpkg/productionTypes.ts`.

---

## 1. Цель и границы профиля `MIN`

Профиль **`MIN`** (`package_variant: "production_lite"` + `completeness_tier: "minimal"`, а также обязательное ядро для `full` и `extended`) реализует утверждённые владельцем **принцип сохранения оригинала (`G0-01` / `ABB-D06`)** и **принцип сохранения книги независимо от полноты и качества (`G0-02` / `ABB-D07`)** и определяет минимально достаточный набор данных, при котором **ABB** без повторного OCR и без разбора PDF гарантированно может:

1. **Безопасно принять пакет** (криптографическая, структурная и ZIP-проверка `Fail Closed`).
2. **Однозначно определить книгу** (библиография, классификация, ББК/УДК при наличии, дисклеймер, `package_revision`).
3. **Восстановить структуру и чтение** (полный текст `never_truncate`, порядок чтения `reading_order`, дерево `toc.json`, фильтрация колонтитулов по `role_tag`).
4. **Переходить между цифровым текстом и оригиналом `source.pdf`** (`G0-01`: страницы, поворот `rotation_deg`, нормализованные `bbox`, вырезка оригинального PDF по клику на восстановленные элементы).
5. **Сохранять позицию чтения, закладки и заметки** в изолированной БД пользователя на устройстве с устойчивой привязкой к `node_id` и резервному якорю.
6. **Честно показывать неопределённость и утраты** (`G0-01`, `G0-02`: создание приложения не блокируется из-за неполноты, заказчик подтверждает согласие, `StatusEnvelope` A2–A3, 7 групп метрик `A6`, `missing_page_gaps`, `continuity_break`, мягкое фоновое выделение малых восстановлений, категорический запрет дописывания ИИ страниц/абзацев, без выдумывания отсутствующих полей).

Уровни **`FULL`** и **`EXT`** сознательно выведены за рамки обязательного согласования `Gate 0` (`DEFERRED` к `ABB-3` / `ABB-5`), чтобы не блокировать выпуск стабильного ядра `MIN`.

---

## 2. Состав архива `.bpkg` в профиле `MIN`

### 2.1. Обязательные файлы (`MIN REQUIRED`)

| Путь в ZIP | Слой | Метод сжатия | Назначение и правило совместимости |
| :--- | :---: | :---: | :--- |
| `source.pdf` | M0.2 / Core | **`STORE` (0)** | Неизменённый оригинальный PDF (`A1`). Legacy `compact` и `.brn-workspace.zip` отклоняются. |
| `package-meta.json` | Production `MIN` | `DEFLATE` / `STORE` | Паспорт контейнера, версия формата, `package_variant`, `completeness_tier`, `production_readiness`, `capabilities[]`, `paths{}`. |
| `manifest.json` | M0.2 (frozen) | `DEFLATE` | Технический манифест M0.2 (`language ∈ languages[]`, `package_profile != "compact"`, `source_pdf_sha256`). |
| `classification.json` | M0.2 (frozen) | `DEFLATE` | Обратная совместимость M0.2 (`categories[]`, `ui_profile[]`). Авторитетная классификация — в `passport/metadata.json`. |
| `toc.json` | M0.2 (frozen) | `DEFLATE` | Иерархия оглавления (`node_id` существует в `book-source.json`, непустой `title`). |
| `nodes.json` | M0.2 (frozen) | `DEFLATE` | Лёгкий реестр узлов M0.2 (не является источником полного текста). |
| `relations.json` | M0.2 (frozen) | `DEFLATE` | Строго массив M0.2 (`[]` в `minimal` согласно `D-06`). |
| `package-integrity.json` | M0.2 (frozen) | `DEFLATE` | `sha256` и `size_bytes` всех файлов ZIP, кроме самого `package-integrity.json` (self-hash запрещён). |
| `content/book-source.json` | Production `MIN` | `DEFLATE` | Главный источник полного не обрезанного текста, структуры, якорей, `StatusEnvelope` и заглушек `table`/`formula`. |
| `navigation/page-map.json` | Production `MIN` | `DEFLATE` | Все физические страницы `0 .. page_count - 1`, геометрия PDF, `rotation_deg`, `coverage_class`, `node_ids[]`. |
| `passport/metadata.json` | Production `MIN` | `DEFLATE` | Библиография, 3 уровня классификации (`ABB-D04`, ББК/УДК при наличии), `reconstruction_passport`. |
| `provenance/sources.json` | Production `MIN` | `DEFLATE` | Реестр первоисточника (`primary_pdf` → `source.pdf`) и метаданных доп. копий (`A7`). |
| `reports/readiness-report.json` | Production `MIN` | `DEFLATE` | `production_readiness`, `reconstruction_state`, 7 независимых групп метрик (`A6`, без единого %), `consumer_warnings[]`. |

### 2.2. Необязательные файлы в профиле `MIN` (`OPT`)

| Путь в ZIP | Метод | Условие присутствия и поведение ABB при отсутствии |
| :--- | :---: | :--- |
| `search.db` | **`STORE` (0)** | Опциональный SQLite FTS5 (`v1.1.0`: `metadata`, `documents`, `search_fts`, `yo_folded`). При отсутствии ABB не отклоняет пакет, фиксирует `INFO_SEARCH_DB_ABSENT_LOCAL_INDEX_REQUIRED` и (при утверждении `OD-03`) индексирует `book-source.json` сам. |
| `assets/tables/*`, `assets/formulas/*`, `assets/images/*` | **`STORE` (0)** | Необязательные кропы/изображения, на которые ссылаются `blocks[].asset_refs[]` в `minimal` (без требования `assets/catalog.json`). Все указанные пути обязаны быть в ZIP и `package-integrity.json`. |
| `reports/pqa-report.json` | `DEFLATE` | Опциональный расширенный отчёт PQA (только при утверждении `PQA-OD-01`); никогда не заменяет `readiness-report.json` и не требуется для прохождения `MIN`. |

### 2.3. Файлы вне профиля `MIN` (`DEFERRED` для `FULL` / `EXT`)

- **`FULL` (`ABB-3` / Stage 2 BRN):** `structures/tables.json`, `structures/formulas.json`, `assets/catalog.json`, `assets/cover.*`, `provenance/source-mapping.json`, `navigation/id-aliases.json` (`rev > 1`).
- **`EXT` (`ABB-5`):** `content/relations-ext.json` (отдельный путь без перезаписи M0.2 `relations.json`), `content/concepts.json`, `content/book.md`, `navigation/indexes.json`, `provenance/corrections-summary.jsonl`, `provenance/sources/*.pdf`, `reports/quality-report.json`.

---

## 3. Обязательные поля, `null`, пустые массивы `[]`, версии и `capabilities[]`

### 3.1. Общее правило отсутствующих сведений (`preserve_null_never_fabricate`)

- Отсутствие библиографии (`year`, `publisher`, `city`, `edition`, `isbn`), печатных номеров (`printed_page_label`, `numbering_label`), `BBK/UDK`, `subject_domains` или `publication_types` **не является ошибкой**.
- Неизвестные скалярные поля записываются как **`null`**, неизвестные коллекции — как **`[]`**. Запрещены фиктивные подстановки (`"N/A"`, `"unknown"`, `1900`, `""`, копирование `crop_box` в `media_box`).

### 3.2. Пофайловая сводка для `MIN` (`PROPOSED` к `Draft rev. 3`)

| Файл | Обязательные поля | Допускаемые `null` | Допустимые `[]` |
| :--- | :--- | :--- | :--- |
| **`package-meta.json`** | `format_version`, `package_kind` (`"production"`), `package_variant` (`"production_lite" \| "production_full"`), `completeness_tier` (`"minimal" \| "full" \| "extended"`), `production_readiness` (`"production" \| "working"`), `book_id`, `package_revision` (`>=1`), `created_at`, `producer { name, version }`, `capabilities[]`, `paths{}` *(реком. обяз.)* | `producer.build_ref` | доп. `capabilities` сверх базовых 4 |
| **`content/book-source.json`** | `schema_version`, `book_id`, `text_truncation_policy` (`"never_truncate"`), `blocks[]`; на каждом блоке: `node_id`, `reading_order`, `kind`, `role_tag`, `parent_node_id`, `heading_level`, `effective_text`, `anchors[]`, `status` | `parent_node_id`, `heading_level`, `numbering_label`, `list_meta`, `effective_text`, `raw_text`, `raw_text_hash`, `language`, `writing_direction`, `semantic_title`, `semantic_description`, `caption`, `structure_ref`, поля `text_anchor` (`page_index`/`char_*`/`printed_page_label`/`source_block_id`) | `blocks[]` *(только если 0% текста и не-`production`)*, `anchors[]` *(только для синтетических структурных контейнеров)*, `asset_refs[]` |
| **`navigation/page-map.json`** | `schema_version`, `book_id`, `page_count`, `pages[]` (ровно `page_count` записей); на странице: `page_index`, `printed_page_label`, `width_pt`, `height_pt`, `rotation_deg`, `media_box`, `crop_box`, `coordinate_space`, `coverage_class`, `node_ids[]` | `printed_page_label`, **`media_box`** *(если `crop_box != null`)*, **`crop_box`** *(если `media_box != null`)* | `node_ids[]` *(напр. для `blank` или `image_only`)* |
| **`passport/metadata.json`** | `schema_version`, `book_id`, `missing_fields_policy` (`"preserve_null_never_fabricate"`), `bibliographic { title, authors, original_language }`, `publication_types`, `subject_domains`, `bibliographic_classifications`, `reconstruction_passport { disclaimer, primary_source_rule, produced_at, producer_name, producer_version, methods_summary }` | `subtitle`, `year`, `publisher`, `city`, `series`, `volume`, `edition`, `isbn`, `writing_direction`, `page_count`, `genre`, `custom_label`, `confidence`, `source_page_index`, `normalized_value`, `edition_hint` | `authors` *(если анонимно/не установлено)*, `translator`, `editor`, `other_identifiers`, `additional_languages`, **`publication_types`**, `subject_domains`, `bibliographic_classifications`, `methods_summary` |
| **`provenance/sources.json`** | `schema_version`, `book_id`, `primary_source_id`, `sources[]` (`>= 1` запись `primary_pdf` → `file_path: "source.pdf"`, `embedded: true`, валидный `sha256`, `size_bytes`, `page_count`) | `file_path` / `sha256` / `size_bytes` / `page_count` *(только для не-embedded доп. записей)* | — *(минимум 1 источник обязателен)* |
| **`reports/readiness-report.json`** | `schema_version`, `book_id`, `production_readiness`, `reconstruction_state` (`complete \| partial_ocr_required \| ocr_required \| incomplete`), `completeness_tier`, `generated_at`, `metrics_groups` (7 групп `A6` `{ status, counts, notes }`), `consumer_warnings[]`, `missing_capabilities[]` | `consumer_warnings[].affected_count`, `counts.*` *(отдельные неизвестные счётчики)* | `notes[]`, `consumer_warnings[]`, `missing_capabilities[]` |

### 3.3. Матрица совместимости пар, версий и `capabilities[]`

- **Матрица пар (`package_variant × completeness_tier`) (проектное предложение, статус `G0-01b` / `Q1` — `OPEN`):**
  - В предложении контракта рекомендуются пары: `production_lite` ⇄ `minimal`, `production_full` ⇄ `full` или `extended`.
  - Комбинации `production_lite + full/extended` в проекте отклоняются (`REJECT_CAPABILITY_MISMATCH` / `REJECT_SCHEMA_VIOLATION`).
  - Вопрос об обязательности полей `package_variant` и `completeness_tier`, исключении `brn_variant_compat` и допустимых сочетаниях остаётся открытым (`OPEN`) до отдельного решения владельца.
- **Версии в пакете:**
  1. `package-meta.json → format_version`: версия единого контракта (`"1.0.0"`).
  2. `<file>.schema_version`: версия схемы отдельного производственного файла (в пределах того же `MAJOR`).
  3. `manifest.json → min_runtime_version`: минимальная версия рантайма ABB (`abb_runtime_version >= min_runtime_version`).
- **`capabilities[]` в `MIN`:**
  - **Обязательное базовое ядро:** `["source_pdf", "full_text", "toc", "page_map"]`.
  - **Опционально в `MIN`:** `"search_fts5"` (добавляется **только** при физическом наличии валидного `search.db` в корне ZIP).
  - Служебные обязательные файлы `MIN` (`passport`, `provenance`, `readiness_report`) не выделяются в переключаемые `capabilities`, так как присутствуют в каждом производственном пакете.

---

## 4. Устойчивость контракта (`Resilience & Fail Closed`)

1. **Обратная совместимость и M0.2:** 6 корневых JSON-файлов M0.2 (`manifest`, `classification`, `toc`, `nodes`, `relations` как массив `[]` по `D-06`, `package-integrity`) не изменяются; расширенный `relations-ext` вынесен в `DEFERRED` (отдельный путь `content/relations-ext.json`).
2. **SemVer и неизвестные поля (`3 режима`):**
   - `pkg.MAJOR != abb.supportedMajor` или `abb_runtime < manifest.min_runtime_version` → **`REJECT_UNSUPPORTED_VERSION`**.
   - `pkg.MAJOR == abb.supportedMajor` и `pkg.MINOR <= abb.supportedMinor` → **строгая** проверка Draft 2020-12 (`additionalProperties: false` + `^x_[a-z0-9_]+$`).
   - `pkg.MAJOR == abb.supportedMajor` и `pkg.MINOR > abb.supportedMinor` → **толерантный режим** к новым *необязательным полям данных* (`WARN_NEWER_MINOR_FIELD`).
3. **Жёсткое правило неизвестных `capabilities[]`:** даже при `pkg.MINOR > abb.supportedMinor` любая неизвестная активная запись в `capabilities[]` вызывает **`REJECT_UNSUPPORTED_CAPABILITY`** (защита от молчаливой потери важного слоя при сборке книги).
4. **Расширения `^x_[a-z0-9_]+$`:** разрешаются под префиксами `x_brn_*`, `x_abb_*`, `x_ext_*`, `x_vendor_*` как в корне, так и на расширяемых вложенных объектах. Ограничения защиты: глубина вложенности `<= 8`, доля `x_*` `< 5%` размера JSON-файла, запрет base64-блобов и запрет подменять обязательные поля/инварианты ядра.
5. **Криптографическая проверка (`Fail Closed`):** 1-к-1 совпадение `package-integrity.json` (`sha256` + `size_bytes`, без self-hash) со всеми записями ZIP + тройная сверка `SHA256(source.pdf) == manifest.source_pdf_sha256 == package-integrity["source.pdf"].sha256 == provenance/sources.json[primary].sha256`.
6. **Потоковый ZIP без 128 МБ RAM-предела (`GAP-11`):** парсер ABB не переносит лимиты `safeZip.ts` (`512` записей / `128 МБ` в ОЗУ); использует потоковую проверку центрального каталога, защиту от `..` / `\` / `/abs` / дубликатов / симлинков / шифрования / zip-bomb и прямое сохранение `STORE`-элементов (`source.pdf`, `search.db`, растровые `assets/*`) для работы через `PdfRenderer` / `AssetFileDescriptor` / `SQLiteDatabase`.
7. **Независимость от `search.db`:** отсутствие `search.db` никогда не блокирует импорт, чтение, навигацию или сборку; ABB индексирует `content/book-source.json` локально (`effective_text`).
8. **Неизменность `.bpkg` и изоляция слоёв:** входной `.bpkg` никогда не модифицируется; в APK разделены `Read-Only` книга (`source.pdf`, `book_content.db`, `assets/`, локальный FTS5) и `Read-Write` пользовательская БД `Room` (`user_data.db`: прогресс, закладки, заметки, `ai_analyses`).
9. **Принцип сохранения оригинала и честность реконструкции (`G0-01` / `ABB-D06`):** оригинальный `source.pdf` остаётся неизменным первоисточником; цифровой слой дополняет оригинал; малые восстановления помечаются `RECONSTRUCTED`, выделяются мягким фоновым маркером с возможностью вызова вырезки PDF и аудита; генерация недостающих страниц/абзацев нейросетью категорически запрещена.
10. **Принцип сохранения книги независимо от полноты и качества (`G0-02` / `ABB-D07`):** создание приложения не блокируется из-за дефектов оригинала, неполного OCR или утраченных страниц; система информирует заказчика об ограничениях, запрашивает явное подтверждение согласия, честно маркирует лакуны в интерфейсе читателя и строго разделяет физическое отсутствие в оригинале от невозможности распознать страницу.

---

## 5. Условия `REJECT`, `WARN` и `INFO` на приёмке ABB (`MIN`)

| Класс | Код результата | Условие срабатывания |
| :---: | :--- | :--- |
| **`REJECT`** | `REJECT_BAD_ZIP` | Повреждённый ZIP, path traversal (`..`, `/`, `\`), дубликат записи, симлинк, шифрование, недопустимый метод сжатия, превышение порога zip-bomb. |
| **`REJECT`** | `REJECT_WORKSPACE_ARCHIVE` | Отсутствует `package-meta.json` или `package_kind != "production"` (включая `.brn-workspace.zip`). |
| **`REJECT`** | `REJECT_MISSING_SOURCE_PDF` | Отсутствует `source.pdf`, невалидный заголовок `%PDF-`, legacy `compact`, либо (при выборе строгой опции `SD-05`) метод сжатия ≠ `STORE`. |
| **`REJECT`** | `REJECT_INTEGRITY_MISMATCH` | Нет `package-integrity.json`, self-hash, лишний/пропущенный файл в ZIP, несовпадение `sha256`/`size_bytes` или тройной сверки `source.pdf`. |
| **`REJECT`** | `REJECT_UNSUPPORTED_VERSION` | `pkg.MAJOR != abb.supportedMajor`, либо `abb_runtime_version < manifest.min_runtime_version`. |
| **`REJECT`** | `REJECT_WORKING_NOT_ALLOWED` | `production_readiness == "working"` без флага `--allow-working` (при утверждении `OD-06`), либо `"production"` при 0 блоков текста и 0% OCR. |
| **`REJECT`** | `REJECT_UNSUPPORTED_CAPABILITY` | В `capabilities[]` присутствует неизвестная текущей версии ABB возможность. |
| **`REJECT`** | `REJECT_CAPABILITY_MISMATCH` | Объявленная capability не подтверждена файлом (напр. `"search_fts5"` без валидной `search.db`), отсутствуют 4 обязательные `MIN`-capabilities или несовместима пара `package_variant × completeness_tier`. |
| **`REJECT`** | `REJECT_SCHEMA_INVALID` | Нарушение Draft 2020-12 схемы в строгом режиме или обязательных полей/типов в толерантном `MINOR`-режиме. |
| **`REJECT`** | `REJECT_MISSING_REQUIRED_FILE` | Отсутствует любой из обязательных файлов `MIN` (M0.2 ядро или 6 JSON-файлов `MIN`). |
| **`REJECT`** | `REJECT_TRUNCATED_TEXT` | `text_truncation_policy != "never_truncate"` или обнаружено искусственное усечение текста. |
| **`REJECT`** | `REJECT_DUPLICATE_OR_BROKEN_ID` | Дубли `node_id` / `reading_order`, битый `parent_node_id` / `toc.json → node_id` / `structure_ref.ref_id`, либо хрупкий ID `^p\d+_(b\|img)\d+$` в пакете `format_version >= 1.0.0`. |
| **`REJECT`** | `REJECT_INVALID_BBOX` | `x0 >= x1`, `y0 >= y1`, выход за `[0..1]`, неполный `page-map.json` (`!= page_count`), одновременные `media_box: null` и `crop_box: null`, `page_index` вне диапазона. |
| **`REJECT`** | `REJECT_STATUS_INVARIANT` | `CHECKED` без `(PROCESSED && confirmed && verified_at != null)` (`A2`), `CHECKED` при `auto_check.status == "failed"`, `LOST` с `EXTRACTION_ERROR`/`OCR_ERROR`/`RECONCILIATION_ORPHANED` (`A3`), `RECOGNIZED` с `rejected` или `!= PROCESSED`. |
| **`REJECT`** | `REJECT_RAW_TEXT_HASH_MISMATCH` | `raw_text_hash` не равен `SHA-256(UTF8(raw_text))` (`64-hex`) или не-`null` при `raw_text === null`. |
| **`REJECT`** | `REJECT_QUOTE_HASH_UNVERIFIABLE` / `REJECT_TEXT_ANCHOR_RANGE` / `REJECT_QUOTE_HASH_MISMATCH` | У `text_anchor` отсутствует `target_text_layer`, объявленный слой `null`/пуст (тихий fallback запрещён!), выход `[char_start, char_end)` за длину слоя, либо несовпадение `SHA-256` точного UTF-8 среза. |
| **`WARN`** | `WARN_MISSING_OPTIONAL_METADATA` | Отсутствуют ISBN, год, издательство, ББК/УДК (`null` / `[]`). Никогда не блокирует выпуск. |
| **`WARN`** | `WARN_WORKING_PACKAGE_ALLOWED` | Сборка `"working"` разрешена флагом `--allow-working` (выводится заметный баннер в приложении). |
| **`WARN`** | `WARN_NEWER_MINOR_FIELD` | Пропущено новое необязательное поле данных из `pkg.MINOR > abb.MINOR`. |
| **`WARN`** | `WARN_STATUS_CONTRADICTION` / `WARN_OCR_REQUIRED_PAGES` / `WARN_UNSTRUCTURED_SPECIAL_OBJECT` | `CHECKED` + `auto_check.warning`; страницы/блоки `OCR_REQUIRED` или `UNCERTAIN`; заглушки `parse_state: "absent"` в `minimal`. |
| **`WARN`** | `WARN_LEGACY_SEQUENTIAL_IDS` / `WARN_SOURCE_PDF_COMPRESSED` | Только при диагностическом импорте legacy M0.2; при выборе варианта `WARN` по `SD-05` — перепаковка `source.pdf` в `STORE` внутри APK. |
| **`INFO`** | `INFO_SEARCH_DB_ABSENT_LOCAL_INDEX_REQUIRED` | Пакет корректен без `search.db`; локальный FTS5-индекс строится из `book-source.json`. |

---

## 6. Единая архитектура `node_id` и навигации (BRN → ABB)

### 6.1. Разделение ролей

- **BRN (Станок № 1)** отвечает за первичное присвоение устойчивых `node_id`, их сквозное единство во всех файлах пакета (`toc`, `nodes`, `book-source`, `page-map`, `search.db`) и фиксацию переходов `old_id → new_id` при переиздании.
- **ABB (Станок № 2)** никогда не придумывает альтернативные ID для объектов книги; он сохраняет `node_id` как `PRIMARY KEY` в `book_content.db` и строит на нём навигацию (`BNE`), переходы `Reflow ⇄ PDF`, закладки, заметки и безопасное обновление книги поверх прежней версии.

### 6.2. Семь согласованных правил жизненного цикла `node_id`

*(Числовые пороги сопоставления носят статус **`PROVISIONAL / UNCALIBRATED`** до проверки на корпусе реальных книг; единый универсальный числовой порог `TPASS` не используется и не вводится.)*

1. **Детерминизм в `rev 1`:** ID формируется по формату `<prefix>_p<page4>_<hash8(entity_kind, page_index, quantized_bbox_3dp, structural_key)>` (`sec_`, `blk_`, `tbl_`, `frm_`, `fig_`, `sch_`). Порядковые `p{page}_b{idx}` запрещены.
2. **Устойчивость к правкам OCR и соседей:** правка опечаток внутри блока или добавление/удаление соседнего абзаца не сдвигает `node_id` остальных объектов страницы.
3. **Межстраничное сопоставление при `rev N → N+1` (`DEFERRED` для `Stage 2`, заложено в контракт):** последовательные сценарные правила **P1** (точный `raw_text_hash` + `IoU` или `IoU` + `structural_key`/`numbering_label`) → **P2** (`kind` + страница + `IoU` + `Jaccard`) → **P3** (`printed_page_label`/`toc_path` + высокий `Jaccard` + совместимый `bbox`; для формул/таблиц обязателен `numbering_label` или визуальный хеш кропа). Старый ID сохраняется только при однозначном победителе (`score_1 - score_2 >= 0.15`, `PROVISIONAL`).
4. **Разделение (`Split`: `1 → N`):** все `N >= 2` новых фрагментов получают **новые `node_id`** (`new_id_1 .. new_id_N`), в `id-aliases.json` (`FULL`) пишутся все `(old_id → new_id_i, reason: "split")`.
5. **Объединение (`Merge`: `N → 1`):** объединённый узел **обязательно получает строго НОВЫЙ `node_id`** (`new_id`), запрещено оставлять один из прежних `old_id` как доминирующий *(исправляет проход 4 в `18_` §5.1)*.
6. **Неоднозначность (`Ambiguity`):** при `score_1 - score_2 < 0.15` (`PROVISIONAL`), пересечении `M:N` или конфликте текста и геометрии автоматическое сохранение `old_id` **запрещено** — выдаётся новый ID со статусом `UNCERTAIN` и `human_verification.status: "needs_review"`.
7. **Защита закладок в ABB (`Room`):** каждая закладка/прогресс хранит многофакторный резервный якорь `{ node_id, source_pdf_sha256, page_index, printed_page_label, bbox, raw_text_hash, quote_hash, text_excerpt }`. При обновлении книги ABB **не переносит** закладку автоматически на спорных узлах (`split`, конфликт, неоднозначность) — показывает пользователю исходный ориентир и выбор.

### 6.3. Навигация на базе `page-map.json` и обработка пропусков

- **`page-map.json`** содержит плотный 0-based индекс физических страниц PDF (`0 .. page_count - 1`) и отдельный печатный номер `printed_page_label` (римские, пропуски, префиксы).
- Все координаты `region_anchor` заданы в едином пространстве `display_normalized_top_left` (уже после `crop_box` и `rotation_deg`), поэтому ABB проецирует `bbox` напрямую на отрендеренный в `PdfRenderer` битмап `(W_px, H_px)` и сверяет соотношение сторон с `(width_pt, height_pt)`.
- При отсутствии физической страницы в книге (`missing_page_gaps` / `continuity_break`) ABB **не синтезирует** недостающий текст и **не сшивает** два разорванных абзаца в один — выводит нейтральный системный разделитель с указанием пропущенных печатных номеров.
