# ABB-0a.0 — Отчёт о фактическом состоянии проекта (`ABB_0A0_FACTUAL_STATE_REPORT.md`)

> **Статус:** `ABB-0a.0 — ANALYSIS / FOR OWNER REVIEW`  
> **Дата проверки:** 2026-12-28  
> **Режим изоляции:** локальный каталог `/app/applet` не является git-репозиторием (отсутствует `.git`), поэтому аналитические документы `ABB-0a.0` размещены в изолированном подкаталоге предложений `docs/08_GAPS_AND_PROPOSALS/ABB_0A0/` без изменения каких-либо существующих файлов, схем, спецификаций или кода.  
> **Принцип проверки:** все утверждения ниже опираются только на прямое чтение исходных файлов, JSON Schema, прогоны команд сборки/тестов в `/app/applet` и прямое чтение живых веток GitHub `Android-Book-Builder-ABB` и `Book-Reconstruction-Navigator-BRN-`.

---

## 1. Фактическая идентификация репозиториев, веток и коммитов

| Объект | Ветка / расположение | Проверенный коммит (SHA) | Время коммита | Фактическое содержимое |
| :--- | :--- | :--- | :--- | :--- |
| **Локальный workspace** | `/app/applet` *(без `.git`)* | Совпадает с ABB `main` `63039837` *(кроме `bun.lock`, `node_modules/`, `dist/`)* | 2026-12-28 | Корпус документации, 13 черновых схем, интерактивный веб-прототип `ABB Reader UI Concept 2.1` |
| **GitHub ABB (`main`)** | `a50kv109/Android-Book-Builder-ABB` → `main` | `6303983796ee6f54ae830a8df7047c4150e55804` | `2026-12-28T17:53:25+02:00` | `feat(reader): implement ABB Reader UI Concept 2.1 and cover provenance` |
| **GitHub ABB (поиск)** | `proposal/book-search-core-v1` | `18f2190b47bb7d88b7031d710ba17425db30e983` | `2026-12-27T21:56:56+02:00` | Более ранняя ветка от документационной базы; содержит `docs/08_GAPS_AND_PROPOSALS/ABB_BOOK_SEARCH_CORE_V1_PROPOSAL.md` (`PROPOSED`) |
| **GitHub BRN (`main`)** | `a50kv109/Book-Reconstruction-Navigator-BRN-` → `main` | `5bf3d79f6cbd654b546beb75863329284a94ab37` | `2026-12-27T17:12:37+02:00` | Код Stage 1 (`productionTypes.ts`, `productionExporter.ts`, `productionValidator.ts`, `bpkgBuilder.ts`, `searchIndexBuilder.ts`, `stage1.test.ts`), 6 замороженных схем M0.2, `ABB_SANDBOX/` (со снимком ABB на `4c4f97e7`) |
| **GitHub BRN (ветка)** | `antigravity/engineering-audit-fixes` | `26e57aaef35e6afc6637e7268d8eb5f21dd596e8` | `2026-12-26T18:28:06+02:00` | Более ранняя ветка до Stage 1 (`productionExporter.ts` и `productionTypes.ts` отсутствуют) |

**Проверка расхождения локального workspace `/app/applet` с GitHub ABB `main` (`63039837`):**  
Команда `diff -qr --exclude=node_modules --exclude=dist --exclude=.git --exclude=.aistudio` показала единственное отличие: файл `bun.lock` присутствует только в `/app/applet`. Все исходные тексты, схемы и документация идентичны коммиту `63039837`.

---

## 2. Инвентаризация: что реально существует в ABB (`Task A`)

### 2.1. Исполняемые проверки, проведённые непосредственно

