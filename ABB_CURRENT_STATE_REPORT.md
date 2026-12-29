# ABB Current State Report — Фактическое состояние проекта

> **Статус документа:** `SYNCHRONIZED FACTUAL REPORT`  
> **Дата актуализации:** 2026-12-29 *(первичный аудит: 2026-12-27; синхронизация `ABB-0a.0`: 2026-12-28)*  
> **Назначение:** достоверная фиксация фактического состояния репозитория **Android Book Builder (ABB)**, доступных материалов **Book Search Core v1.0** и смежного контекста **BRN** без подмены проектных документов работающей реализацией.

---

## 1. Идентификация рабочего пространства и внешних источников

Все проверки ниже проведены непосредственно по файловой системе `/app/applet`, а внешние ветки GitHub прочитаны в рамках аудита `ABB-0a.0` (2026-12-28).

| Объект проверки | Фактическое состояние на 2026-12-29 | Подтверждение / примечание |
| :--- | :--- | :--- |
| **Локальный workspace (`/app/applet`)** | **Не является git-репозиторием** (отсутствует `.git`) | Содержит документацию, `ABB_0A0/` (6 новых документов `FOR OWNER REVIEW`), 13 черновых схем и веб-прототип `ABB Reader UI Concept 2.1` (`src/`, 26 файлов, `~5 428` строк кода) |
| **GitHub `main` (`a50kv109/Android-Book-Builder-ABB`)** | Проверено в `ABB-0a.0` на коммите **`63039837`** (`2026-12-28T17:53:25+02:00`, `Concept 2.1`) | После `63039837` локально добавлены только пакет `docs/08_GAPS_AND_PROPOSALS/ABB_0A0/` (6 `.md`), обновлённые файлы синхронизации документации и вложения чата в `public/assets/aistudio/` *(плюс `bun.lock`)* |
| **Ветка GitHub `proposal/book-search-core-v1`** | Прочитана напрямую (`commit 18f2190b47bb7d88b7031d710ba17425db30e983`) | Содержит `docs/08_GAPS_AND_PROPOSALS/ABB_BOOK_SEARCH_CORE_V1_PROPOSAL.md` (`PROPOSED — FOR ARCHITECTURE REVIEW`) |
| **Смежный репозиторий BRN (`Book-Reconstruction-Navigator-BRN-`)** | Прочитан напрямую в `ABB-0a.0` (`main` @ **`5bf3d79f`**, `2026-12-27T17:12:37+02:00`) | Код `Stage 1` (`productionTypes/Exporter/Validator.ts`, `bpkgBuilder.ts`, `searchIndexBuilder.ts`, `safeZip.ts`), 6 схем M0.2, `ABB_SANDBOX/`. Бинарные `*.bpkg` отсутствуют в git из-за `.gitignore` |

---

## 2. Инвентаризация содержимого `/app/applet`

### 2.1. Архитектурная и исследовательская документация

В рабочем пространстве размещены следующие категории Markdown-документов:

