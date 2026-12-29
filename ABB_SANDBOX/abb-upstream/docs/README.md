# Комплект архитектурной документации: Android Book Builder (ABB)

**Статус комплекта:** `DRAFT / ARCHITECTURE PROPOSAL` (синхронизирован 2026-12-29; актуальный срез — см. [`../ABB_CURRENT_STATE_REPORT.md`](../ABB_CURRENT_STATE_REPORT.md) и [`../README.md`](../README.md))  
**Первичный аудит:** 2026-12-27 (BRN `e985fce`, ниже сохранён исторический вывод этого этапа)  
**Актуальная сверка (`ABB-0a.0`, 2026-12-28/29):** проверены `ABB main` (`63039837`), `BRN main` (`5bf3d79f`, Stage 1), `proposal/book-search-core-v1` (`18f2190b`) — см. [`./08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_FACTUAL_STATE_REPORT.md`](./08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_FACTUAL_STATE_REPORT.md) и [`./08_GAPS_AND_PROPOSALS/ABB_0A0/BRN_ABB_ARCHITECTURAL_PRINCIPLES_V1.md`](./08_GAPS_AND_PROPOSALS/ABB_0A0/BRN_ABB_ARCHITECTURAL_PRINCIPLES_V1.md).

> **Важное уточнение текущего статуса:** производственный код станка ABB (Android/Kotlin/Compose, `verify-bpkg`, `Book IR`, `BNE`, FTS5, APK) по-прежнему **не создавался (`0` строк)**. В корневом `src/` размещён только интерактивный демонстрационный веб-прототип интерфейса **`ABB Reader UI Concept 2.1`** (`18/18` unit-тестов логики прототипа, без импорта `.bpkg`). Решения `ABB-D01..D10` утверждены владельцем; остальные вопросы `Gate 0..4` остаются `OPEN / PROPOSED`.

---

## Главный вывод исследования (Executive Verdict)

> **Достаточно ли текущего производственного материала BRN, чтобы ABB мог автоматически собирать полноценные, самостоятельные, автономно работающие Android-приложения конкретных книг?**

**НЕТ — в текущем состоянии (M1.4/M1.5 + замороженные схемы M0.2 v1.0.0) материала недостаточно.**

Проверка исходного кода BRN показала **три критических разрыва** между фактическим `.bpkg` и потребностями ABB:

1. **Потеря полного текста в `nodes.json` (`GAP-01`, Блокирующий):**  
   Реальный сборщик `src/lib/bpkg/bpkgBuilder.ts` (строки 142–159) записывает в `nodes.json` только обрезанное поле `text_excerpt` длиной до **320 символов** (`block.text.slice(0, 320)`). Полный текст книги в `nodes.json` отсутствует. Это прямо подтверждено и в `src/lib/bpkg/readerRecovery.ts`: *«M0.2 stores node excerpts, not enough full text to rebuild the complete Reader»*. Поисковая база `search.db` также не заменяет полноценную модель (она не содержит `body` для заголовков, не хранит `heading.level`, `list_item`/`numbered_item` структуру, сетку таблиц и `role_tag` колонтитулов).
2. **Неполные структуры таблиц, формул и отсутствие плановых расширений `production_*` (`GAP-02`..`GAP-04`, Высокий):**  
   - Для таблиц `bpkgBuilder.ts` сохраняет только `headers` и `row_count`, отбрасывая массив строк `rows` (ячейки).  
   - Для формул сохраняется `raw_text.slice(0, 320)` и эвристическая строка `latex_hint` (ограниченная 140 символами и простой подстановкой символов Unicode в `buildSafeLatexHint`).  
   - Плановая структура **`Production BookPackage` (`production_full` / `production_lite`)**, описанная в `docs/05_VERIFICATION/BRN_ARCHITECTURE_ALIGNMENT_AND_REVISED_ROADMAP.md` (файлы `package-meta.json`, `passport/metadata.json`, `content/book-source.json`, `content/book.md`, `provenance/sources.json`, `provenance/source-mapping.json`, `assets/catalog.json`, `reports/readiness-report.json`), **существует пока только как текстовая спецификация** — ни JSON-схем, ни кода генерации этих файлов в репозитории BRN нет.
