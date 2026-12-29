# Проект изменений `ABB Draft rev. 3` (`schemas/production-bpkg-v1.0.0-draft/` и сопутствующие доки)

> **Статус документа:** `PROPOSED — FOR OWNER REVIEW`  
> **Ограничение:** ни одна реальная JSON-схема в `schemas/production-bpkg-v1.0.0-draft/`, ни один код и ни один контракт BRN сейчас **не изменялись**. Документ фиксирует точный чертёж правок, которые будут выполнены в фазе **`ABB-0a`** строго после утверждения **Gate 0**.

---

## 1. Принцип минимальности: что меняем, а что НЕ трогаем

Чтобы не получить новый противоречивый комплект из 13 переписанных файлов:
- В **`ABB-0a`** меняются **только 7 JSON-схем уровня `MIN` и общих определений** (`common.defs` + 6 схем `MIN`), а также **5 сопутствующих текстовых мест в документации ABB**.
- **Замороженные схемы M0.2 v1.0.0** (BRN `schemas/bookpackage/*`) **не дублируются и не изменяются**.
- **Схемы уровня `FULL` и `EXT` не переписываются массово** в `ABB-0a` — они остаются в текущем предрелизном состоянии (`DEFERRED` к `ABB-3` / Stage 2 BRN), за исключением чёткой пометки статуса `relations-ext.schema.json` и фиксации правила `merge → new_id`.

---

## 2. Классификация всех схем каталога `schemas/production-bpkg-v1.0.0-draft/`

| Файл схемы | Уровень | Статус в `Draft rev. 3` (`ABB-0a`) | Обоснование |
| :--- | :---: | :---: | :--- |
| `common.defs.schema.json` | Общий | **ИЗМЕНЯЕТСЯ** | `textAnchor` (`Q3a`), `humanVerification.basis_source_id`, `statusEnvelope` (`A2/A3`), `^x_*` на вложенных `$defs`. |
| `package-meta.schema.json` | `MIN` | **ИЗМЕНЯЕТСЯ** | `package_variant` (`Q1`), `"toc"` и `"search_fts5"`, закрытые ключи `paths`, матрица `completeness_tier → capabilities`, `^x_*` в `producer`/`paths`. |
| `book-source.schema.json` | `MIN` | **ИЗМЕНЯЕТСЯ** | `raw_text_hash` (`Q3`), `caption` для `figure`/`blocks` (`Q4`), `^x_*` в `list_meta`/`dehyphenation_edits`/`structure_ref`. |
| `page-map.schema.json` | `MIN` | **ИЗМЕНЯЕТСЯ** | `media_box: pdfBox \| null` при инварианте «не оба `null` с `crop_box`» (честный `pdfjs-dist`). |
| `passport-metadata.schema.json` | `MIN` | **ИЗМЕНЯЕТСЯ** | Снятие `minItems: 1` у `publication_types`, `^x_*` на вложенных объектах (`bibliographic`, `other_identifiers`, `publication_types[]`, `reconstruction_passport`), `if/then` для `custom`. |
| `sources.schema.json` | `MIN` | **ИЗМЕНЯЕТСЯ** | Синхронизация метаданных/проверок `primary_source_id ∈ sources[]`; `^x_*` уже есть на корне и элементах. |
| `readiness-report.schema.json` | `MIN` | **ИЗМЕНЯЕТСЯ** | Новое поле `reconstruction_state` (`Q2`), `^x_*` на `metrics_groups`, `metricGroup` и `consumer_warnings[]`. |
| `tables.schema.json` | `FULL` | **НЕ ИЗМЕНЯЕТСЯ** *(в `ABB-0a`)* | Отложено до `ABB-3` / Этапа 2 BRN (в схеме уже есть `^x_*` на `tables[]` и `TableCell`). |
| `formulas.schema.json` | `FULL` | **НЕ ИЗМЕНЯЕТСЯ** *(в `ABB-0a`)* | Отложено до `ABB-3` / Этапа 2 BRN (в схеме уже есть `^x_*` на `formulas[]` и `variables[]`). |
| `assets-catalog.schema.json` | `FULL` | **НЕ ИЗМЕНЯЕТСЯ** *(в `ABB-0a`)* | Отложено до `ABB-3` / Этапа 2 BRN (`^x_*` уже присутствует). |
| `source-mapping.schema.json` | `FULL` | **НЕ ИЗМЕНЯЕТСЯ** *(в `ABB-0a`)* | Отложено до `ABB-3` / Этапа 2 BRN *(перед `ABB-3` добавить `^x_*` на `source`, `flow[]`, `state_history[]`)*. |
| `id-aliases.schema.json` | `FULL` (`rev>1`) | **ТОЛЬКО ЗАМЕТКА / `DEFERRED`** | Не используется в `MIN rev 1`; при обновлении к `ABB-3`/`ABB-4` добавить правило `merge → strictly new_id` и запрет циклов. |
| `relations-ext.schema.json` | `EXT` | **ПЕРЕВОД В `DEFERRED`** | Снятие конфликта с M0.2 `relations.json` (`D-06` / `SD-04`); целевой путь при реализации `EXT` — `content/relations-ext.json`. |

