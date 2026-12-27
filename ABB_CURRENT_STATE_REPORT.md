# ABB Current State Report — Аудит фактического состояния репозитория и среды

> **Статус документа:** `PROPOSED — FOR OWNER REVIEW`  
> **Дата аудита:** 2026-12-27  
> **Назначение:** честная фиксация текущего состояния **Android Book Builder (ABB)** и сопряжённого репозитория **Book Reconstruction Navigator (BRN)** до начала фазы `ABB-0` / `ABB-1` и без внесения изменений в код, схемы, контракты или `DECISIONS_LOG.md`.

---

## 1. Идентификация репозиториев и состояние Git

Все проверки выполнены напрямую на локальном workspace `/app/applet` и через read-only клонирование публичных upstream-репозиториев GitHub:

| Объект проверки | Состояние на момент аудита | Подтверждение |
| :--- | :--- | :--- |
| **Локальный workspace (`/app/applet`)** | **Не является git-репозиторием** (отсутствует `.git`) | `git status` → `fatal: not a git repository` |
| **Upstream ABB (`a50kv109/Android-Book-Builder-ABB`)** | Публичный репозиторий, ветка `main` доступна | `HEAD` / `refs/heads/main`: `4c4f97e7bec30d3b806a464e74c8ee30e93fef07` (`2026-12-27T11:00:40Z`, `"docs: update Production BookPackage spec to v1.0 draft rev. 2"`) |
| **Сверка `/app/applet` ↔ ABB `4c4f97e7...`** | **Полное побайтовое совпадение** всех tracked-файлов | `diff -rq --exclude=.git --exclude=node_modules --exclude=bun.lock --exclude=dist /app/applet /tmp/check_abb` — `0` расхождений (в локальном workspace дополнительно присутствует только `bun.lock`) |
| **Upstream BRN (`a50kv109/Book-Reconstruction-Navigator-BRN-`)** | Публичный репозиторий, активно обновлялся после `e985fce` | `HEAD` / `refs/heads/main`: `5bf3d79f6cbd654b546beb75863329284a94ab37` (`"docs: add handover context and document index for ABB integration"`), также присутствуют ветки `antigravity/engineering-audit-fixes`, `refs/pull/1/head`, `refs/pull/2/head` |
| **Передаточная папка BRN (`ABB_SANDBOX/`)** | Присутствует в BRN `5bf3d79`, содержит handover-документы и копию части файлов ABB `4c4f97e7...` | `ABB_SANDBOX/UPSTREAM_MANIFEST.json` ссылается ровно на коммит `4c4f97e7bec30d3b806a464e74c8ee30e93fef07` |

### Важная проверка доступности артефактов песочницы BRN

- В `BRN` (`5bf3d79`) присутствуют скрипты и отчёты `ABB_SANDBOX/scripts/verify-production-bpkg.mjs`, `ABB_SANDBOX/SANDBOX_COMPATIBILITY_REPORT.md`, `ABB_SANDBOX/ABB_HANDOVER_CONTEXT.md`, `ABB_SANDBOX/ABB_HANDOVER_DOCUMENT_INDEX.md`, `ABB_SANDBOX/BRN_ABB_CONTRACT_RECONCILIATION.md`, `ABB_SANDBOX/BRN_ABB_JOINT_INTEGRATION_PLAN.md` и 7 проектов документов в `ABB_SANDBOX/doc_proposals/`.
- **Ограничение git-снимка:** каталог `ABB_SANDBOX/inbox/*.bpkg` **физически отсутствует** в публичном `git clone` BRN, так как корневой `.gitignore` BRN исключает `*.bpkg`. При этом исходный 24-страничный PDF-эталон (`examples/fixtures/intro_mechanics_test_book.pdf`), код экспортёра Stage 1 (`src/lib/bpkg/productionExporter.ts`, `productionTypes.ts`, `productionValidator.ts`, `stage1.test.ts`) и зафиксированные результаты прогона `Ajv2020` (`ABB_SANDBOX/SANDBOX_COMPATIBILITY_REPORT.md`) присутствуют и проверены.

---

## 2. Инвентаризация структуры каталогов и файлов ABB (`/app/applet`)

### 2.1. Архитектурная документация (29 Markdown-файлов в репозитории)