3. **Потеря M1.4-разметки, метаданных доверия и обложки (`GAP-05`..`GAP-08`, Средний/Высокий):**  
   - `bpkgBuilder.ts` не выгружает в `nodes.json` поля M1.4 (`role_tag` для колонтитулов/номеров страниц, `normalized_text`, `dehyphenation_edits`, `rotation`, `coverage`).  
   - Статусы `reliability_status` (`RECOGNIZED`/`CHECKED`/`RECONSTRUCTED`/`UNCERTAIN`/`LOST`), `processing_state`, `auto_check` и `human_verification` из утверждённых владельцем решений A2–A3 в `.bpkg` пока не передаются.  
   - Изображение обложки (`cover_path`) не включается в ZIP (`bpkgBuilder.ts` копирует только `page_NNN_img_M.png`).  
   - `relations.json` всегда пустой (`[]`).  
   - Последовательные `node_id` (`p{page}_b{idx}`) нестабильны при переизвлечении/OCR, что угрожает сохранности закладок пользователя при пересборке APK.

**При этом стратегический фундамент BRN спроектирован верно.** На уровне *концепции* целевой `Production BookPackage` (`package_profile: "extended"`, с обязательным `source.pdf`, `content/book-source.json`, `passport/metadata.json`, `provenance/source-mapping.json`, `assets/catalog.json` и `reports/readiness-report.json`) **покрывает ~90% потребностей автономного чтения ABB**, если в нём будут формализованы и реализованыJSON-схемы для содержимого (`book-source.json`), таблиц, формул, порядка чтения, стабильных ID и `package-meta.json`.

---

## Содержание комплекта документации