---

## 3. Точный состав правок по 7 изменяемым схемам

### 3.1. `common.defs.schema.json`
- **Новые поля:**
  - В `$defs.textAnchor`: обязательный `target_text_layer` (`enum: ["raw_text", "effective_text"]`, без `default`), `quote_hash_algorithm` (`const: "sha256_exact_utf8"` или `enum` в `^sha256`), опциональные `source_block_id` (`$ref: nodeId` | `null`), `segment_index` (`integer >= 0`), `printed_page_label` (`string | null`).
  - В `$defs.humanVerification`: опциональное `basis_source_id` (`oneOf: [nodeId, null]`) для соблюдения `A7`.
- **Изменение `required`:** в `textAnchor` -> `["kind", "target_text_layer", "quote_hash"]`.
- **Усиление `$defs.statusEnvelope` (`A2` / `A3`):**
  - При `reliability_status: "CHECKED"` → запрет `auto_check.status: "failed"` (дополнительно к уже существующим `PROCESSED`, `confirmed`, `verified_at != null`).
  - При `reliability_status: "RECOGNIZED"` → обязательный `processing_state: "PROCESSED"` и `human_verification.status: { not: { const: "rejected" } }`.
- **Добавление `patternProperties: { "^x_[a-z0-9_]+$": {} }`:** уже есть на `*Anchor`, `autoCheck`, `humanVerification`, `statusEnvelope` *(проверить и сохранить везде без пробелов)*.

### 3.2. `package-meta.schema.json`
- **Новые и удаляемые поля (при утверждении `G0-01b` / `Q1`, вопрос `OPEN`):**
  - При утверждении варианта (А): добавить обязательное поле **`package_variant`**: `{ "type": "string", "enum": ["production_lite", "production_full"] }` и удалить `brn_variant_compat`.
  - В корне добавить ограничение совместимых пар `allOf` / `if-then`: `package_variant == "production_lite"` ⇒ `completeness_tier == "minimal"`; `package_variant == "production_full"` ⇒ `completeness_tier ∈ ["full", "extended"]`.
  - При утверждении варианта (Б): оставить только `completeness_tier`, а вариант BRN оставить в `brn_variant_compat` или исключить.
  - Зарезервировать в `paths` опциональный ключ `"pqa_report"` *(только при утверждении `G0-12` / `PQA-OD-01`)*.
- **Изменения `enum` / `required`:**
  - `required` дополнить `"package_variant"` (и `"paths"` как `RECOMMENDED` или обязательный — уточнить при сборке `MIN`).
  - В `capabilities`: обязательные для всех — `["source_pdf", "full_text", "toc", "page_map"]`; при `completeness_tier == "full"` добавить `if/then` на `"assets_catalog"`, `"provenance_mapping"`; `"search_fts5"` строго опционален.
