# ABB Book IR Mapping — Stage 1

Документ фиксирует точное отображение `BPKG v1.0.0` → `AbbBookIR` → `ReaderModel`, реализованное в `ABB_SANDBOX/abb-integration/src/bookIrBuilder.ts`, `statusMapper.ts` и `readerModelAdapter.ts`.

## 1. Общие поля книги и источника

| Поле BPKG v1.0.0 | Поле `AbbBookIR` | Примечание |
| --- | --- | --- |
| `package-meta.schema_version` | `contractVersion` | `"1.0.0"` (или `1.x.y` с `WARNING`) |
| `package-meta.book_id` | `bookId` | Неизменный ID книги |
| `package-meta.package_revision` | `packageRevision` | Используется в составных закладках |
| `package-meta.package_kind / package_variant / completeness_tier / production_readiness` | одноимённые camelCase поля | Сохраняются без агрегирования в единый процент (`A6`) |
| `source.pdf` | `sourcePdf.{archivePath, sha256, sizeBytes, pageCount, zipMethod}` | Первичный источник истины (`zipMethod === 0`) |
| `passport/metadata.json` | `passport.*` | `subtitle`, `publisher`, `year`, `edition`, `isbn` сохраняются как `null` при отсутствии |
| `passport.cover` | `passport.cover` | Состояние `ORIGINAL_COVER` / `NO_COVER` / `GENERATED_COVER` без подмены |
| `passport.missing_fields_policy` | `passport.missingFieldsPolicy` | `"preserve_null_never_fabricate"` |
| `provenance/sources.json` | `sources[]`, `primarySourceId` | Происхождение оригинала |
| `reports/readiness-report.json` | `readiness.metrics` | 7 типизированных независимых групп метрик |
| `relations.json` | `relations[]`, `relationsFormat` | В текущей книге `m02_array`, `[]` |
| `toc.json` + `page-map.toc_navigation` | `toc[]` + `tocNavigationFlat[]` | Если в `toc.json` нет `page_index`, он подставляется по `blockPageById.get(node_id)` |
| `assets/*` | `assetPaths[]` | Сортированный список встроенных PNG-ассетов |
| `^x_[a-z0-9_]+$` во всех 6 JSON и блоках/якорях | `extensions.*` | Round-trip сохранение расширений |

## 2. Маппинг блоков (`content/book-source.json → BookIrBlock`)

- `effectiveText = normalizedText ?? rawText` (вычисляется адаптером, без потери исходного `rawText` и `rawTextHash`).
- `printed_page_label` — каноническое имя (везде `printedPageLabel: string | null`).
- `anchors[]`: сохраняются `page_anchor`, `region_anchor` (`bbox: { x0, y0, x1, y1 }`, `coordinateSpace`), `text_anchor` (`sourceBlockId`, `charStart`, `charEnd`, `quoteHash`, `quoteHashAlgorithm`, `segmentIndex`).
- `tableSummary`, `formulaSummary`, `figureSummary` — переносятся без искажений.

## 3. Матрица 6 статусов достоверности (`statusMapper.ts`, `AUD-10`)

Порядок приоритета сверху вниз:

| Вход (`processing_state`, `human_verification`) | `AbbReliabilityStatus` | `includeInDefaultReading` | Отображение в Reader |
| --- | --- | --- | --- |
| `confirmed` + `processed` + `reviewer` + `reviewed_at` | **`CONFIRMED`** | `true` | Подтверждено человеком |
| `rejected` | **`REJECTED`** | **`false`** | Отклонено (строго отдельно от `UNCERTAIN`) |
| `confirmed_lost` + `reviewer` + `reviewed_at` | **`LOST`** | `true` | Утрачено в оригинале |
| `reconstructed` | **`RECONSTRUCTED`** | `true` | Восстановлено |
| `uncertain` ИЛИ `ocr_required`/`partial`/`failed`/`not_processed` | **`UNCERTAIN`** | `true` | Неопределённо |
| всё остальное (`not_reviewed`, `confirmed` без атрибуции) | **`NOT_REVIEWED`** | `true` | Не проверялось человеком |

- Автоматические проверки (`auto_check.geometry = "passed"`) **никогда** не повышают блок до `CONFIRMED`.
- `confirmed` без `reviewer` и `reviewed_at` не принимается как `CONFIRMED` и откатывается к `NOT_REVIEWED`.
- `REJECTED` **никогда** не схлопывается в `UNCERTAIN` и исключается из чтения по умолчанию.

## 4. Составные закладки и позиция чтения

- `createCompoundBookmark` и `createReadingPosition` привязывают состояние к `bookId`, `sourcePdfSha256`, `packageRevision`, `nodeId`, `pageIndex`, `printedPageLabel`, `bbox`, `rawTextHash`.
- `resolveBookmark` возвращает `EXACT_NODE` (совпадение `nodeId` и `rawTextHash`), `NODE_TEXT_CHANGED` (совпал `nodeId`, изменился `rawTextHash`) или `FALLBACK_PAGE_ONLY` (узел исчез в новой ревизии пакета, переход на сохранённый `pageIndex` с предупреждением).