| Проверка | Выполненная команда в `/app/applet` | Результат | Фактический смысл результата |
| :--- | :--- | :---: | :--- |
| TypeScript check | `npm run lint` (`tsc --noEmit`) | **PASS** (код `0`) | Типы веб-прототипа в `src/` компилируются без ошибок |
| Vite production build | `npm run build` (`vite build`) | **PASS** (`dist/` собран) | Веб-прототип `ABB Reader UI Concept 2.1` собирается как SPA |
| Unit-тесты логики прототипа | `npx --yes tsx --test src/prototype/*.test.ts` | **PASS (18 / 18)** | `adaptiveLayout.test.ts` (3), `bookSearch.test.ts` (6), `coverProvenance.test.ts` (3), `openingPolicy.test.ts` (3), `preflightModel.test.ts` (3) |
| JSON-синтаксис схем | `JSON.parse` по `schemas/production-bpkg-v1.0.0-draft/*.schema.json` | **PASS (13 / 13)** | Все 13 схем синтаксически корректный JSON Draft 2020-12 (`common.defs` + 6 `MIN` + 5 `FULL` + 1 `EXT/DEFERRED`) |
| Пакетный прогон `Ajv2020` против `.bpkg` | Не выполнялся в `/app/applet` | **NOT RUN HERE** | `ajv` и `ajv-formats` отсутствуют в `node_modules` ABB (и в неинсталлированном `ABB_SANDBOX`), а готовые `.bpkg`-архивы не зафиксированы в git (`.gitignore`) |

**Нюанс воспроизводимости тестов (причина расхождений в ZIP-выгрузках):**  
В `package.json` отсутствует скрипт `"test"` (`scripts` содержит только `dev`, `build`, `preview`, `clean`, `lint`). Набор из 18 тестов запускается напрямую через `npx --yes tsx --test src/prototype/*.test.ts` (или `bun`). При передаче голого ZIP без `node_modules/` это неочевидно без прочтения `src/prototype/*.test.ts`.

### 2.2. Сводка: что реально есть vs чего фактически нет (0 строк)

| Категория | Фактическое наличие | Комментарий / доказательство |
| :--- | :---: | :--- |
| **Документация и реестры решений** | **Есть** | Корпус `01_..19_`, входной стандарт (`ABB_INPUT_*`, `ABB_PREFLIGHT_*`), `ABB_ADAPTIVE_READER_DESIGN_SYSTEM.md`, `ABB_DECISION_REGISTER.md`, `ABB_OPEN_QUESTIONS.md`, `ABB_BOOK_SEARCH_INTEGRATION_REVIEW.md`, `GOOGLE_AI_STUDIO_ANDROID_BUILDER_FEASIBILITY_REPORT.md` |
| **Черновые JSON Schema Draft 2020-12** | **13 схем (`Draft rev. 2`)** | `schemas/production-bpkg-v1.0.0-draft/`: `common.defs` + 6 `MIN` + 5 `FULL` + `relations-ext`. Статус строго `DRAFT / PROPOSED` |
| **Веб-прототип интерфейса (`src/`)** | **`ABB Reader UI Concept 2.1`** | `src/App.tsx`, 11 компонентов в `src/components/`, 6 модулей данных/логики + 5 тест-файлов (`18` тестов) в `src/prototype/`. Работает только на статическом `DEMO_BOOK` («Основы электротехники», 1962) без импорта `.bpkg` |
| **Kotlin / Jetpack Compose / Gradle / APK** | **0 файлов / 0 строк** | Android-проекта, `AndroidManifest.xml`, `build.gradle.kts`, `PdfRenderer`, `Room` не существует |
| **`.bpkg` импортёр и `verify-bpkg`** | **0 файлов / 0 строк** | В ABB нет ZIP-парсера, SHA-256 контролёра, Ajv-валидатора или генератора `preflight-report.json` |
| **`Book IR` (`book_content.db`)** | **0 строк кода** | Описан только проектно в `docs/02_ARCHITECTURE/04_INTERNAL_BOOK_MODEL.md` |
| **`Book Navigation Engine` (`BNE`)** | **0 строк кода** | Существует только как архитектурный пробел/предложение (`GAP-16..20` в `15_`) |
| **Производственный `Book Search Core` / FTS5** | **0 строк кода** | В `src/prototype/bookSearch.ts` — только демонстрационный линейный поиск по `DEMO_BOOK` (`string.indexOf` с `ё→е`); SQLite FTS5 в ABB не реализован |
| **Тестовые `.bpkg`-фикстуры в ABB** | **0 файлов** | Для автономного тестирования на стороне BRN используется `examples/fixtures/intro_mechanics_test_book.pdf` (генерация `.bpkg` на лету в `stage1.test.ts`), в ABB фикстур нет |