| Каталог / файл | Состав | Статус по факту | Примечание |
| :--- | :--- | :---: | :--- |
| `/` | `README.md`, `CHANGELOG.md` | `APPROVED / DRAFT DOCS` | Отражают состояние до `0.2.0-arch` и ссылаются на BRN `e985fce` *(в `CHANGELOG.md` не отражены коммиты `0011d35`, `793eaa0`, `4c4f97e`)* |
| `docs/README.md` | Индекс комплекта (документы `01..19` + `DECISIONS_LOG.md`) | `DRAFT` | Опорная точка навигации |
| `docs/01_CONCEPT/` | `01_PROJECT_CONCEPT.md` | `DRAFT` | Концепция двух станков и аудит BRN на `e985fce` |
| `docs/02_ARCHITECTURE/` | `02_MACHINE_ARCHITECTURE.md`, `04_INTERNAL_BOOK_MODEL.md`, `07_TECH_STACK_COMPARISON.md`, `08_TEMPLATE_AND_MULTI_APP_MODEL.md` | `DRAFT` | `Book IR`, 4 изолированные сущности, сравнение стеков (`OD-01` не выбран), шаблон APK |
| `docs/03_BOOKPACKAGE_CONTRACT/` | `03_INPUT_CONTRACT_BPKG.md`, `13_PRODUCTION_BOOKPACKAGE_REQUIRED_CONTENT.md`, `16_PRODUCTION_CONTRACT_VALIDATION.md`, `17_PRODUCTION_BOOKPACKAGE_SPECIFICATION_V1.md` (`DRAFT rev. 2`), `18_SPECIFICATION_CONSISTENCY_REVIEW.md`, `19_BRN_PRODUCTION_PACKAGE_REQUIREMENTS.md` | `DRAFT / PROPOSED` | Ядро контрактных спецификаций. Документы `03`/`13`/`16` опираются на `e985fce`; `17_` (`rev. 2`) и `19_` опережают Stage 1 BRN, но содержат дефекты, выявленные в `ABB_SANDBOX` |
| `docs/04_BOOK_CLASSIFICATION/` | `14_BOOK_CLASSIFICATION_AND_PROFILING.md` | `PROPOSED` | 3-уровневая классификация (`ABB-D04`: `publication_types[]`, `subject_domains[]`, `bibliographic_classifications[]` ББК/УДК) |
| `docs/05_ANDROID_APPLICATION/` | `05_ANDROID_APP_SPEC.md` | `DRAFT` | Карта экранов, офлайн-ядро, AI-изоляция (`OD-04`) |
| `docs/06_BUILD_PIPELINE/` | `06_BUILD_PIPELINE_ARCHITECTURE.md` | `DRAFT` | 9 стадий конвейера сборки и `brn-feedback-report.json` |
| `docs/07_COMPATIBILITY/` | `09_BRN_TO_ABB_COMPATIBILITY_MATRIX.md` | `HISTORICAL (e985fce)` | Зафиксирована на коммите `e985fce` (`5/20` зелёных); **устарела** относительно Stage 1 в BRN `5bf3d79` |
| `docs/08_GAPS_AND_PROPOSALS/` | `10_BRN_GAPS_AND_PROPOSALS.md`, `15_ARCHITECTURAL_CONTINUITY_AUDIT.md` | `DRAFT / AUDIT` | Реестры `GAP-01..GAP-15` и `GAP-16..GAP-21`, анализ преемственности и отсутствия слоя `BNE` |
| `docs/09_ROADMAP/` | `11_IMPLEMENTATION_ROADMAP.md`, `12_ACCEPTANCE_CRITERIA.md` | `DRAFT` | Фазы `ABB-0..ABB-5` и критерии `AC-B01..B09`, `AC-A01..A12` |
| `docs/10_DECISIONS/` | `README.md`, `DECISIONS_LOG.md` | `APPROVED + OPEN + PROPOSED` | Решения `ABB-D01..D05`, `A1–A4/A6–A7`, открытые `OD-01..OD-07`, предложения `PROP-01..PROP-05` |
| `diagrams/` | `README.md` | `EMPTY / RESERVED` | Схем и диаграмм в отдельном виде пока нет |
| `research/` | `README.md`, `BRN_AUDIT_e985fce.md` | `HISTORICAL` | Снимок аудита BRN до запуска Stage 0 / Stage 1 в BRN |

### 2.2. Машиночитаемые JSON-схемы (`schemas/`)

- `schemas/README.md` — описание каталога.
- `schemas/production-bpkg-v1.0.0-draft/` — **13 файлов JSON Schema Draft 2020-12** + `README.md` (всего 14 файлов; примечание: в `ABB_SANDBOX/UPSTREAM_MANIFEST.json` в текстовом описании указано «14 JSON Schema», хотя 14-м файлом является `README.md`).
- Прямая проверка JSON-синтаксиса всех 13 `.schema.json` файлов (`python3 json.load`) пройдена: **13 / 13 — валидный JSON**.
- По уровням покрытия:
  - Общие определения: `common.defs.schema.json`.
  - Слой `MIN` (6 схем): `package-meta`, `book-source`, `page-map`, `passport-metadata`, `sources`, `readiness-report`.
  - Слой `FULL` (5 схем): `tables`, `formulas`, `assets-catalog`, `source-mapping`, `id-aliases`.
  - Слой `EXT / DEFERRED` (1 схема): `relations-ext.schema.json` *(конфликтует путём/форматом с замороженным массивом `relations.json` M0.2 — `D-06`)*.
