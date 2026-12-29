# 01. Концепция проекта Android Book Builder (ABB)

## 1. Место ABB в единой производственной системе цифровых книг

ABB является **станком № 2** в двухступенчатой производственной линии:

```text
  [СЫРЬЁ]                     [СТАНОК № 1: BRN]                  [СТАНДАРТНЫЙ ПРОДУКТ]            [СТАНОК № 2: ABB]               [ГОТОВОЕ ИЗДЕЛИЕ]
PDF / сканы /       ┌───────────────────────────────┐      ┌───────────────────────────┐      ┌───────────────────────────┐      ┌────────────────────┐
несколько копий ──▶ │ Book Reconstruction Navigator │ ───▶ │ Production BookPackage    │ ───▶ │ Android Book Builder      │ ───▶ │ Book_A.apk / .aab  │
одной книги         │ OCR, структура, привязки,     │      │ (.bpkg, неизменяемый ZIP) │      │ Валидация, компиляция,    │      │ (автономное        │
                    │ паспорт, проверка, provenance │      │ + обязательный source.pdf │      │ шаблон + ресурсы + сборка │      │  Android-приложение│
                    └───────────────────────────────┘      └───────────────────────────┘      └───────────────────────────┘      │  конкретной книги) │
                                                                        │                                                           └────────────────────┘
                                                                        ├──▶ [Будущий EPUB Builder]
                                                                        ├──▶ [Будущий Web Book Builder]
                                                                        └──▶ [Будущий Knowledge / AI Builder]
```

**Фундаментальный инвариант производственной линии:**
- **Станок № 1 (BRN)** отвечает за *содержание и достоверность*: извлечение текста, OCR, реконструкцию структуры, извлечение графики/таблиц/формул, привязку к страницам и областям `source.pdf`, паспорт реконструкции, учёт происхождения (`provenance`) и проверку человеком.
- **Станок № 2 (ABB)** отвечает за *упаковку в исполняемое мобильное приложение*: проверку комплектности и целостности `.bpkg`, преобразование стандартизированных данных во внутреннюю модель приложения, сборку шаблона `Universal Android Runtime` с индивидуальными ресурсами книги, верификацию APK и выпуск отчёта о сборке.
- **ABB НЕ читает** внутренние каталоги, очереди заданий, JSONL-логи, `storage/` или `.brn-workspace.zip` станка BRN. Единственный контракт между станками — **Production BookPackage (`.bpkg`)** и его версионированная спецификация.

---

## 2. Независимость от первого станка (заменяемость)

Поскольку ABB зависит только от стандартизированного `.bpkg`:
1. В будущем BRN может быть заменён или дополнен любым другим инструментом, способным выпускать валидный `.bpkg`.
2. Один и тот же архивный `.bpkg` позволяет пересобрать Android-приложение под новую версию `Universal Android Runtime` без повторного OCR, повторного разбора PDF и без повторных вызовов нейросетей.
3. Оригинальный PDF (`source.pdf`), включённый в `.bpkg`, всегда остаётся **первичным источником истины**; цифровая реконструкция — производное представление.

---

## 3. Честный аудит фактического состояния станка № 1 (BRN, коммит `e985fce`)

> **Важно:** репозиторий BRN доступен и изучен полностью (документация, JSON-схемы и исходный код `src/`). Ниже приведено строгое разделение между **фактически реализованным** и **задокументированным/запланированным**.

