# ABB Stage 1.1 — Data Preservation Audit Report

**Скрипт аудита:** `ABB_SANDBOX/abb-integration/src/dataPreservationAudit.ts`  
**Дата:** 2026-12-29  
**Ограничение:** аудит выполнен на реальной 24-страничной книге `book_15d6c47d88431813` (версии с `search.db` и без него) и 4 граничных фикстурах (`human_verification_matrix`, `empty_arrays`, `nullable_fields`, `x_extensions`). Крупный 248-страничный пакет `book_5a1235f128f9df15` отсутствует и в этот аудит **не** входит.

## 1. Сравнение количества сущностей ДО и ПОСЛЕ импорта (`book_15d6c47d88431813`)

| Сущность | Raw BPKG v1.0.0 (`with_search`) | `AbbBookIR` | `ReaderModel` | Потери |
| --- | ---: | ---: | ---: | --- |
| Страницы (`pages`) | 24 | 24 | 24 | **0** |
| Блоки (`blocks`) | 283 | 283 | 283 | **0** |
| Уникальные `node_id` | 283 | 283 | 283 | **0** |
| Якоря `page_anchor` | 283 | 283 | — (не проекция UI) | **0 в BookIR** |
| Якоря `region_anchor` | 283 | 283 | 283 primary `bbox` | **0 в BookIR** |
| Якоря `text_anchor` | 276 | 276 | — (не проекция UI) | **0 в BookIR** |
| Корневые узлы `toc.json` | 11 | 11 | 11 | **0** |
| Плоское оглавление `toc_navigation` | 22 | 22 | 22 | **0** |
| Связи `relations.json` | 0 | 0 | 0 | **0** |
| Изображения `assets/*` | 7 | 7 | 7 | **0** |
| Поиск (`with_search` / `no_search`) | `237` (FTS5) / `—` | `searchDb` / `LOCAL_FALLBACK` | `237` (`SQLITE_FTS5`) / `282` (`LOCAL_FALLBACK`) | см. §3 |

## 2. Пополевая проверка содержимого (`integrityChecks`)

На всех 6 проверенных пакетах (`with_search`, `no_search`, `human_verification_matrix`, `empty_arrays`, `nullable_fields`, `x_extensions`):
- `rawTextMismatches`: **`0`**
- `hashMismatches`: **`0`**
- `pageIndexMismatches`: **`0`**
- `printedLabelMismatches`: **`0`**
- `bboxMismatches`: **`0`**
- `quoteHashMismatches`: **`0`**
- `readingOrderMismatches`: **`0`**
- `fabricatedNonNull` (выдуманный `normalized_text`): **`0`**
- `fabricatedBibNulls` (`publisher`, `year`, `edition`, `isbn`): **`[]`**
- `droppedBlockFields` (незнакомые/потерянные ключи внутри `blocks[]`): **`[]`**
- `xExtensions` (`x_extensions.bpkg`): **`raw: 3` → `preservedInBookIr: 3`** (**100% сохранено**)
- `statusCounts` (`human_verification_matrix.bpkg`): `CONFIRMED: 1`, `REJECTED: 1`, `LOST: 1`, `RECONSTRUCTED: 1`, `UNCERTAIN: 1`, `NOT_REVIEWED: 1` (на реальной 24-стр. книге: `UNCERTAIN: 18`, `NOT_REVIEWED: 265`, `CONFIRMED: 0`, `REJECTED: 0`)
- `bookmarkAndPositionChecks`: **`PASS`** на всех непустых пакетах (`EXACT_NODE`, `NODE_TEXT_CHANGED`, `FALLBACK_PAGE_ONLY`, восстановление позиции чтения).

## 3. Честно зафиксированные пропуски и отличия проекций

Несмотря на `0` потерь внутри самих блоков и якорей, аудит выявил **3 технических нюанса**, которые стоит закрыть до/во время Stage 2:

1. **5 корневых метаполей BPKG v1.0.0 не перенесены в `AbbBookIR`** (`omittedRootMetaInBookIr`):
   - `package-meta.json`: `created_at`, `quote_hash_policy`, `source_pdf_included`;
   - `content/book-source.json`: `text_truncation_policy`, `quote_hash_policy`.
   *(Сейчас доступны только из исходного ZIP-буфера, не из объекта `AbbBookIR`.)*
2. **Ожидаемое упрощение проекции `ReaderModel` (данные остаются в `AbbBookIR`):**
   - `ReaderModelBlock` отдаёт `effectiveText` как `text` (исходный `rawText`, `text_anchor[]`, вторичные `region_anchor[]`, `sourceBlockIds[]`, `parentNodeId`, `roleTag`, `language`, `dehyphenationCount`, `textDiffKind`, атрибуция `reviewer`/`reviewed_at`/`basis_source_id`/`note` и `x_*` хранятся в `AbbBookIR`, но не дублируются в `ReaderModel`).
   - Перед Stage 2 стоит решить, какие из них (например, `humanVerification.reviewer`/`note` и `rawText` для экрана сравнения) нужны самому React UI.
3. **Расхождение счётчика индексируемых документов поиска (`237` vs `282`):**
   - Встроенный `search.db` из BRN индексирует `237` документов (исключая служебные/неиндексируемые блоки).
   - `LOCAL_FALLBACK` (`no_search`) индексирует `282` блока (все блоки с непустым `effectiveText`).
   - На Stage 2 рекомендуется выровнять правило фильтрации `LOCAL_FALLBACK` с `searchIndexBuilder.ts`.
4. **Непарсящиеся legacy M0.2 зеркала в ZIP** (`classification.json`, `manifest.json`, `nodes.json`): намеренно игнорируются, так как заменены каноническими файлами `BPKG v1.0.0`.

## 4. Обратное поведение и граничные тесты

- Открытие с `search.db`: **PASS** (`SQLITE_FTS5`, 237 док.).
- Открытие без `search.db`: **PASS** (`LOCAL_FALLBACK`, `INFO` `SEARCH_DB_ABSENT_FALLBACK`).
- Отсутствие выдуманных метаданных: **PASS** (`0` подмен `null`).
- Сохранение `x_*`: **PASS** (`3/3` в `BookIR`).
- Сохранение `nullable`: **PASS**.
- Все 6 статусов достоверности (`REJECTED` ≠ `UNCERTAIN`): **PASS**.
- Составные закладки и позиция чтения: **PASS**.
- Регрессионный набор `stage1.test.ts`: **11/11 PASS**, `tsc --noEmit`: **0 ошибок**.