| Расположение | Файлы | Фактический статус |
| :--- | :--- | :--- |
| **Корень (`/`)** | `README.md`, `CHANGELOG.md`, `ABB_CURRENT_STATE_REPORT.md`, `ABB_DECISION_REGISTER.md`, `ABB_BRN_INTEGRATION_GAP_REPORT.md`, `ABB_NEXT_PHASE_PROPOSAL.md`, `ABB_G0_03_PRODUCTION_ADMISSION_AND_QUALITY_MODEL_PROPOSAL.md`, `GOOGLE_AI_STUDIO_ANDROID_BUILDER_FEASIBILITY_REPORT.md`, а также новые синхронизационные документы | Архитектурные отчёты, предложения, реестры и аудит |
| **`docs/README.md`** | Индекс комплекта `01..19` + `DECISIONS_LOG.md` | `DRAFT` *(отстаёт от корневых отчётов 2026-12-27/28)* |
| **`docs/01_CONCEPT/`** | `01_PROJECT_CONCEPT.md` | `DRAFT` (аудит BRN зафиксирован на `e985fce`) |
| **`docs/02_ARCHITECTURE/`** | `02_MACHINE_ARCHITECTURE.md`, `04_INTERNAL_BOOK_MODEL.md`, `07_TECH_STACK_COMPARISON.md`, `08_TEMPLATE_AND_MULTI_APP_MODEL.md` | `DRAFT / PROPOSED` |
| **`docs/03_BOOKPACKAGE_CONTRACT/`** | `03_INPUT_CONTRACT_BPKG.md`, `13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md`, `16_PRODUCTION_CONTRACT_VALIDATION.md`, `17_PRODUCTION_BOOKPACKAGE_SPECIFICATION_V1.md` (`DRAFT rev. 2`), `18_SPECIFICATION_CONSISTENCY_REVIEW.md`, `19_BRN_PRODUCTION_PACKAGE_REQUIREMENTS.md` | `DRAFT / PROPOSED` (содержит неснятые дефекты `rev. 2`) |
| **`docs/04_BOOK_CLASSIFICATION/`** | `14_BOOK_CLASSIFICATION_AND_PROFILING.md` | `PROPOSED` (концепция 3 уровней классификации `ABB-D04` утверждена, формат полей — проект) |
| **`docs/05_ANDROID_APPLICATION/`** | `05_ANDROID_APP_SPEC.md`, `ABB_ADAPTIVE_READER_DESIGN_SYSTEM.md` (`PROPOSED`) | `05_` `DRAFT` *(содержит нерешённый конфликт стр. 51)*; дизайн-система адаптивного ридера `PROPOSED` |
| **`docs/06_BUILD_PIPELINE/`** | `06_BUILD_PIPELINE_ARCHITECTURE.md` | `DRAFT` |
| **`docs/07_COMPATIBILITY/`** | `09_BRN_TO_ABB_COMPATIBILITY_MATRIX.md` | `HISTORICAL (e985fce)` — устарела относительно Stage 1 BRN |
| **`docs/08_GAPS_AND_PROPOSALS/`** | `10_BRN_GAPS_AND_PROPOSALS.md`, `15_ARCHITECTURAL_CONTINUITY_AUDIT.md`, `ABB_GATE_0_OWNER_DECISIONS.md`, `ABB_BRN_CONTRACT_CONFLICT_MATRIX.md`, `ABB_DRAFT_REV3_CHANGE_PROPOSAL.md`, `ABB_MIN_PRODUCTION_CONTRACT_PROPOSAL.md`, зеркала `ABB_G0_03_*` и `GOOGLE_AI_STUDIO_*`, а также подкаталог **`ABB_0A0/` (6 документов)** | Утверждённые принципы (`G0-01`, `G0-02`), открытые вопросы `Gate 0`, независимая сверка `ABB-0a.0`, консолидация E1/Ванина и проект принципов `BRN–ABB v1.0` |
| **`docs/09_ROADMAP/`** | `11_IMPLEMENTATION_ROADMAP.md`, `12_ACCEPTANCE_CRITERIA.md` | `DRAFT` |
| **`docs/10_DECISIONS/`** | `README.md`, `DECISIONS_LOG.md` | `APPROVED (ABB-D01..D10, A1–A9, D-04..D06) + OPEN (OD-01..OD-07) + PROPOSED` |
| **`Входной стандарт (Корень /)`** | `ABB_INPUT_PACKAGE_SPECIFICATION.md`, `ABB_HUMAN_PREPARATION_GUIDE.md`, `ABB_AGENT_INPUT_PROTOCOL.md`, `ABB_PREFLIGHT_VALIDATION_SPEC.md`, `ABB_INPUT_DIAGNOSTIC_REPORT.md` | Принципы утверждены (`ABB-D09`), детали формата `preflight-report.json` и двухуровневая модель `PROP-13` — `PROPOSED` |
| **`public/assets/aistudio/`** | 5 PNG-скриншотов (с кириллическими именами, заменёнными подчёркиваниями) + 4 `.md`-вложения внешнего чата | Временные вложения диалогов AI Studio (перед чистым коммитом на GitHub стоит решить, оставлять ли их в репозитории) |
| **`diagrams/`** | `README.md` | `EMPTY / RESERVED` — диаграмм нет |
| **`research/`** | `README.md`, `BRN_AUDIT_e985fce.md` | `HISTORICAL` — снимок аудита до Stage 1 BRN |