---

## 3. Противоречия в `ABB_CURRENT_STATE_REPORT.md` по сравнению с фактическим состоянием

Прямая сверка `/ABB_CURRENT_STATE_REPORT.md` (99 строк) с текущим workspace (`/app/applet` ≈ `63039837`) выявила **4 конкретных расхождения**:

1. **Устаревшая версия UI-концепта:** `ABB_CURRENT_STATE_REPORT.md` (строки 62, 78, 89) утверждает, что в `src/` размещён прототип **`ABB Reader UI Concept 2.0`**, тогда как фактический код в `src/` и `CHANGELOG.md` (`[0.3.4-arch]`) — это **`ABB Reader UI Concept 2.1`** (`LayoutModeSwitcher.tsx`, `coverProvenance.ts`, `preflightModel.ts`).
2. **Неполный учёт unit-тестов:** отчёт (строки 62, 79) указывает **`12 / 12`** тестов по 3 файлам (`bookSearch.test.ts`, `openingPolicy.test.ts`, `adaptiveLayout.test.ts`), пропуская реально существующие **`coverProvenance.test.ts` (3 теста)** и **`preflightModel.test.ts` (3 теста)**. Фактический прогон даёт **`18 / 18`** тестов по 5 файлам.
3. **Устаревшая идентификация решений и коммитов:** отчёт (строки 16, 41, 88) ссылается на базу `4c4f97e7` и утверждённые `ABB-D01..D08`, не отражая коммит `main` `63039837`, утверждённые владельцем `ABB-D09` и `ABB-D10` (отражённые в `README.md`, `CHANGELOG.md` `[0.3.3-arch]`/`[0.3.4-arch]`, `ABB_DECISION_REGISTER.md`), а также предложения `PROP-11..PROP-13` (`ABB-D11-Proposal`).
4. **Неактуальное примечание о BRN и повторных проверках:** строка 18 указывает «BRN не клонировался повторно в рамках текущей сессии»; в рамках настоящего аудита `ABB-0a.0` живые ветки ABB и BRN проверены напрямую. Зафиксированные ранее в `ABB_SANDBOX` ошибки `19 240` / `19 238` корректно помечены в отчёте как исторический прогон (повторный прогон `Ajv2020` в ABB невозможен без установки `ajv` и сборки `.bpkg` из BRN).

---

## 4. Аудит `Book Search Core v1.0` и `ABB Reader UI Concept 2.1` (`Task E`)

### 4.1. `Book Search Core v1.0` (`proposal/book-search-core-v1` @ `18f2190b` + `ABB_BOOK_SEARCH_INTEGRATION_REVIEW.md`)

- **Классификация статуса:** **`PROPOSED`** (концептуальный проект + архитектурный обзор; кода в ABB нет).
- **Границы v1 (соответствуют позиции владельца):** одно-книжный автономный поиск строго без сети (`M1`) по 5 фундаментальным источникам:
  1. Карточка книги и библиографический паспорт (`passport/metadata.json`);
  2. Оглавление (`toc.json`);
  3. Названия глав, разделов и подразделов;
  4. Заголовки и подзаголовки тем;
  5. Основной текст (`effective_text` в `content/book-source.json`).