| Компонент / артефакт BRN | Фактический статус в `e985fce` | Подтверждение в репозитории |
| :--- | :---: | :--- |
| **Спецификация BookPackage M0.2 (6 JSON-схем)** | `IMPLEMENTED` *(с 12 открытыми замечаниями)* | `schemas/bookpackage/{manifest,classification,toc,nodes,relations,package-integrity}.schema.json`; открытые `ISS-01..ISS-12` в `docs/02_BOOKPACKAGE/SCHEMA_ISSUES.md` |
| **Замечание по `relations.schema.json`** | `IMPLEMENTED` *(расхождение с M0.1)* | Файл присутствует (вопреки старым аудитам), но имеет `additionalProperties: false` и не включает опциональное поле `evidence_anchor` из M0.1 |
| **Валидатор BookPackage (`bookPackageValidator.ts`)** | `IMPLEMENTED` *(строже схем M0.2)* | Реализует проверки, ещё не внесённые в замороженные схемы: `STRICT_RELATIVE_PATH_RE`, `language ∈ languages`, RFC 3339 `date-time`, уровни 1 и 2 |
| **Сборщик и верификатор `.bpkg` (`bpkgBuilder.ts`, `bpkgReader.ts`, `safeZip.ts`)** | `IMPLEMENTED` *(ограничен M0.2 `compact`/`full`/`extended`)* | Собирает ZIP в памяти (`DEFAULT_ZIP_LIMITS`: 512 записей, 64 МБ на файл, 128 МБ суммарно, ratio 100), хранит `source.pdf`/`search.db`/`.png` методом `STORE`, валидирует SHA-256 без self-hash |
| **Поисковый индекс `search.db` (SQLite FTS5)** | `IMPLEMENTED` | `searchIndexBuilder.ts`, `schema_version = "1.1.0"`, `tokenize = 'unicode61 remove_diacritics 0'`, свёртка `ё→е`, взвешенный `bm25`, исключение колонтитулов; fallback `LIKE` для формул |
| **Оригинальный `source.pdf` в профилях `full` / `extended`** | `IMPLEMENTED` | Включается без изменений в `full`/`extended`; в `compact` отсутствует (при сохранении `source_pdf_sha256`) |
| **Полный текст книги внутри `.bpkg`** | **`NOT IMPLEMENTED`** | `bpkgBuilder.ts` пишет только `text_excerpt` (обрезка до **320 символов**). Это подтверждено в `src/lib/bpkg/readerRecovery.ts` |
| **Структура таблиц (`rows`) внутри `.bpkg`** | **`NOT IMPLEMENTED`** | В `readerBuilder.ts` строки `ReaderTableRow[]` есть во внутреннем состоянии, но `bpkgBuilder.ts` сохраняет только `headers` и `row_count` |
| **Качественное представление формул (LaTeX/MathML)** | **`PARTIAL` / эвристика** | `buildSafeLatexHint` в `readerBuilder.ts` выполняет простую замену ~18 Unicode-символов (`·`, `×`, `²`, `Δ`…) для строк `≤ 140` символов без дробей/матриц/интегралов |
| **Извлечённые изображения (`assets/`)** | `IMPLEMENTED` *(ограниченно)* | `bpkgBuilder.ts` упаковывает только файлы по маске `page_NNN_img_M.png`; обложка (`cover.*`), кропы таблиц/формул/схем и `assets/catalog.json` **не упаковываются** |
| **Привязки к оригиналу (`anchors[]`)** | `IMPLEMENTED` | `page_anchor`, `region_anchor` (`normalized_bbox` `[0..1]` в display space с учётом `/Rotate`), `text_anchor` (`block_id`, `char_start`, `char_end`, `quote_hash`). `semantic_anchor` схемой поддерживается, но билдером не генерируется |
| **Статусы достоверности M0.2 (`verification_status`, `anchor_check`, `semantic_review`)** | `IMPLEMENTED` | Записываются в `nodes.json` (`verified`/`unverified`/`ambiguous`, `passed`/`failed`/`not_checked`, `heuristic`/`not_reviewed`) |
| **Новая система статусов A2–A3 (`reliability_status`, `processing_state`, `auto_check`, `human_verification`)** | `DOCUMENTED_NOT_IMPLEMENTED` | Утверждена владельцем в `BRN_ARCHITECTURE_ALIGNMENT_AND_REVISED_ROADMAP.md` (разд. 7, 15.1), в коде и схемах отсутствует |
| **Профили `production_full` и `production_lite` + `.brn-workspace.zip`** | `DOCUMENTED_NOT_IMPLEMENTED` | Утверждены концептуально (A1, A4, A7); файлов `package-meta.json`, `passport/metadata.json`, `content/book-source.json`, `content/book.md`, `provenance/*`, `reports/readiness-report.json` в коде и схемах **нет** |
| **Паспорт цифровой реконструкции (`passport/metadata.json`) и 7 групп метрик** | `DOCUMENTED_NOT_IMPLEMENTED` | Специфицирован JSON-макет (разд. 8.2, 9); в коде есть только внутренний `reconstructionReport.ts` (не экспортируется в `.bpkg`) |
| **Направленные отношения (`relations.json`)** | `PARTIAL` *(заглушка)* | Валидный файл всегда содержит пустой массив `[]` |
| **Внешние OCR-адаптеры (`OCRmyPDF + Tesseract`, `Docling`)** | `PLANNED` / `NOT TESTED` | Benchmark не завершён; `FACTORY_EXTERNAL_AI_ENABLED=false` |
| **Стабильные `node_id` между переизвлечениями (Node Reconciliation)** | `PLANNED` | Сейчас `pdfExtractionEngine.ts` генерирует порядковые `p{page}_b{idx}` и `p{page}_img{idx}` |
| **`Universal Android Runtime` (`android-runtime/`) и `APK Builder` (`apk-builder/`)** | `PLANNED` *(только README-заглушки)* | Директории содержат только `README.md` (~600–860 байт), кода нет |
| **Формат лицензии BRN** | `NEEDS_CLARIFICATION` | В корневом `LICENSE` и `package.json` указан `Apache-2.0`, но в `docs/06_VERIFICATION/KNOWN_LIMITATIONS.md` п. 8 всё ещё отмечено ожидание выбора владельца (`Apache-2.0` или `MIT`) |

---

## 4. Принятые решения владельца из BRN, напрямую влияющие на ABB

Из `docs/05_VERIFICATION/BRN_ARCHITECTURE_ALIGNMENT_AND_REVISED_ROADMAP.md` (разд. 15.1, решения **A1–A9**):

- **A1:** основной `source.pdf` обязателен в **каждом** `Production BookPackage` (включая `production_lite`). Legacy M0.2 `compact` без `source.pdf` не является производственным пакетом.
- **A2:** статус `CHECKED` (зелёный) означает **только** проверку человеком непосредственно по оригиналу. `auto_check` и `human_verification` хранятся раздельно.
- **A3:** статус `LOST` означает **только** подтверждённый дефект самого оригинала; технические ошибки получают `processing_state` и не смешиваются с `LOST`.
- **A4:** два расширения: **`.bpkg`** (`Production BookPackage` для ABB и других станков) и **`.brn-workspace.zip`** (внутренний сейв BRN, **отклоняется ABB**).
- **A6:** оценка готовности — **7 независимых групп метрик без единого взвешенного процента**.
- **A7:** в `production_full` фактически использованные дополнительные PDF включены в `provenance/sources/<copy_id>.pdf`; в `production_lite` физически могут отсутствовать, но реестр и SHA-256 обязательны.
