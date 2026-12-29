# ABB End-to-End Test Report — Stage 1

**Команда запуска:**
- `ABB_SANDBOX/abb-integration/node_modules/.bin/tsx ABB_SANDBOX/abb-integration/src/prepareFixtures.ts`
- `ABB_SANDBOX/abb-integration/node_modules/.bin/tsc -p ABB_SANDBOX/abb-integration/tsconfig.json --noEmit`
- `ABB_SANDBOX/abb-integration/node_modules/.bin/tsx --test ABB_SANDBOX/abb-integration/src/stage1.test.ts`
- `ABB_SANDBOX/abb-integration/node_modules/.bin/tsx ABB_SANDBOX/abb-integration/src/cli.ts`

## 1. Итоговые цифры

- **`tsc --noEmit`:** PASS (0 ошибок).
- **`node:test`:** **11 / 11 PASS**, 0 FAIL, 0 SKIP (`~1.4s`).
- **Сгенерировано фикстур:** 18 (2 обновлённых реальных 24-стр. + 16 синтетических) + 2 сырых пакета BRN Stage 1 = **20 `.bpkg`**.
- **CLI импорт реальной книги (`book_15d6c47d88431813.v1_0_0_with_search.bpkg`):** `ok: true`, `diagnosticsCount: 0`, все 9 стадий `true` (кроме `searchFallbackReady: false`, т. к. подключён настоящий `search.db`).

## 2. Матрица реальных 24-страничных пакетов (`intro_mechanics_test_book.pdf`)

| Файл | Размер (байт) | SHA-256 | Результат |
| --- | ---: | --- | --- |
| `book_15d6c47d88431813.raw_brn_stage1.bpkg` | 9 577 322 | `7c7b598e71c3a8ae04699ba1e80d6385088aea29b9d54c4256d2e53d179adb58` | Честный `FAIL` по схемам `BPKG v1.0.0` (`format_version` vs `schema_version`) |
| `book_15d6c47d88431813.raw_brn_stage1_no_search.bpkg` | 9 253 596 | `63f2c72ed39a944477c607ec00fd76ea0cbef72e93b2767069c8d4ea83c32763` | Исходный сырой пакет без `search.db` |
| `book_15d6c47d88431813.v1_0_0_with_search.bpkg` | 9 577 609 | `ea7c574bd962452a9007f59468e2005c29fe02391493d5a3c0eefc8f34894a83` | **PASS (0 диагностик)**: 24 стр., 283 блока, 842 якоря, 11 root TOC, 7 PNG, `source.pdf` `STORE`, `search.db` `1.2.0` (237 док., BM25, фразовый поиск) |
| `book_15d6c47d88431813.v1_0_0_no_search.bpkg` | 9 253 884 | `1d30dab37ceb91543151e79ed2dadf1cc59a15f27a4991451cedf219ba9ae296` | **PASS** с `INFO` `SEARCH_DB_ABSENT_FALLBACK` → `LOCAL_FALLBACK` |

**Показатели реальной книги из `readiness-report.json`:** 16 `digital_text_pages`, 7 `mixed_pages`, 1 `corrupted_text_layer_pages` (`page_index=5`), 0 `scanned_pages`, 3 блока с предупреждением кодировки (`p5_b5`, `p5_b6`, `p5_b7`), 10 неоднозначных заголовков оглавления, `human_review`: 283 `not_reviewed`, 0 `confirmed`, 0 `rejected`, `ocr_engine_executed: false`.

## 3. Результаты 11 тестовых групп (`stage1.test.ts`)

1. Сырой BRN Stage 1 → честный отказ `UNSUPPORTED_CONTRACT_VERSION` + `SCHEMA_VALIDATION_ERROR` — **PASS**.
2. Реальная 24-стр. книга с `search.db` → полный цикл `BPKG → Book IR → SearchDB → ReaderModel`, запросы `"Ньютона"` (`FTS5`) и `"единицы измерения"` (`FTS5_PHRASE`) — **PASS**.
3. Реальная 24-стр. книга без `search.db` → `LOCAL_FALLBACK` (`OD-03`) — **PASS**.
4. Негативная безопасность ZIP (`../escape.txt`, дубликаты имён) — **PASS**.
5. Целостность контейнера (`bad_checksum.bpkg`, `missing_source_pdf.bpkg`, `deflate_source_pdf.bpkg`) — **PASS**.
6. SemVer и строгость схем (`major_v2.bpkg`, `inconsistent_schema_version.bpkg`, `minor_forward_1_2.bpkg` → `PASS` с `WARNING`, `unknown_non_x_field.bpkg`, `forbidden_overall_percent.bpkg` `A6`) — **PASS**.
7. Ссылочная целостность (`broken_refs.bpkg`, `bad_page_index.bpkg`, `invalid_node_id.bpkg`) — **PASS**.
8. Граничные случаи (`empty_arrays.bpkg`, `nullable_fields.bpkg`, `x_extensions.bpkg` round-trip) — **PASS**.
9. Матрица 6 статусов `human_verification` (`CONFIRMED`, `REJECTED` отдельно от `UNCERTAIN`, `LOST`, `RECONSTRUCTED`, `NOT_REVIEWED`; `confirmed` без атрибуции → `NOT_REVIEWED`) — **PASS**.
10. FTS5 RU/UK (`расчет`→`расчёт`, `рівняння`/`ґрунтовний`/`їжака`/`єдності` → `FTS5`) + честная фиксация 3 открытых дефектов нетронутого BRN `searchIndexBuilder.ts`:
    - `об'єкт` → `LIKE_FALLBACK` (вместо `FTS5`);
    - `Пам'ять` → `0` совпадений (регистрозависимость кириллического `LIKE` в SQLite);
    - `м'який` против `м’який` → `0` совпадений (перекрёстный апостроф).
    — **PASS**.
11. Составные закладки и позиция чтения (`EXACT_NODE`, `NODE_TEXT_CHANGED`, `FALLBACK_PAGE_ONLY`) — **PASS**.

## 4. Что НЕ тестировалось

- **248-страничный пакет `book_5a1235f128f9df15` отсутствует** в репозиториях и контейнере — сквозной прогон на нём **не выполнялся**.
- Сборка/запуск на реальном Android-устройстве или эмуляторе — **невозможна** (Android-слоя нет).
- Встраивание импортёра в рабочий React UI (`/src/App.tsx`) — намеренно отложено ради изоляции Stage 1.