- **Что осознанно вынесено за рамки v1:** поиск по формулам, таблицам, рисункам/схемам (`M2` / `FULL`) и семантический/векторный поиск (`M3` / `EXT`).
- **Обязательные инварианты, отражённые в предложении и обзоре:**
  - поисковый индекс (`search.db` или локально перестроенный FTS5) — строго производное read-only представление (`Derived Read-Only`), не источник истины (`ABB-D06`);
  - каждый результат сохраняет связь с неизменённым `node_id`, физической страницей PDF (`page_index`), `bbox` и статусом реконструкции (`RECONSTRUCTED`, `UNCERTAIN` и др.) с переходом к тексту и `source.pdf`;
  - при наличии только усечённых `text_excerpt` (без полного текста) система обязана честно диагностировать ограничение (`SRCH-010`), не выдавая поиск за полный (`ABB-D07`);
  - стратегия `packaged-first, rebuild-if-possible` прямо стыкуется с открытым вопросом **`G0-06` (`OD-03`)** без изменения контракта BRN; технический выбор Android SQLite runtime (`system` vs `androidx.sqlite:sqlite-bundled` из-за отсутствия FTS5 на части устройств API 24+) и единая свёртка `ё→е` отнесены к безкодовому `M0 Audit`.

### 4.2. `ABB Reader UI Concept 2.1` (`src/` @ `63039837`)

Прототип в `src/` проверен построчно (`App.tsx`, `Screen1BookCard.tsx`, `Screen2Reader.tsx`, `Screen4Search.tsx`, `CompletenessNoticeBanner.tsx`, `src/prototype/*.ts`):

- **Что соответствует утверждённым принципам владельца:**
  - **`ABB-D06` (`G0-01`):** восстановленные фрагменты (`Screen2Reader.tsx:300-320`) выделены мягким салатово-лаймовым фоновым маркером (`bg-[#DDF5BE]`) со значком `[↺]` (и янтарным `[?]` для `UNCERTAIN`), клик открывает модальное окно (`lines 352-444`) с вырезкой исходного скана, исходным/восстановленным значением, причиной восстановления и кнопкой перехода в оригинал PDF по `pdfPage + bbox`.
  - **`ABB-D07` / `ABB-D08` (`G0-02` / `G0-03`):** неполнота `74% (≤ 80%)` не блокирует книгу; в тексте отображаются явные карточки разрыва оригинала (`gap_notice`) и нераспознанных объектов (`future_extension_notice`), а в `Screen1BookCard` и `Screen7BookStatus` раскрываются отсутствующие страницы (`36`), повреждённые сканы (`12`) и явное согласие заказчика с честной пометкой о некалиброванности метода.
  - **`ABB-D09` (принципы):** `preflightModel.ts` различает 4 исхода Уровня 1 (`REJECT_TECHNICAL`, `WARNING`, `LIMITATION`, `CONSENT_REQUIRED`).
  - **`ABB-D10` (принципы):** 3 класса экранов (`smartphone`, `intermediate`, `tablet`) с опорой на смартфон и расширенной планшетной раскладкой; предупреждение раскрыто на первых 3 открытиях и сворачивается с 4-го (`openingPolicy.ts`), повторно раскрываясь при изменении `materialStateSignature`, причём внутренние переходы внутри книги счётчик открытий не увеличивают.
- **Что обязано оставаться строго в статусе `PROPOSED` / `OPEN` (не выдавать за утверждённое):**
  - **`ABB-D11-Proposal` (`PROP-12`, `Cover-Prov-01`):** 3 состояния обложки (`ORIGINAL_COVER`, `GENERATED_COVER` с обязательной подписью *«Обложка создана для цифрового издания»*, `NO_COVER`) и инвариантность полноты книги (`coverProvenance.ts`).
  - **`PROP-11` (`UI-Adaptive-01b`):** постоянный переключатель `Авто | Смартфон | Планшет` (`LayoutModeSwitcher.tsx`), сохранение в `localStorage` и сами Android `dp`-пороги (не равные `CSS px` `<640 / 640-1023 / >=1024`).
  - **`PROP-13` (`Input-Std-01b`):** конкретная двухуровневая модель (`REJECT | ADMIT | ADMIT_WITH_WARNINGS`) с привязкой согласия к `boundPackageVersion` и `diagnosticReportId` в `preflightModel.ts`.
- **Граница применимости UI-концепта:** `Concept 2.1` служит замороженным эталоном UX и не должен служить источником полей `.bpkg` или импортёра (данные в `bookData.ts` — демонстрационные).
