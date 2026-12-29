# Снимок исследования BRN — коммит `e985fce`

- **Репозиторий:** `https://github.com/a50kv109/Book-Reconstruction-Navigator-BRN-`
- **Проверенный коммит:** `e985fce` — *`docs(roadmap): update conceptual requirements for BookPackage and source PDF in BRN architecture`*
- **Версия в `package.json`:** `0.1.0-m1.5` (`LICENSE`: `Apache-2.0`; в `KNOWN_LIMITATIONS.md` п. 8 отмечено ожидание выбора лицензии)
- **Дата проверки:** 2026-12-27

## Подтверждённые факты (на уровне исходного кода и схем)

1. **`schemas/bookpackage/` (6 файлов):** `manifest`, `classification`, `toc`, `nodes`, `relations`, `package-integrity` — все на Draft 2020-12 (`v1.0.0`); `relations.schema.json` **присутствует**, но с `additionalProperties: false` и без `evidence_anchor`. В `docs/02_BOOKPACKAGE/SCHEMA_ISSUES.md` зафиксированы `ISS-01..ISS-12`.
2. **`src/lib/bpkg/bpkgBuilder.ts`:**
   - записывает в `nodes.json` только `text_excerpt` длиной до **320 символов** (`slice(0, 320)`);
   - для таблиц сохраняет только `headers` и `row_count` (массив `rows` отбрасывается);
   - для формул сохраняет `raw_text.slice(0, 320)` и эвристический `latex_hint` (`buildSafeLatexHint` в `readerBuilder.ts`, лимит 140 символов, простая подстановка ~18 символов);
   - `relations.json` всегда пустой (`[]`);
   - копирует из `assets/` только файлы по маске `page_NNN_img_M.png` (обложка и кропы таблиц/формул не включаются);
   - не выгружает поля M1.4 (`role_tag`, `normalized_text`, `dehyphenation_edits`, `rotation`, `coverage`);
   - не заполняет `publisher`, `isbn`, `edition`, `year` (а `year` отсутствует в `manifest.schema.json`).
3. **`src/lib/bpkg/readerRecovery.ts`:** прямо подтверждает, что M0.2 содержит только выдержки, недостаточные для восстановления читалки без `source.pdf`.
4. **`src/lib/bpkg/searchIndexBuilder.ts`:** строит SQLite FTS5 `search.db` (`schema_version = "1.1.0"`, `tokenize = 'unicode61 remove_diacritics 0'`, `yo_folded`, `bm25`, исключение `running_header`/`page_number`, fallback `LIKE`).
5. **`src/lib/bpkg/safeZip.ts`:** `DEFAULT_ZIP_LIMITS` — `maxEntries: 512`, `maxSingleFileBytes: 64 MB`, `maxTotalUncompressedBytes: 128 MB`, `maxCompressionRatio: 100`.
6. **Порядковые ID:** `pdfExtractionEngine.ts` генерирует `p{page}_b{idx}` и `p{page}_img{idx}` (неустойчивы при переизвлечении/OCR).
7. **Отсутствие ББК/УДК и плановых `production_*` файлов:** 0 текстовых упоминаний `BBK`/`UDK`/`DDC`/`LCC`/`ББК`/`УДК` в `docs/`, `src/`, `schemas/`; 0 файлов/схем для `content/book-source.json`, `package-meta.json`, `provenance/source-mapping.json`, `assets/catalog.json`, `reports/readiness-report.json`.
8. **`android-runtime/` и `apk-builder/`:** содержат только `README.md`-заглушки.
