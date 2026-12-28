# ABB Input Package Specification — Входной стандарт полуфабриката `.bpkg`

> **Статус документа:** `PROPOSED — INPUT STANDARD SPECIFICATION`  
> **Дата:** 2026-12-28  
> **Назначение:** определяет **что должно поступать на вход станка № 2 (ABB)**, какие обязательные и опциональные элементы требуются от производителя (человека, BRN или другого агента) и где проходит граница между **техническим браком упаковки** и **допустимой неполнотой книги**.  
> **Привязка к решениям:** опирается на утверждённые решения `G0-01` (`ABB-D06`), `G0-02` (`ABB-D07`), `G0-03` (`ABB-D08`), инварианты `A1–A9` и каталог состава [`13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md`](./docs/03_BOOKPACKAGE_CONTRACT/13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md).  
> **Важно:** этот документ **не изменяет** внешние JSON Schema [`schemas/production-bpkg-v1.0.0-draft/`](./schemas/production-bpkg-v1.0.0-draft/) и не подменяет нерешённые пункты `Gate 0`; все открытые расхождения явно отмечены как `OPEN`.

---

## 1. Назначение входного полуфабриката

ABB не является OCR-сканером и не реконструирует книги «из голого PDF». ABB принимает **подготовленный книжный полуфабрикат `.bpkg`** (ZIP-контейнер производственного класса) и превращает его в самостоятельное оффлайн-приложение одной книги.

Поскольку ABB выступает также **контролёром качества входа** (`Gate 0 / Preflight`), входной пакет должен быть:
1. **Самодостаточным** — содержать неизменяемый оригинал `source.pdf`, полный цифровой текст и карту привязки страниц без скрытой зависимости от внешней рабочей среды BRN (`.brn-workspace.zip` запрещён на входе).
2. **Проверяемым** — сопровождаться контрольными суммами (`package-integrity.json`), паспортом происхождения и отчётом готовности.
3. **Честным к дефектам** — не скрывать физические лакуны (`missing_page_gaps`), нераспознанные листы (`OCR_REQUIRED`), локальные восстановления (`RECONSTRUCTED`) и неуверенные места (`UNCERTAIN`).

---

## 2. Допустимые и запрещённые типы входных пакетов

| Класс входа | Что это | Допуск в ABB |
| :--- | :--- | :--- |
| **Производственный `.bpkg`** (`package_kind: "production"`, уровни `minimal`, `full`, `extended`) | Законченный полуфабрикат для выпуска приложения книги | **Допускается** при прохождении предполётной проверки и условий `G0-03` |
| **`minimal` с полным текстом, оглавлением и `source.pdf`** | Базовый комплект для честного чтения, поиска и сверки с PDF | **Допускается** (таблицы/формулы без расширений честно отсылают к `source.pdf`) |
| **Частично неполная или повреждённая книга (`G0-02`)** | В оригинале утрачены страницы/главы или часть листов плохо читается, но контейнер технически валиден | **Допускается** при соблюдении правил честной маркировки (`G0-01`, `G0-02`) и порога согласия (`G0-03`: `> 80%` или `<= 80%` с явным согласием) |
| **Рабочий сейв `.brn-workspace.zip` (`workspace_archive`)** | Внутренний рабочий архив станка № 1 | **Жёсткий отказ** |
| **Устаревший M0.2 `compact` без `source.pdf` или обрезанный (`text_excerpt <= 320`)** | Не содержит оригинала и полного текста | **Жёсткий отказ** (нарушение `A1` и `GAP-01`) |
| **Голый `.pdf` файл без `.bpkg`** | Исходник до станка № 1 | **Не является входом ABB** — сначала должен быть обработан до `.bpkg` (вручную по гайду или через BRN/агента) |

---

## 3. Обязательный и опциональный состав входного пакета

Основан на [`13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md`](./docs/03_BOOKPACKAGE_CONTRACT/13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md) и текущих черновых схемах `Draft rev. 2`:

### 3.1. Обязательное ядро (`minimal` — требуется всегда)
1. **Неизменяемый первоисточник `source.pdf`** в корне архива, упакованный методом `STORE` *(политика реакции на `DEFLATE` — **`OPEN: G0-07`**)*.
2. **Манифесты и целостность в корне:**
   - `package-meta.json` — идентификация пакета, тип `production`, уровень комплектности и список объявленных возможностей `capabilities[]`;
   - `manifest.json` — техпаспорт контейнера, `book_id`, `source_pdf_sha256`, `page_count`, `languages[]`, версии схем;
   - `classification.json` — профиль книги;
   - `toc.json` — иерархическое оглавление;
   - `nodes.json` — индекс узлов и привязок M0.2;
   - `relations.json` — направленные связи (в `minimal` допустим пустой массив `[]`, см. **`OPEN: G0-10`**);
   - `package-integrity.json` — SHA-256 и размеры всех файлов архива (без self-hash).
