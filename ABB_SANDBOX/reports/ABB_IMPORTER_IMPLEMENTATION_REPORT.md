# ABB Importer Implementation Report — Stage 1

Все модули размещены строго внутри `ABB_SANDBOX/abb-integration/src/` без модификации рабочего кода ABB или BRN.

## 1. Реализованные модули

| Файл | Назначение |
| --- | --- |
| `types.ts` | Типы `DiagnosticItem`, `AbbReliabilityStatus`, `AbbBookIR`, `CompoundBookmark`, `BookmarkResolution`, `StageOutcome`, `ImportResult`. |
| `zipReader.ts` | Строгий Safe ZIP reader/writer без сторонних зависимостей (path traversal, дубликаты, шифрование, CRC32, `STORE`/`DEFLATE`, сверка LFH vs CD). |
| `statusMapper.ts` | Точный 6-статусный маппер `human_verification` (`REJECTED` строго отдельно от `UNCERTAIN`, запрет авто-`CONFIRMED`). |
| `schemaValidator.ts` | Загрузка 7 схем `BPKG v1.0.0` в `Ajv2020({ strict: true, allErrors: true })`, SemVer MAJOR/MINOR политика, `extractExtensions()` для `x_*`. |
| `crossRefValidator.ts` | Верификация контейнера (`source.pdf` `STORE`, `package-integrity.json`) и всех 8 правил межфайловой целостности контракта. |
| `bookIrBuilder.ts` | Конвертер валидированного пакета в `AbbBookIR` (`effectiveText`, `printedPageLabel`, 7 групп метрик, `cover`, `toc` с авто-подстановкой `pageIndex`, `extensions`). |
| `searchAdapter.ts` | Read-only SQLite FTS5 `v1.2.0` адаптер через `node:sqlite` (проверка `metadata`, `COUNT(documents) === COUNT(search_fts)`, проверка сиротских `node_id`, BM25, точные фразы) + честный `LOCAL_FALLBACK`. |
| `readerModelAdapter.ts` | Преобразование `AbbBookIR` → `ReaderModel`, составные закладки (`createCompoundBookmark`/`resolveBookmark`) и позиция чтения (`createReadingPosition`/`resolveReadingPosition`). |
| `importer.ts` | Оркестратор 9 стадий импорта с явными флагами `StageOutcome` и полным массивом `diagnostics[]`. |
| `prepareFixtures.ts` | 4-правильное обновление сырых пакетов BRN Stage 1 до `BPKG v1.0.0` + генерация 16 синтетических негативных/граничных `.bpkg`. |
| `cli.ts` | CLI-раннер: импортирует `.bpkg`, печатает JSON-сводку и экспортирует `reader-preview/book-ir-preview.json` + 7 PNG-ассетов. |
| `stage1.test.ts` | 11 групп автотестов (`node:test`). |

## 2. Проверка компиляции

- `tsc -p ABB_SANDBOX/abb-integration/tsconfig.json --noEmit`: **PASS (0 ошибок)**.
- Внешних runtime-зависимостей минимум: только `ajv` и `ajv-formats`; ZIP и SQLite работают на встроенных API Node.js `v22.24.0` (`node:zlib`, `node:crypto`, `node:sqlite`).

## 3. Что НЕ реализовывалось (сознательное ограничение песочницы)

- Код BRN `searchIndexBuilder.ts` не патчился — 3 известных дефекта (ASCII-апостроф, регистрозависимость кириллического SQLite `LIKE`, перекрёстный апостроф `'` vs `’`) честно воспроизводятся и фиксируются автотестом №10.
- Настоящий Android Builder (Kotlin / Compose / Gradle / `.apk`) не создавался — его нет в ABB Stage 1.
- Рабочий код `ABB Reader UI Concept 2.1` (`/src/prototype/*`) не редактировался.