- **Добавление `patternProperties: { "^x_[a-z0-9_]+$": {} }`:** добавить в `paths` *(уже есть в корне и `producer`)*.

### 3.3. `book-source.schema.json`
- **Новые поля на элементе `blocks[]`:**
  - `raw_text_hash`: `{ "oneOf": [{ "$ref": "common.defs.schema.json#/$defs/sha256" }, { "type": "null" }] }` (`D-04`; инвариант соответствия `raw_text` проверяется валидатором).
  - `caption`: `{ "type": ["string", "null"] }` (чтобы `figure` и объекты в `minimal` не теряли подпись).
  - Поддержка аудита малых восстановлений (`G0-01` / `RECONSTRUCTED`): элементы `dehyphenation_edits[]` и структурные восстановления должны содержать `raw_slice` (или `raw_value`), `restored_value`, ссылку на координаты в PDF (`anchors[]` или `char_start/char_end` на слое с известным `bbox`), `basis` / причину восстановления.
  - Категорический запрет на генерацию отсутствующих страниц/абзацев нейросетью (`G0-01`): пропуски и утраты оформляются честно через `StatusEnvelope` (`LOST`), `missing_page_gaps` и `continuity_break` (в `v1.0` под `x_brn_continuity_break`).
- **Проверка `structure_ref`:** сохранить `entry_present` + `parse_state` + nullable `file` (уже исправлено в `rev. 2`).
- **Добавление `patternProperties: { "^x_[a-z0-9_]+$": {} }`:** добавить внутрь `list_meta` и элементов `dehyphenation_edits[]` *(в корне, `blocks[]` и `structure_ref` уже есть)*.

### 3.4. `page-map.schema.json`
- **Изменение `nullable`:**
  - `pages[].media_box`: `{ "oneOf": [{ "$ref": "common.defs.schema.json#/$defs/pdfBox" }, { "type": "null" }] }`.
  - Добавить схему-инвариант `not` (на уровне элемента `pages[]`): запретить одновременное `media_box: null` **и** `crop_box: null` (чтобы минимум один размерный прямоугольник PDF всегда был задан).

### 3.5. `passport-metadata.schema.json`
- **Изменение `required` / ограничений:**
  - В `publication_types`: **удалить `"minItems": 1`** (допускается `[]` без выдуманного `"unknown"`). *Опционально оставить `"unknown"` в enum для редких старых импортов или убрать — рекомендуется оставить пустой `[]` как норму.*
  - Добавить `if/then` для `publication_types[]` и `subject_domains[]`: если `value == "custom"`, требовать непустой `custom_label`.
- **Добавление `patternProperties: { "^x_[a-z0-9_]+$": {} }`:** добавить в `bibliographic`, `other_identifiers[]`, `publication_types[]` *(в корне, `subject_domains[]`, `bibliographic_classifications[]` и `reconstruction_passport` уже есть)*.

### 3.6. `sources.schema.json`
- **Уточнение:** добавить/проверить правило согласованности `primary_source_id` с `source_id` той записи, где `role == "primary_pdf"`, `file_path == "source.pdf"`, `embedded == true` (кросс-ссылка проверяется также в `verify-bpkg`).

### 3.7. `readiness-report.schema.json`
- **Новое поле:**
  - `reconstruction_state`: `{ "type": "string", "enum": ["complete", "partial_ocr_required", "ocr_required", "incomplete"] }` (`G0-02b` / `Q2`, вопрос `OPEN`; техническая схема отражения утверждённого владельцем принципа сохранения книги `G0-02` о неблокировании сборки из-за неполноты/дефектов).
- **Добавление `patternProperties: { "^x_[a-z0-9_]+$": {} }`:** добавить в `metrics_groups`, `$defs.metricGroup` и элементы `consumer_warnings[]`.

---

## 4. Сопутствующие обновления документации ABB (в фазе `ABB-0a`)