### 2.2. Машиночитаемые JSON Schema (`schemas/`)

- `schemas/README.md` — описание каталога.
- `schemas/production-bpkg-v1.0.0-draft/` — **13 файлов `.schema.json` (Draft 2020-12)** + `README.md`.
- Прямая проверка синтаксиса (`python3 json.load` по маске `*.schema.json`): **13 / 13 — синтаксически валидный JSON**.
- Состав по слоям:
  - Общие определения: `common.defs.schema.json`.
  - Слой `MIN` (6 схем): `package-meta`, `book-source`, `page-map`, `passport-metadata`, `sources`, `readiness-report`.
  - Слой `FULL` (5 схем): `tables`, `formulas`, `assets-catalog`, `source-mapping`, `id-aliases`.
  - Слой `EXT / DEFERRED` (1 схема): `relations-ext.schema.json` *(конфликтует с массивом `relations.json` M0.2 по `D-06`)*.
- **Ограничение:** локального валидатора `Ajv2020` и тестовых `.bpkg`-фикстур в ABB нет; по результатам предыдущего внешнего аудита `ABB_SANDBOX` (`ABB_BRN_INTEGRATION_GAP_REPORT.md`), ранее было зафиксировано `19 240` / `19 238` ошибок несовместимости схем `rev. 2` с Stage 1 BRN (повторный прогон `Ajv2020` в текущем workspace не выполнялся).

### 2.3. Программный код в `/app/applet`