3. **Полный цифровой текст:**
   - `content/book-source.json` — полный необрезанный текст в порядке чтения (`reading_order`), роли блоков (`role_tag`), иерархия, статусы достоверности `A2/A3` и привязки `anchors[]` к страницам и областям `source.pdf`. *(Вопрос о `normalized_text` vs `effective_text` и `raw_text_hash` — см. §4.)*
4. **Навигационная карта страниц:**
   - `navigation/page-map.json` — отображение 0-based `page_index` ↔ `printed_page_label`, размеры страниц, `rotation_deg`, `coverage_class` и `node_ids[]`.
5. **Происхождение, библиография и отчёт качества:**
   - Паспорт книги (`passport/metadata.json` либо `metadata/metadata.json` — **`OPEN: G0-11`**);
   - `provenance/sources.json` — реестр исходного `source.pdf` и задействованных доп. копий (`A7`);
   - `reports/readiness-report.json` — 7 независимых групп метрик (`A6`), предупреждения потребителю и данные для оценки допуска (`G0-03`).

### 3.2. Опциональные и расширенные слои (`full` / `extended`, объявляются через `capabilities[]`)
- `search.db` (SQLite FTS5, `STORE`, корень либо `search/search.db` — **`OPEN: G0-06, G0-11`**). По предлагаемому `G0-06` Вариант В индекс `search.db` опционален: при отсутствии ABB индексирует `content/book-source.json` самостоятельно.
- `assets/catalog.json`, `assets/cover.<png|webp>`, `assets/images/*`, `assets/tables/*`, `assets/formulas/*` (`STORE`) — оригинальная обложка (при наличии в книге), иллюстрации и визуальные кропы.
- `structures/tables.json`, `structures/formulas.json` — структурированные таблицы и формулы.
- `provenance/source-mapping.json`, `navigation/id-aliases.json` — поэлементная трассировка и карта переименования `node_id` между версиями пакета.
- Расширенные слои (`extended`): `content/book.md`, `provenance/corrections-summary.jsonl`, `provenance/sources/*.pdf`, `reports/quality-report.json`, опциональные диагностические отчёты `reports/pqa-report.json` (**`OPEN: G0-12`**) и маркеры `x_brn_continuity_break` / `x_brn_ai_proposals` (**`OPEN: G0-13`**).

---

## 4. Открытые расхождения контракта (`OPEN` — без домысливания полей)

До закрытия `Gate 0` владельцем в спецификациях [`schemas/production-bpkg-v1.0.0-draft/`](./schemas/production-bpkg-v1.0.0-draft/) и [`ABB_BRN_CONTRACT_CONFLICT_MATRIX.md`](./docs/08_GAPS_AND_PROPOSALS/ABB_BRN_CONTRACT_CONFLICT_MATRIX.md) остаются незакрытыми следующие точки, которые входной стандарт **честно фиксирует как открытые**:

1. **`G0-01b` (`package_variant` vs `brn_variant_compat`)**: обязательность пары `package_variant × completeness_tier`.
2. **`G0-02b` (`production_readiness` vs `reconstruction_state`)**: разделение технического допуска пакета и потребности книги в OCR.
3. **`G0-04` (`raw_text_hash` + `target_text_layer`)**: добавление обязательного указания слоя на `text_anchor` и хеша исходного `raw_text`.
4. **`G0-05` (`structure_ref` vs `*_summary`)**: допустимость эвристик в ядре `minimal`.
5. **`G0-06` (`search.db` в `minimal`)**: обязательность файла в контракте vs переиндексация в ABB.
6. **`G0-07` (`source.pdf` не `STORE`)**: `REJECT` vs `WARN` + перепаковка.
7. **`G0-08` (`node_id` lifecycle)**: запрет порядковых `p{page}_b{idx}` и правило `merge -> new_id`.
8. **`G0-09` (`^x_*` во вложенных объектах + SemVer `MINOR`)**: допустимость вложенных расширений `x_brn_*`.
9. **`G0-10`, `G0-11`, `G0-12`, `G0-13`**: массив `relations.json`, пути `passport/` vs `metadata/` и `search.db`, статус `pqa-report.json` и `continuity_break` / `AI Quarantine`.
10. **`G0-03-Calib`**: числовая калибровка формулы оценки полноты (до калибровки расчёт обязан помечаться как предварительный и некалиброванный).

*(Полный перечень проверок при приёмке описан в [`ABB_PREFLIGHT_VALIDATION_SPEC.md`](./ABB_PREFLIGHT_VALIDATION_SPEC.md), а формат ответного отчёта — в [`ABB_INPUT_DIAGNOSTIC_REPORT.md`](./ABB_INPUT_DIAGNOSTIC_REPORT.md).)*