| № | Файл | Содержание |
| :-: | :--- | :--- |
| 01 | [`01_PROJECT_CONCEPT.md`](./01_CONCEPT/01_PROJECT_CONCEPT.md) | Концепция проекта, производственная цепочка, аудит реального статуса BRN |
| 02 | [`02_MACHINE_ARCHITECTURE.md`](./02_ARCHITECTURE/02_MACHINE_ARCHITECTURE.md) | Архитектура станка ABB, границы ответственности, запреты дублирования |
| 03 | [`03_INPUT_CONTRACT_BPKG.md`](./03_BOOKPACKAGE_CONTRACT/03_INPUT_CONTRACT_BPKG.md) | Входной контракт `.bpkg` (3 категории требований, профили и ограничения) |
| 04 | [`04_INTERNAL_BOOK_MODEL.md`](./02_ARCHITECTURE/04_INTERNAL_BOOK_MODEL.md) | Внутренняя модель цифровой книги (IR) и изоляция пользовательских данных |
| 05 | [`05_ANDROID_APP_SPEC.md`](./05_ANDROID_APPLICATION/05_ANDROID_APP_SPEC.md) | Функциональная спецификация Android-приложения, автономность и анализ ИИ |
| 05a | [`ABB_ADAPTIVE_READER_DESIGN_SYSTEM.md`](./05_ANDROID_APPLICATION/ABB_ADAPTIVE_READER_DESIGN_SYSTEM.md) | **`ABB-D10` / `PROPOSED`** Адаптивная дизайн-система (`Concept 2.1`: 3 класса экранов, правило 3 открытий, `PROP-11`, `ABB-D11-Proposal`) |
| 06 | [`06_BUILD_PIPELINE_ARCHITECTURE.md`](./06_BUILD_PIPELINE/06_BUILD_PIPELINE_ARCHITECTURE.md) | Архитектура производственного конвейера ABB (9 стадий), ошибки, отчёты |
| 07 | [`07_TECH_STACK_COMPARISON.md`](./02_ARCHITECTURE/07_TECH_STACK_COMPARISON.md) | Сравнение технологий (Kotlin+Compose, Flutter, RN/WebView) и обоснование |
| 08 | [`08_TEMPLATE_AND_MULTI_APP_MODEL.md`](./02_ARCHITECTURE/08_TEMPLATE_AND_MULTI_APP_MODEL.md) | Модель шаблонов, массовой сборки, версионирования и воспроизводимости |
| 09 | [`09_BRN_TO_ABB_COMPATIBILITY_MATRIX.md`](./07_COMPATIBILITY/09_BRN_TO_ABB_COMPATIBILITY_MATRIX.md) | Полная матрица совместимости BRN → ABB по каждой функции |
| 10 | [`10_BRN_GAPS_AND_PROPOSALS.md`](./08_GAPS_AND_PROPOSALS/10_BRN_GAPS_AND_PROPOSALS.md) | Выявленные пробелы BRN (GAP-01..GAP-15), связь с ISS-01..ISS-12 и вопросы владельцу |
| 11 | [`11_IMPLEMENTATION_ROADMAP.md`](./09_ROADMAP/11_IMPLEMENTATION_ROADMAP.md) | Поэтапная дорожная карта реализации ABB и зависимости от BRN |
| 12 | [`12_ACCEPTANCE_CRITERIA.md`](./09_ROADMAP/12_ACCEPTANCE_CRITERIA.md) | Измеримые критерии приёмки станка ABB и генерируемых APK |
| 13 | [`13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md`](./03_BOOKPACKAGE_CONTRACT/13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md) | Спецификация обязательного содержимого единого `.bpkg` (14 групп, 3 уровня комплектности) |
| 14 | [`14_BOOK_CLASSIFICATION_AND_PROFILING.md`](./04_BOOK_CLASSIFICATION/14_BOOK_CLASSIFICATION_AND_PROFILING.md) | Система классификации и профилирования книжных изданий (тип, область, ББК/УДК) |
| 15 | [`15_ARCHITECTURAL_CONTINUITY_AUDIT.md`](./08_GAPS_AND_PROPOSALS/15_ARCHITECTURAL_CONTINUITY_AUDIT.md) | Аудит преемственности (BOOK-NAV V5/V6/FR2, DRAWING-NAV, DN Classic) и новые `GAP-16..GAP-21` |
| 16 | [`16_PRODUCTION_CONTRACT_VALIDATION.md`](./03_BOOKPACKAGE_CONTRACT/16_PRODUCTION_CONTRACT_VALIDATION.md) | Проверка производственного контракта `.bpkg` (10 групп, матрица ответственности BRN/ABB) |
| 17 | [`17_PRODUCTION_BOOKPACKAGE_SPECIFICATION_V1.md`](./03_BOOKPACKAGE_CONTRACT/17_PRODUCTION_BOOKPACKAGE_SPECIFICATION_V1.md) | Проект нормативной спецификации `Production BookPackage` v1.0 (`DRAFT rev. 2`, схемы в `schemas/production-bpkg-v1.0.0-draft/`) |
| 18 | [`18_SPECIFICATION_CONSISTENCY_REVIEW.md`](./03_BOOKPACKAGE_CONTRACT/18_SPECIFICATION_CONSISTENCY_REVIEW.md) | Целевая проверка согласованности док. 17 и 13 схем, тесты `T1..T9`, `TC-01..TC-24`, многоязычность ABB |
| 19 | [`19_BRN_PRODUCTION_PACKAGE_REQUIREMENTS.md`](./03_BOOKPACKAGE_CONTRACT/19_BRN_PRODUCTION_PACKAGE_REQUIREMENTS.md) | Технические требования к производственному ZIP-пакету BRN → ABB (`DRAFT`, ТЗ для первого станка) |
| — | [`ABB_0A0/`](./08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_FACTUAL_STATE_REPORT.md) | **`FOR OWNER REVIEW`** Пакет сверки `ABB-0a.0` (6 документов: отчёт, матрица BRN↔ABB, опросник `Gate 0`, чертёж `MIN`, консолидация E1/Ванина, принципы `BRN–ABB v1.0`) |
| — | [`DECISIONS_LOG.md`](./10_DECISIONS/DECISIONS_LOG.md) | Журнал решений (раздельно: утверждённые решения владельца `ABB-D01..D10`, `A1–A9`, ожидающие `OD-01..OD-07`, предложения) |

---

## Легенда статусов (принцип честной инженерии)

Во всём комплекте используются строгие раздельные метки:

- **`IMPLEMENTED` / `VERIFIED`** — подтверждено чтением исходного кода / JSON-схем / тестов в репозитории BRN (`e985fce`).
- **`DOCUMENTED_NOT_IMPLEMENTED`** — подробно описано в документации BRN (например, `production_full`/`production_lite`), но отсутствует в коде и `schemas/`.
- **`PLANNED`** — запланировано в дорожной карте BRN (`android-runtime/`, `apk-builder/`, M2–M4, Этапы 0–5), реализации нет.
- **`NEEDS_CLARIFICATION`** — не определено однозначно или требует решения владельца проекта.