- **Важно:** в самом репозитории ABB нет копии замороженных схем BRN M0.2 (`schemas/bookpackage/*.schema.json`) и нет собственного валидатора `Ajv2020`.

### 2.3. Программный код в репозитории ABB (`src/`, корень) — строго шаблон AI Studio

| Файл | Фактическое содержимое | Относится к ABB? |
| :--- | :--- | :---: |
| `src/App.tsx` | `export default function App() { return <div></div>; }` (`9` строк, `116` байт) | **Нет** — пустая заглушка стартового шаблона React/Vite |
| `src/main.tsx`, `src/index.css` | Стандартное монтирование React 19 + `@import "tailwindcss";` | **Нет** — шаблон AI Studio |
| `package.json` | `"name": "react-example"`, зависимости `react`, `vite`, `@google/genai`, `express`, `lucide-react` | **Нет** — в `package.json` даже не установлены `ajv` / `ajv-formats` или ZIP-библиотеки |
| `metadata.json` | `{ "name": "", "description": "", "requestFramePermissions": [], "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"] }` | **Нет** — незаполненный шаблон AI Studio |
| `index.html`, `vite.config.ts`, `tsconfig.json`, `.env.example` | Базовая конфигурация Vite SPA | **Нет** — шаблон AI Studio |

**Итог по коду:** реального кода станка ABB (парсера `.bpkg`, CLI, `Book IR`, `Android`/Kotlin/Compose-шаблона) **нет — 0 строк**.

---

## 3. Фактически запускаемые проверки и тесты

На текущем workspace запускаются только команды веб-шаблона:
- `npm run lint` (`tsc --noEmit`) — **PASS** (проверяет только пустой `src/`).
- `npm run build` (`vite build`) — **PASS** (`319 мс`, собирает пустой React `<div></div>`).
- **Реальные тесты ABB:** **отсутствуют (`0` тестов)**. В репозитории ABB нет unit-тестов контракта `.bpkg`, нет негативных фикстур (`Zip Slip`, legacy `compact`, битый `SHA-256`, `text_excerpt`), нет интеграционного запуска `verify-production-bpkg` и нет Android/Gradle/эмуляторной среды.

---

## 4. Что реально готово vs что отсутствует

### Готово (архитектурный фундамент `PROPOSED` / `APPROVED`)
1. Чётко зафиксированы границы Станка № 1 (BRN) и Станка № 2 (ABB) и запрет дублирования OCR/парсинга PDF (`ABB-D01..D05`, `A1–A9`).
2. Разработан детальный пакет спецификаций `01_`..`19_` (включая 3-уровневую классификацию с ББК/УДК `14_`, аудит пробелов `GAP-01..21` и матрицу `09_`).
3. Подготовлены 13 черновых JSON Schema Draft 2020-12 (`schemas/production-bpkg-v1.0.0-draft/`).
4. Со стороны BRN (`5bf3d79`) в `ABB_SANDBOX/` уже выполнен независимый прогон совместимости `Stage 1` ↔ `ABB Draft rev. 2` и подготовлены проекты согласованных документов (`doc_proposals/abb/*`) и прототип `verify-production-bpkg.mjs`.

### Отсутствует (`NOT IMPLEMENTED` / `MISSING`)
1. **Замороженный контракт `Draft rev. 3` / `v1.0.0`:** текущие 13 схем (`rev. 2`) несовместимы с BRN Stage 1 (`19 240` / `19 238` ошибок `Ajv2020` в тесте песочницы) и содержат внутренние дефекты (`media_box != null`, `publication_types.minItems: 1`, отсутствие сквозного `^x_*` на вложенных объектах, `relations-ext` обёртка).
2. **Спецификация `Book Navigation Engine` (`BNE`) и `ObjectContextPackage`:** зафиксированы в `15_` как `GAP-16`, `GAP-18`, `GAP-19`, но отдельный документ спецификации в ABB не создан.
3. **Тестовые фикстуры ABB и собственный CLI-валидатор `.bpkg` (`ABB-0`):** отсутствуют эталонные и негативные `.bpkg`-фикстуры и скрипт приёмки внутри самого репозитория ABB.
4. **Весь программный стек ABB (`ABB-1..ABB-5`):** потоковый ZIP-парсер, трансформатор `Book IR` / `book_content.db`, локальный индексатор FTS5, генератор ресурсов и APK-сборщик, шаблон `Universal Android Runtime` (`Kotlin`/`Compose`/`Room`/`PdfRenderer`).
5. **Актуализация индекса/документов ABB после выхода Stage 1 и PQA в BRN:** `README.md`, `07_`, `09_`, `16_`, `05_` (цвет статуса `RECONSTRUCTED` конфликтует с `A2/A3` / `PQA-OD-03`) всё ещё ссылаются на исторический снимок `e985fce` или содержат расхождения с согласованными в `ABB_SANDBOX` правками.
