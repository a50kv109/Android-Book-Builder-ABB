# ABB BPKG v1.0.0 Import Design — Stage 1

**Контракт:** `BPKG_V1_0_0_PROPOSAL` (из BRN `03def74a`, 7 JSON Schema Draft 2020-12)  
**Статус контракта:** `PROPOSED / FOR OWNER REVIEW` (Correction Round 1)

## 1. Конвейер импорта (9 строгих стадий)

1. **`zip` (`zipReader.ts`)** — собственный нуль-зависимый строгий Safe ZIP reader:
   - проверка EOCD, CD, LFH, совпадения имён LFH vs CD;
   - запрет шифрования, дубликатов имён, `..`, `.`, `\`, абсолютных путей (`/`, `C:`), NUL-байтов;
   - поддержка только `STORE (0)` и `DEFLATE (8)`, строгая сверка CRC32 и `uncompressedSize`.
2. **`integrity` (`crossRefValidator.ts`)** — проверка контейнера:
   - обязательный неизменяемый `source.pdf` строго методом **`STORE (0)`**;
   - обязательный `package-integrity.json` (`algorithm: "sha256"`, без self-hash), сверка SHA-256 и `size_bytes` каждого файла в архиве, запрет нулевых SHA-256 заглушек.
3. **Разбор 6 обязательных JSON** (`package-meta.json`, `content/book-source.json`, `navigation/page-map.json`, `passport/metadata.json`, `provenance/sources.json`, `reports/readiness-report.json`).
4. **`semver` (`schemaValidator.ts`)** — политика SemVer MAJOR/MINOR:
   - `MAJOR !== 1` или нестроковый/отсутствующий `schema_version` → `UNSUPPORTED_CONTRACT_VERSION` (`ERROR`);
   - расхождение `MAJOR` между файлами → `INCONSISTENT_SCHEMA_VERSION` (`ERROR`);
   - `1.x.y` при `x > 0` → `COMPAT_MINOR_FORWARD` (`WARNING`) и игнор неизвестных опциональных non-`x_*` полей (кроме запрещённых `A6`).
5. **`schema` (`schemaValidator.ts`)** — `Ajv2020({ strict: true, allErrors: true })` + `ajv-formats` по всем 6 производственным схемам и `common.defs.schema.json`.
   - Применяется рекурсивный запрет **`A6`** (`overall_percent`, `overall_score`, `readiness_percent`, `total_score`, `quality_percent`) в `reports/readiness-report.json`, включая `metrics.*` и `x_*`.
6. **`cross_ref` (`crossRefValidator.ts`)** — все 8 правил ссылочной целостности контракта:
   - согласованность `book_id` и `source_pdf_sha256` между всеми файлами (включая `manifest.json`, если есть);
   - соответствие `source.pdf` записи `primary_original` (`primary_source_id`) по SHA-256 и размеру;
   - согласованность `production_readiness` между `package-meta.json` и `readiness-report.json`;
   - уникальность `node_id`, строго возрастающий `reading_order`, валидность `page_index`, `raw_text_hash`;
   - валидность `bbox` (`x1 > x0 && y1 > y0`), диапазонов `text_anchor` и `quote_hash`;
   - наличие файлов `figure_summary.asset_path` и `passport.cover.asset_path`;
   - двусторонняя согласованность `page-map.pages[].node_ids` ↔ `blocks[].page_index`;
   - соответствие `search_db_included` фактическому наличию `search.db`.
   - Дополнительно: предупреждение (не фатал) `TOC_NODE_ID_FALLBACK_PAGE` для битых ссылок в `toc_navigation`.
7. **`book_ir` (`bookIrBuilder.ts`)** — построение `AbbBookIR` без выдумывания данных.
8. **`search_db` (`searchAdapter.ts`)** — read-only подключение `search.db` (SQLite FTS5 `v1.2.0`) через `node:sqlite`, либо честный `LOCAL_FALLBACK` при отсутствии `search.db` (`OD-03`) или ошибке валидации.
9. **`reader` (`readerModelAdapter.ts`)** — построение `ReaderModel`, совместимого с архитектурой 7 экранов `ABB Reader UI Concept 2.1`.

## 2. Пояснение 4 минимальных преобразований BRN Stage 1 → BPKG v1.0.0

Сырой выход BRN `03def74a` ещё использует черновые имена Stage 1 и честно отклоняется строгими схемами `BPKG v1.0.0`. Для проверки реальной 24-страничной книги в `prepareFixtures.ts` применены строго 4 правила без добавления выдуманных данных:

1. `format_version` → `schema_version` во всех 6 производственных JSON.
2. `anchors[].kind`: `page|region|text` → `page_anchor|region_anchor|text_anchor`.
3. Добавление `missing_fields_policy: "preserve_null_never_fabricate"` в `passport/metadata.json` и `primary_source_id` в `provenance/sources.json` (копируется из `sources[].source_id` роли `primary_original`).
4. Удаление избыточного `human_verification_enum` из `package-meta.json`.
5. Пересчёт `package-integrity.json` и `STORE` для `source.pdf`, `search.db`, PNG-ассетов.

## 3. Политика `node_id` и составных закладок

`node_id` трактуется как непрозрачный идентификатор (ABB никогда не парсит номер страницы или тип блока из строки `p0_b0`). Закладки и позиция чтения сохраняются как составные объекты: `bookId + sourcePdfSha256 + packageRevision + nodeId + pageIndex + printedPageLabel + bbox + rawTextHash`.
