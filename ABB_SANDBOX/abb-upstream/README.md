# Android Book Builder (ABB)

> **Статус репозитория:** `ARCHITECTURE LAB / DESIGN STAGE` — программная реализация и Android-приложение **намеренно не начаты**.  
> **Сводка синхронизации (2026-12-29):** [`ABB_CURRENT_STATE_REPORT.md`](./ABB_CURRENT_STATE_REPORT.md) · [`ABB_DOCUMENTATION_AUDIT.md`](./ABB_DOCUMENTATION_AUDIT.md) · [`ABB_ARCHITECTURE_BASELINE.md`](./ABB_ARCHITECTURE_BASELINE.md) · [`ABB_OPEN_QUESTIONS.md`](./ABB_OPEN_QUESTIONS.md) · [`ABB_NEXT_PHASE_ROADMAP.md`](./ABB_NEXT_PHASE_ROADMAP.md) · [`docs/08_GAPS_AND_PROPOSALS/ABB_0A0/BRN_ABB_ARCHITECTURAL_PRINCIPLES_V1.md`](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/BRN_ABB_ARCHITECTURAL_PRINCIPLES_V1.md).  
> **Режим видимости:** по `ABB-D05` рекомендован **Private** до утверждения архитектуры и контрактов владельцем проекта.  
> **Связанный станок № 1 (BRN):** [`a50kv109/Book-Reconstruction-Navigator-BRN-`](https://github.com/a50kv109/Book-Reconstruction-Navigator-BRN-) (первичный аудит кода: **`e985fce`**, синхронизационный аудит Stage 1: **`5bf3d79f`** — см. [`ABB_BRN_INTEGRATION_GAP_REPORT.md`](./ABB_BRN_INTEGRATION_GAP_REPORT.md)).

---

## 1. Что такое ABB

**Android Book Builder (ABB)** — второй специализированный производственный станок в единой линии выпуска цифровых книг. Его задача — принимать стандартизированный производственный пакет книги **`.bpkg` (`Production BookPackage`)** и автоматически превращать его в **самостоятельное, автономно работающее Android-приложение конкретной книги** (`Book_A.apk`, `Book_B.apk`, …).

ABB — **не универсальная «читалка»** и **не инструмент распознавания PDF**.

## 2. Почему создан второй станок

1. **Изоляция ответственности:** каждый станок выполняет свою технологическую операцию и не дублирует работу соседнего.
2. **Параллельное проектирование контракта:** проектирование ABB *до* завершения реализации BRN позволяет заранее выяснить, каких файлов, полей, структур и привязок не хватает в `.bpkg`, чтобы избежать дорогостоящей переделки первого станка.
3. **Масштабируемость:** на основе одного стандарта `.bpkg` в будущем могут работать и другие станки (`EPUB Builder`, `Web Book Builder`, `Knowledge / AI Builder`).

## 3. Как ABB связан с BRN

```text
Исходный PDF / сканы ──▶ [Станок № 1: BRN] ──▶ Production BookPackage (.bpkg) ──▶ [Станок № 2: ABB] ──▶ Book_X.apk
```

**Главный принцип:**
- **BRN** производит стандартизированный цифровой книжный пакет (OCR, структура, таблицы, формулы, привязки к оригиналу, библиография, классификация, паспорт и проверка человеком).
- **ABB** принимает этот пакет и производит самостоятельное Android-приложение конкретной книги.
- Оба станка независимы и взаимодействуют **исключительно через документированный производственный контракт `.bpkg`**. ABB запрещено обращаться к внутренним каталогам, базам, очередям или `.brn-workspace.zip` станка BRN.

## 4. Что BRN производит на выходе (проверенное состояние `e985fce`)

На проверенном коммите BRN `e985fce` фактически реализован выход `M0.2 v1.0.0` (`compact` / `full` / `extended`) со следующими файлами:
- `manifest.json`, `classification.json`, `toc.json`, `nodes.json`, `relations.json` (всегда `[]`), `package-integrity.json`;
- `search.db` (SQLite FTS5 `v1.1.0`, `unicode61`, свёртка `ё→е`);
- `source.pdf` (только в `full` и `extended`);
- `assets/page_NNN_img_M.png` (только извлечённые изображения страниц, без обложки и кропов таблиц/формул).

Расширенный `Production BookPackage` (`production_full` / `production_lite`) описан в дорожной карте BRN, но **пока не реализован** ни в `schemas/`, ни в коде.

## 5. Как ABB принимает и использует `.bpkg`

1. Проводит приёмную проверку безопасности ZIP, SHA-256 и схем (`Fail Closed`: `.brn-workspace.zip` и legacy `compact` без `source.pdf` **отклоняются**).
2. Проверяет комплектность по единому контракту с тремя уровнями (`minimal` / `full` / `extended`, **во всех обязателен `source.pdf`**).
3. Преобразует данные в неизменяемую (`Read-Only`) внутреннюю модель (`Book IR`), строго отделяя **4 сущности**: оригинал PDF / цифровую реконструкцию / данные читателя / ответы внешней нейросети.
4. Формирует профиль книги (тип издания, тематическая область, ББК/УДК и др.) и настраивает конфигурацию единого движка чтения.
5. Собирает автономный APK и формирует отчёт сборки + диагностический отчёт о недостающих данных для BRN.

## 6. Что уже исследовано

Полный комплект архитектурной документации (14 документов + журнал решений) размещён в [`docs/`](./docs/README.md):

| [`ABB_CURRENT_STATE_REPORT.md`](./ABB_CURRENT_STATE_REPORT.md) · [`ABB_DOCUMENTATION_AUDIT.md`](./ABB_DOCUMENTATION_AUDIT.md) | Фактическое состояние ABB (`Concept 2.1`, `18/18` тестов, `0` строк Android-кода), классификация положений и противоречия `C1–C11` (2026-12-29) |
| [`docs/08_GAPS_AND_PROPOSALS/ABB_0A0/`](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_FACTUAL_STATE_REPORT.md) | **Пакет сверки `ABB-0a.0` (6 документов, `FOR OWNER REVIEW`):** [факт](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_FACTUAL_STATE_REPORT.md), [матрица BRN↔ABB](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_CONTRACT_RECONCILIATION_MATRIX.md), [опросник Gate 0](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_OWNER_DECISION_BRIEF.md), [чертёж `MIN`](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_MIN_CONTRACT_BLUEPRINT.md), [опыт E1/Ванин](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_CHAT_EXPERIENCE_CONSOLIDATION.md), [принципы BRN–ABB v1.0](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/BRN_ABB_ARCHITECTURAL_PRINCIPLES_V1.md) |
| [`ABB_DECISION_REGISTER.md`](./ABB_DECISION_REGISTER.md) · [`ABB_OPEN_QUESTIONS.md`](./ABB_OPEN_QUESTIONS.md) | Сводный реестр утверждённых решений (`ABB-D01..D10`, `G0-01..G0-03`) и очередь открытых вопросов `Gate 0..4` |
| [`ABB_ARCHITECTURE_BASELINE.md`](./ABB_ARCHITECTURE_BASELINE.md) · [`ABB_NEXT_PHASE_ROADMAP.md`](./ABB_NEXT_PHASE_ROADMAP.md) | Согласованная базовая архитектура (9 направлений) и дорожная карта `Gate 0 → ABB-0..ABB-5` |
| [`ABB_BOOK_SEARCH_INTEGRATION_REVIEW.md`](./ABB_BOOK_SEARCH_INTEGRATION_REVIEW.md) | Разбор предложения `Book Search Core v1.0` (`proposal/book-search-core-v1`, `18f2190b`, **рекомендация**) и границы поиска v1 |
| [`ABB_G0_03_*`](./ABB_G0_03_PRODUCTION_ADMISSION_AND_QUALITY_MODEL_PROPOSAL.md) · [`GOOGLE_AI_STUDIO_*`](./GOOGLE_AI_STUDIO_ANDROID_BUILDER_FEASIBILITY_REPORT.md) | Предложение калибровки к `G0-03` и исследование применимости Google AI Studio Android Builder |
| [`ABB_BRN_INTEGRATION_GAP_REPORT.md`](./ABB_BRN_INTEGRATION_GAP_REPORT.md) · [`ABB_NEXT_PHASE_PROPOSAL.md`](./ABB_NEXT_PHASE_PROPOSAL.md) | Аудит BRN Stage 1 (`5bf3d79f`, ранее зафиксированные в `ABB_SANDBOX` `19 240` ошибок со схемами `rev. 2`) и исходный план фаз |
| [`docs/01_CONCEPT/`](./docs/01_CONCEPT/01_PROJECT_CONCEPT.md) | Концепция проекта, границы, исторический аудит BRN (`e985fce`) |
| [`docs/02_ARCHITECTURE/`](./docs/02_ARCHITECTURE/02_MACHINE_ARCHITECTURE.md) | Архитектура станка, внутренняя модель `Book IR`, сравнение стеков, модель шаблонов |
| [`docs/03_BOOKPACKAGE_CONTRACT/`](./docs/03_BOOKPACKAGE_CONTRACT/13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md) | Входной контракт `.bpkg`, спецификация `V1` (`rev. 2`), аудит согласованности `18_` и требования `19_` |
| [`docs/04_BOOK_CLASSIFICATION/`](./docs/04_BOOK_CLASSIFICATION/14_BOOK_CLASSIFICATION_AND_PROFILING.md) | **Классификация и профилирование изданий** (тип, область, ББК/УДК на реальном примере) |
| [`docs/05_ANDROID_APPLICATION/`](./docs/05_ANDROID_APPLICATION/05_ANDROID_APP_SPEC.md) | Спецификация Android-приложения (`05_`) и адаптивная дизайн-система [`ABB_ADAPTIVE_READER_DESIGN_SYSTEM.md`](./docs/05_ANDROID_APPLICATION/ABB_ADAPTIVE_READER_DESIGN_SYSTEM.md) (`ABB-D10` / `UI-Adaptive-01b` / `ABB-D11-Proposal`) |
| [`ABB_INPUT_PACKAGE_SPECIFICATION.md`](./ABB_INPUT_PACKAGE_SPECIFICATION.md) · [`ABB_HUMAN_PREPARATION_GUIDE.md`](./ABB_HUMAN_PREPARATION_GUIDE.md) · [`ABB_AGENT_INPUT_PROTOCOL.md`](./ABB_AGENT_INPUT_PROTOCOL.md) | **Входной стандарт ABB (`ABB-D09` / `PROPOSED`):** требования к полуфабрикату `.bpkg`, гайд для человека и протокол агента |
| [`ABB_PREFLIGHT_VALIDATION_SPEC.md`](./ABB_PREFLIGHT_VALIDATION_SPEC.md) · [`ABB_INPUT_DIAGNOSTIC_REPORT.md`](./ABB_INPUT_DIAGNOSTIC_REPORT.md) | Предполётная проверка категорий `A/B/C/D`, 4 исхода уровня 1 и двухуровневое решение выпуска (`ABB-D09` / `Input-Std-01b`) |
| [`docs/06_BUILD_PIPELINE/`](./docs/06_BUILD_PIPELINE/06_BUILD_PIPELINE_ARCHITECTURE.md) | 9 стадий конвейера сборки, коды ошибок и отчёт обратной связи для BRN |
| [`docs/07_COMPATIBILITY/`](./docs/07_COMPATIBILITY/09_BRN_TO_ABB_COMPATIBILITY_MATRIX.md) | Историческая матрица совместимости BRN (`e985fce`) → ABB по 20 функциям |
| [`docs/08_GAPS_AND_PROPOSALS/`](./docs/08_GAPS_AND_PROPOSALS/10_BRN_GAPS_AND_PROPOSALS.md) | Реестр пробелов `GAP-01..GAP-21`, аудит `BNE` (`15_`), опросник [`ABB_GATE_0_OWNER_DECISIONS.md`](./docs/08_GAPS_AND_PROPOSALS/ABB_GATE_0_OWNER_DECISIONS.md), матрица конфликтов |
| [`docs/09_ROADMAP/`](./docs/09_ROADMAP/11_IMPLEMENTATION_ROADMAP.md) | Дорожная карта `ABB-0..ABB-5` и измеримые критерии приёмки |
| [`docs/10_DECISIONS/`](./docs/10_DECISIONS/DECISIONS_LOG.md) | Журнал решений (раздельно: решения владельца `ABB-D01..D10`, `A1–A9` vs открытые `OD-*` и предложения) |
| [`schemas/`](./schemas/README.md) · [`diagrams/`](./diagrams/README.md) · [`research/`](./research/README.md) | 13 черновых JSON Schema Draft 2020-12 (`Draft rev. 2`), каталог диаграмм и исторические снимки |

## 7. Утверждённые и открытые решения

- **Утверждены владельцем (`APPROVED BY OWNER`):** `ABB-D01..D05`, **`ABB-D06` (`G0-01`)**, **`ABB-D07` (`G0-02`)**, **`ABB-D08` (`G0-03`)**, **`ABB-D09` (4 категории входного контроля `A/B/C/D`, 4 исхода и двойной отчёт Человек + Агент)**, **`ABB-D10` (3 класса экранов, смартфон — базовая опора, планшет — расширенная основа, правило 3 открытий и повторное раскрытие предупреждения)** и унаследованные инварианты BRN `A1–A9`, `D-04..D06`.
- **Ожидают решения владельца (`Gate 0..4` / `PROPOSED` — см. [`ABB_OPEN_QUESTIONS.md`](./ABB_OPEN_QUESTIONS.md)):** контрактные развилки `G0-01b`, `G0-02b`, `G0-04..G0-17`, калибровка метрики **`G0-03`** (`Gate 3`), рекомендация **`Book Search Core v1.0`** (`G0-06`/`OD-03`), **`BNE`**, предложения **`ABB-D11-Proposal` (`Cover-Prov-01`)**, **`PROP-11`** (постоянный переключатель раскладки), **`PROP-13`** (двухуровневая модель решений в `Input-Std-01b` + формат `preflight-report.json`), **`UI-Adaptive-01b`** (Android `dp`-пороги ≠ `CSS px` прототипа, lifecycle-событие открытия книги), а также реализационные выборы `OD-01`, `OD-02`, `OD-04`, `OD-05`.

## 8. Ключевые пробелы, обнаруженные в BRN (`e985fce`)

По итогам фактической проверки кода BRN (**не** только документации) выявлено **15 пробелов (`GAP-01..GAP-15`)**:
- **Блокирующие (`P0`):**
  - `GAP-01`: в `nodes.json` хранится только `text_excerpt ≤ 320` символов (полный текст книги отсутствует).
  - `GAP-04`: нет JSON-схем и экспорта `package-meta.json`, `passport/metadata.json`, `provenance/*`, `reports/readiness-report.json`.
  - `GAP-06`: нет раздельных полей достоверности A2–A3 (`reliability_status`, `processing_state`, `auto_check`, `human_verification`).
- **Критические (`P1`):**
  - `GAP-02` (таблицы без строк `rows` и без кропов), `GAP-03` (формулы: `latex_hint ≤ 140` симв. без кропов), `GAP-05` (не выгружаются `rotation_deg` и `coverage`), `GAP-07` (нет обложки и `assets/catalog.json`), `GAP-09` (нестабильные порядковые `node_id`), **`GAP-13`** (тип издания и тематика смешаны в `categories[]`), **`GAP-14`** (индексы **ББК/УДК** полностью отсутствуют во всём репозитории BRN).
- **Важные (`P2`):** `GAP-08` (пустой `relations.json` / `ISS-09`), `GAP-10` (статус `search.db` в `production_lite`), `GAP-11` (лимиты памяти `safeZip.ts` 512 файлов / 128 МБ), `GAP-12` (`ISS-01..ISS-12` в замороженных схемах M0.2), **`GAP-15`** (`year` отсутствует в M0.2, `publisher`/`isbn`/`edition` не пишутся `bpkgBuilder.ts`).

## 9. Текущий этап проекта

- **Этап (2026-12-29):** утверждены решения владельца `ABB-D01..D10` (вкл. `G0-01`, `G0-02`, принцип `G0-03`, `ABB-D09`, `ABB-D10`); подготовлен пакет независимой сверки **`ABB-0a.0`** и проект принципов **`BRN–ABB v1.0`** (`docs/08_GAPS_AND_PROPOSALS/ABB_0A0/`, статус `FOR OWNER REVIEW`). В `src/` размещён адаптивный веб-прототип интерфейса **`ABB Reader UI Concept 2.1`** (`tsc --noEmit` PASS, `vite build` PASS, `18/18` unit-тестов логики прототипа через `npx --yes tsx --test src/prototype/*.test.ts` — в `package.json` нет скрипта `"test"`).
- **Работоспособность станка № 2 (ABB) на текущий момент:** как производственный конвейер `.bpkg → Book_X.apk` — **не реализован (`0` строк Kotlin/Compose/Gradle/APK, `0` строк `verify-bpkg` / `Book IR` / `BNE` / FTS5, `0` `.bpkg`-фикстур)**; как интерактивный UX-прототип и база контрактов — **работает и проверен**.
- **Изменения в BRN и схемах `Draft rev. 2`:** **не вносились**.
- **Следующий шаг:** закрытие владельцем 9 технических вопросов `Gate 0` (плюс `G0-14`, `G0-16`, `G0-17`) по [`ABB_0A0_OWNER_DECISION_BRIEF.md`](./docs/08_GAPS_AND_PROPOSALS/ABB_0A0/ABB_0A0_OWNER_DECISION_BRIEF.md), проверка одного реального `.bpkg` (`E1.1`, `intro_mechanics_test_book.pdf`), затем запуск фазы `ABB-0a` (`Draft rev. 3` для 7 схем `MIN`).
