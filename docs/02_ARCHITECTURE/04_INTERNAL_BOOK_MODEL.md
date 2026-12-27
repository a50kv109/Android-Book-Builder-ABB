# 04. Внутренняя модель цифровой книги (ABB Internal Representation)

## 1. Назначение внутренней модели (Book IR)

ABB **не заставляет** Android-приложение на каждом запуске разбирать сложные и разрозненные JSON-файлы `.bpkg` (`manifest`, `toc`, `nodes`, `relations`, `content/book-source.json`, `provenance/source-mapping.json`, `assets/catalog.json`, `passport/metadata.json`).

На этапе сборки ABB преобразует содержимое проверенного `.bpkg` в **единую неизменяемую (`Read-Only`) внутреннюю модель** — компактный пакет ресурсов для рантайма:

- `book_content.db` *(или бинарный/SQLite-контейнер с предвычисленным порядком чтения, иерархией, якорями и статусами)* — **строго Read-Only**.
- `search.db` — переносимый индекс SQLite FTS5 из `.bpkg` *(проверенный `PRAGMA quick_check`)* — **строго Read-Only**.
- `source.pdf` — неизменяемая побайтовая копия оригинала (`STORE`) — **строго Read-Only**.
- `assets/` — изображения, обложка, кропы таблиц/формул/схем — **строго Read-Only**.
- `passport.json` + `readiness.json` + `feature_flags.json` — компактные метаданные экрана «Паспорт» и конфигурации UI.

---

## 2. Строгое разделение четырёх информационных сущностей

В соответствии с фундаментальным требованием проекта, в памяти, БД и интерфейсе **никогда не смешиваются** четыре разных класса данных:

| № | Информационная сущность | Хранилище в APK | Доступ | Источник | Можно ли изменять? |
| :-: | :--- | :--- | :---: | :--- | :---: |
| **1** | **Исходное содержание книги (Primary Source)** | `source.pdf` (+ опц. `provenance/sources/*.pdf`) | `Read-Only` | Оригинальный скан/PDF из `.bpkg` | **Никогда** |
| **2** | **Реконструированный текст и структура (Derived Representation)** | `book_content.db` + `search.db` + `assets/` | `Read-Only` | BRN (из `content/book-source.json`, `nodes.json`, `toc.json`) | **Только пересборкой `.bpkg` → APK** |
| **3** | **Комментарии, закладки, заметки и позиция читателя (User Layer)** | Отдельная локальная БД `Room` (`user_data.db`) | `Read-Write` | Действия пользователя на устройстве | Да (CRUD + экспорт/резервная копия) |
| **4** | **Результаты анализа внешней нейросети (AI Annotation Layer)** | Отдельная таблица `ai_analyses` в `user_data.db` | `Read-Write` | Внешний провайдер ИИ по явному запросу пользователя | Да (удаление, пометка модели и даты) |

**Ключевой инвариант безопасности смысла:** результат ответа нейросети **никогда** не подменяет реконструированный текст, **никогда** не влияет на `reliability_status` фрагмента и **всегда** отображается в отдельном визуальном контейнере с указанием провайдера, модели, даты и пометки *«Внешний анализ ИИ — не является текстом книги»*.

---

## 3. Проектная логическая схема `Book IR` (архитектурный набросок, не код)

### 3.1. Главные сущности (`book_content.db` — `Read-Only`)