1. **`docs/03_BOOKPACKAGE_CONTRACT/17_PRODUCTION_BOOKPACKAGE_SPECIFICATION_V1.md`:**
   - Исправить опечатку §4.2 (стр. 314): заменить «от нормализованного фрагмента» на точный UTF-8 срез слоя `target_text_layer` (`raw_text` | `effective_text`, `D-04`, `Q3/Q3a`).
   - Синхронизировать §2.1 (`package_variant`, `paths`), §2.8 (`raw_text_hash`, `caption`), §2.11 (`media_box: pdfBox | null`), §2.14 (`publication_types: []`), §2.19 (`reconstruction_state`), §3.1 (`p{page}_b{idx}` → `REJECT` для `v1.0+`), §8 (`search.db` FTS5 `v1.1.0`), §9.4 (сквозной `^x_*`).
2. **`docs/03_BOOKPACKAGE_CONTRACT/18_SPECIFICATION_CONSISTENCY_REVIEW.md`:**
   - В §5.1 проход 4 убрать оговорку про «сохранить доминирующий `old_id` при политике BRN» — зафиксировать строго новый `new_id` при `merge` (`N → 1`).
3. **`docs/03_BOOKPACKAGE_CONTRACT/19_BRN_PRODUCTION_PACKAGE_REQUIREMENTS.md`:**
   - Обновить статус базового ориентира с `e985fce` на синхронизированный `Stage 1` и отразить решения `Gate 0`.
4. **`docs/05_ANDROID_APPLICATION/05_ANDROID_APP_SPEC.md` (стр. 51):**
   - Привести отображение `RECONSTRUCTED` в соответствие с утверждённым решением владельца `G0-01` (`ABB-D06`): убрать неутверждённый «Синий» цвет шрифта, утвердить мягкое фоновое выделение маркером (светло-салатовый/лаймовый оттенок) с сохранением контраста и читаемости текста без конфликта с 4 статусными цветами `A2/A3`/`PQA`; зафиксировать поведение по тапу на маркер (всплывающее окно с вырезкой оригинального PDF, пояснением основания восстановления и кнопкой мгновенного перехода к месту в PDF).
5. **Перенос согласованных consumer-спеков из `BRN/ABB_SANDBOX/doc_proposals/abb/` в `docs/03_BOOKPACKAGE_CONTRACT/`:**
   - `BRN_BPKG_CONSUMER_SPEC.md`, `BPKG_IMPORT_VALIDATION.md`, `BPKG_SCHEMA_VERSIONING.md` (с пометкой актуальной версии `Draft rev. 3`), а также обновление устаревших ссылок на BRN `e985fce` в `README.md`, `01_`, `09_`, `16_`.

---

## 5. Версионирование и правила перехода (`Draft rev. 3 → Stable 1.0.0`)

1. **Предрелизный статус (`Draft rev. 3`):** до прохождения приёмки `format_version` и `schema_version` сохраняют значение `"1.0.0"` в тестовом каталоге `schemas/production-bpkg-v1.0.0-draft/` с пометкой `DRAFT rev. 3`. Несовместимые правки между `rev. 2` и `rev. 3` не требуют смены `MAJOR` до первой заморозки `1.0.0`.
2. **Точка заморозки `v1.0.0`:** происходит **после** синхронизации `BRN Stage 1` и прохождения `0` ошибок `Ajv2020` / `verify-bpkg` на обоих эталонных `.bpkg` BRN + синтетических фикстурах ABB (`ABB-0b`).
3. **Эволюция после заморозки `1.0.0`:**
   - Новые опциональные поля (напр. `continuity_break`, `ai_proposals` из `PQA`, `Typography Profile`) добавляются через **`MINOR` (`1.1.0`)** и принимаются старым ABB `1.0.x` по 3-режимному правилу SemVer.
   - Новая активная возможность в `capabilities[]` всегда требует поддержки на стороне ABB (`REJECT_UNSUPPORTED_CAPABILITY` при неизвестном токене).
   - Удаление/переименование обязательного поля или смена системы координат требует **`MAJOR` (`2.0.0`)**.