| Файл / каталог | Фактическое содержимое | Отношение к ABB |
| :--- | :--- | :---: |
| `src/App.tsx`, `src/prototype/*`, `src/components/*` | Интерактивный адаптивный веб-прототип **`ABB Reader UI Concept 2.1`** (26 файлов в `src/`, `~5 428` строк: Смартфон + Средний + Планшет со split `Текст + PDF`, постоянный переключатель `LayoutModeSwitcher.tsx`, 3 состояния происхождения обложки `coverProvenance.ts`, политика 3 открытий предупреждения `openingPolicy.ts`, двухуровневая модель `preflightModel.ts`, локальный поиск v1 `bookSearch.ts`, **5 файлов / 18 unit-тестов**) | **Визуальный концепт интерфейса читалки** *(не является производственным кодом ABB или импортом `.bpkg`)* |
| `src/main.tsx`, `src/index.css` | Подключение React 19, Tailwind CSS v4 и шрифтовых токенов прототипа | **Оболочка концепта интерфейса** |
| `package.json` | Зависимости веб-прототипа (`react`, `vite`, `lucide-react` + неиспользуемые стартовые зависимости `@google/genai`, `express`, `dotenv`); **отсутствует скрипт `"test"`** | **Не относится к производственному станку** — нет `ajv` или ZIP-сборщика `.bpkg` |
| `metadata.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `.env.example` | Конфигурация SPA для запуска `ABB Reader UI Concept` | **Оболочка концепта интерфейса** |

**Фактический итог по производственному коду ABB:**
- Kotlin / Jetpack Compose / Gradle / `AndroidManifest.xml` / APK: **0 файлов (0 строк)**.
- Валидатор `verify-bpkg`, CLI-конвейер сборки APK, трансформатор `Book IR`, `BNE`, производственный `Book Search Core` / SQLite FTS5, `Room` БД: **0 файлов (0 строк)**.
- Реальные `.bpkg`-фикстуры и производственные тесты ABB (JUnit, Robolectric, `Ajv2020`): **0 файлов / 0 тестов**. *(В `src/prototype/*.test.ts` имеются только 18 unit-тестов логики демонстрационного веб-концепта.)*

---

## 3. Проверки, реально исполняемые в текущем workspace (2026-12-29)

| Проверка | Команда | Результат | Что реально доказывает |
| :--- | :--- | :---: | :--- |
| TypeScript check | `npm run lint` (`tsc --noEmit`) | **PASS** | Компиляция типов веб-прототипа `ABB Reader UI Concept 2.1` |
| Vite build | `npm run build` (`vite build`) | **PASS** | Сборка SPA-прототипа в `dist/` |
| Unit-тесты логики концепта | `npx --yes tsx --test src/prototype/*.test.ts` | **PASS (18/18)** | `adaptiveLayout` (3), `bookSearch` (6), `coverProvenance` (3), `openingPolicy` (3), `preflightModel` (3) |
| JSON syntax check | `JSON.parse` по `schemas/production-bpkg-v1.0.0-draft/*.schema.json` | **PASS (13/13)** | Только валидный синтаксис JSON, **не** совместимость с BRN |
| Локальные ссылки Markdown | Node-скан `58` `.md`-файлов (кроме `node_modules`, `dist`, `public`, `.aistudio`) | **PASS (0 битых ссылок)** | Целостность внутренней навигации по документации |
| Приёмка `.bpkg` / Android build | Отсутствуют | **НЕ РЕАЛИЗОВАНО** | Нет инструментов (`ajv`/ZIP), фикстур и Android-сборки |

---

## 4. Сводка: что реально существует vs что только описано на бумаге

### Реально существует в репозитории
1. Зафиксированные решения владельца: **`ABB-D01..D10`** (включая `G0-01`, `G0-02`, принцип `G0-03`, принципы Входного стандарта `ABB-D09` и адаптивного UI `ABB-D10`) и унаследованные инварианты BRN `A1–A9`, `D-04..D06`.
2. Интерактивный адаптивный веб-прототип интерфейса **`ABB Reader UI Concept 2.1`** в `src/` (7 экранов, постоянный переключатель раскладки, 3 состояния обложки, политика 3 открытий и предполётная модель на статическом учебнике «Основы электротехники»; **18/18** unit-тестов).
3. Полный корпус архитектурных спецификаций (`01_..19_`), Входной стандарт (`5` документов), дизайн-система, реестры пробелов (`GAP-01..GAP-21`), пакет независимой сверки **`docs/08_GAPS_AND_PROPOSALS/ABB_0A0/`** (`6` документов, вкл. консолидацию E1/Ванина и проект принципов `BRN–ABB v1.0`).
4. 13 черновых JSON Schema Draft 2020-12 (`schemas/production-bpkg-v1.0.0-draft/`).

### Существует ТОЛЬКО на бумаге (не реализовано)
1. Финальная и согласованная версия контракта `Draft rev. 3` / `v1.0.0` (`0` ошибок `Ajv2020` на реальном `.bpkg` не достигнуто).
2. Спецификация и код навигационного движка `Book Navigation Engine` (`BNE`), `ObjectContextPackage`, `Book IR` (`book_content.db`).
3. Весь программный код станка ABB (`verify-bpkg`, CLI-сборщик `abb build/batch`, трансформатор `.bpkg`).
4. Весь код Android-приложения книги (Kotlin, Compose, `PdfRenderer`, `Room`, `Book Search Core` / FTS5, маркеры `G0-01`, лакуны `G0-02`).
5. Тестовые позитивные и негативные `.bpkg`-фикстуры и автотесты.

### Выявленные замечания по гигиене репозитория
- В `package.json` отсутствует скрипт `"test"` для 18 тестов `src/prototype/*.test.ts`.
- В `package.json` остаются неиспользуемые шаблонные зависимости (`@google/genai`, `express`, `dotenv`).
- В `public/assets/aistudio/` находятся 5 PNG-скриншотов и 4 `.md`-вложения прошлых диалогов AI Studio (стоит решить, включать ли их в коммит GitHub).
- В `docs/05_ANDROID_APPLICATION/05_ANDROID_APP_SPEC.md` (стр. 51), `17_` §4.2, `18_` §5.1 и `schemas/` (`Draft rev. 2`) сохраняются известные конфликты, намеренно не тронутые до закрытия `Gate 0`.