```text
BookMeta (1 запись)
  - book_id              : string   ("book_<sha16..64>")
  - source_pdf_sha256    : string   (64 hex)
  - bpkg_schema_version  : string   (SemVer)
  - bpkg_variant         : "production_full" | "production_lite" | "legacy_m02_full"
  - production_readiness : "production" | "working" | "unknown"
  - source_model_rev     : string?  (из планового Book Source Model)
  - title, authors[], publisher?, isbn?, edition?, page_count
  - primary_language, languages[]
  - ui_profile[]         (из classification.json)
  - cover_asset_path?
  - built_with_abb_ver, runtime_version

TocNode (дерево оглавления)
  - toc_order            : int
  - node_id              : string   (FK → ContentNode.node_id)
  - parent_toc_node_id   : string?
  - depth                : int      (0, 1, 2...)
  - title                : string
  - printed_page_label   : string?

ContentNode (единая таблица всех блоков в строгом порядке чтения)
  - order_index          : int      (UNIQUE, монотонная позиция чтения 0..N-1)
  - node_id              : string   (PRIMARY KEY, неизменённый ID из .bpkg)
  - parent_section_id    : string?  (для хлебных крошек и контекста ИИ)
  - canonical_type       : "book"|"part"|"chapter"|"section"|"subsection"|"text_block"
                           |"heading"|"paragraph"|"list_item"|"numbered_item"|"caption"
                           |"definition"|"term"|"figure"|"table"|"equation"|"scheme"
                           |"appendix"|"bibliography_entry"|"event"|"person"|"custom"
  - custom_type          : string?
  - role_tag             : "body" | "running_header" | "page_number" | "unknown"
  - heading_level        : int?     (1..6 для заголовков)
  - page_index           : int      (0-based индекс страницы в source.pdf)
  - printed_page_label   : string?
  - title                : string?
  - caption              : string?
  - raw_text             : string?  (исходный текст блока из оригинала, не обрезанный!)
  - effective_text       : string?  (актуальный реконструированный текст с учётом правок BRN)
  - content_payload_json : string?  (типизированная структура для table / equation / figure)
  - asset_path           : string?  (основное изображение или PNG-кроп)
  - verification_status  : "verified" | "unverified" | "ambiguous"      (M0.2)
  - anchor_check         : "passed" | "failed" | "not_checked"          (M0.2)
  - semantic_review      : "human_confirmed" | "llm_proposed" | "heuristic" | "not_reviewed"
  - reliability_status   : "RECOGNIZED" | "CHECKED" | "RECONSTRUCTED" | "UNCERTAIN" | "LOST" | "UNKNOWN"
  - processing_state     : "PROCESSED" | "NOT_PROCESSED" | "EXTRACTION_ERROR"
                           | "OCR_REQUIRED" | "OCR_ERROR" | "RECONCILIATION_ORPHANED" | "UNKNOWN"
  - auto_check_json      : string?  (изолированно от human_verification!)
  - human_verif_json     : string?  (origin, verified_by, verified_at, source_pdf_sha256, extraction_version)
  - provenance_json      : string?  (source_copy_id, extraction_method, engine, version)

NodeAnchor (0..M якорей на узел; без потери ни одного типа M0.2)
  - anchor_id            : int (PK)
  - node_id              : string (FK → ContentNode.node_id)
  - anchor_type          : "page_anchor" | "region_anchor" | "text_anchor" | "semantic_anchor"
  - page_index           : int?
  - printed_label        : string?
  - bbox_x0, bbox_y0, bbox_x1, bbox_y1 : real?  (нормализованные 0.0..1.0 в display space)
  - block_id             : string?
  - char_start, char_end : int?
  - quote_hash           : string?  (SHA-256 фрагмента, 16..64 hex)
  - target_node_id       : string?  (для semantic_anchor)
  - locator_hint         : string?

NodeRelation (из relations.json, если не пуст)
  - relation_id          : string (PK)
  - source_node_id       : string
  - target_node_id       : string
  - type                 : "references" | "defines" | "illustrates" | "contains"
  - verification_status  : "verified" | "unverified" | "ambiguous"
  - label                : string?

AssetEntry (из assets/catalog.json или каталога assets/)
  - asset_path           : string (PK)
  - asset_kind           : "figure" | "table_crop" | "formula_crop" | "diagram" | "cover" | "other"
  - sha256               : string
  - width, height        : int?
  - mime_type            : string
  - linked_node_id       : string?

PageInfo (метаданные страниц PDF для синхронизации и оверлеев)
  - page_index           : int (PK)
  - printed_page_label   : string?
  - rotation_deg         : int (0 | 90 | 180 | 270)
  - coverage_class       : "digital_text" | "scanned_page" | "corrupted_text_layer" | "mixed_page" | "unknown"
```

### 3.2. Изолированная пользовательская БД (`Room` / `user_data.db` — `Read-Write`)

```text
ReadingProgress (1 запись на книгу)
  - book_id              : string (PK)
  - active_mode          : "reflow" | "pdf"
  - last_node_id         : string?
  - last_page_index      : int
  - last_char_offset     : int
  - fallback_quote_hash  : string?   (резерв на случай смены node_id!)
  - updated_at           : int (epoch ms)

Bookmark
  - bookmark_id          : string (UUID, PK)
  - book_id              : string
  - node_id              : string?
  - page_index           : int
  - quote_hash           : string?   (резервная перепривязка при обновлении .bpkg)
  - title                : string
  - created_at           : int

UserNote (отдельная сущность — комментарии/выделения читателя)
  - note_id              : string (UUID, PK)
  - book_id              : string
  - node_id              : string?
  - page_index           : int
  - char_start, char_end : int?
  - selected_excerpt     : string?
  - note_text            : string
  - created_at, updated_at

AiAnalysisRecord (строго отделённая сущность — внешние ответы ИИ)
  - analysis_id          : string (UUID, PK)
  - book_id              : string
  - node_id              : string
  - source_page_index    : int
  - source_quote_hash    : string
  - provider_id          : string    (например, "gemini" | "openai" | "anthropic" | "local_ollama")
  - model_id             : string
  - prompt_kind          : "explain" | "summarize" | "translate" | "check_term" | "custom"
  - user_prompt          : string
  - response_text        : string    (НИКОГДА не копируется в ContentNode!)
  - disclaimer_tag       : "external_ai_generated"
  - created_at           : int

ReaderPreferences
  - font_family, font_size_sp, line_height, theme ("light"|"sepia"|"dark")
  - hide_running_headers : bool
  - show_reliability_badges : "always" | "warnings_only" | "hidden"
  - keep_screen_on       : bool
```

---

## 4. Обработка несоответствий при трансформации

1. **Консервативное отображение доверия (A2):** если в `.bpkg` есть только legacy M0.2 `verification_status: "verified"` без объекта `human_verification`, ABB **НЕ** присваивает `reliability_status = "CHECKED"`. Присваивается `"UNKNOWN"` или `"RECOGNIZED"` с примечанием о том, что источник подтверждения не зафиксирован.
2. **Устойчивость закладок к смене `node_id`:** поскольку в текущем BRN `node_id` формируется порядково (`p{page}_b{idx}`), в `Bookmark` и `ReadingProgress` всегда дублируется резервная пара `(page_index, quote_hash)`. При обновлении книги выполняется мягкое восстановление позиции: сначала поиск по `node_id`, затем по `(page_index, quote_hash)`, затем по `page_index`.
3. **Запрет скрытой потери данных:** каждое поле, не распознанное при переходе на новую схему `1.x`, сохраняется в `metadata`/игнорируется без падения (graceful degradation), но неизвестная *мажорная* версия `schema_version` (`2.x` при поддержке `1.x`) жёстко блокирует сборку.
