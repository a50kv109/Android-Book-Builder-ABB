# ABB Sandbox Setup Report — Stage 1

**Проект:** Android Book Builder (ABB) — экспериментальная интеграция `BPKG v1.0.0 → ABB Book IR → Reader`  
**Дата:** 2026-12-29  
**Режим:** строгая изоляция внутри `ABB_SANDBOX/` без изменения рабочего кода ABB, BRN, замороженных схем M0.2 и `BPKG_V1_0_0_PROPOSAL/`.

## 1. Исходные репозитории и версии (read-only)

| Репозиторий | URL | Ветка | Commit SHA | Роль |
| --- | --- | --- | --- | --- |
| ABB (Станок №2) | `https://github.com/a50kv109/Android-Book-Builder-ABB` | `main` | `13839cdfd9c60d4c372745b6bd8218627666fa62` | Неизменённый апстрим (`v0.3.5-arch`, `ABB Reader UI Concept 2.1`) |
| BRN (Станок №1) | `https://github.com/a50kv109/Book-Reconstruction-Navigator-BRN-` | `main` | `03def74a1f5910f2bc45345fefe3fbd65c604662` | Источник `BPKG_V1_0_0_PROPOSAL/` и реального 24-стр. PDF `intro_mechanics_test_book.pdf` |

Временные клоны (`/tmp/abb-stage1`, `/tmp/brn-stage1`) удалены после генерации тестовых пакетов и проверки `diff -qr`.

## 2. Структура `ABB_SANDBOX/`

- `ABB_SANDBOX/abb-upstream/` — неизменённая копия ABB `13839cdfd9c60d4c372745b6bd8218627666fa62` (без `.git`).
- `ABB_SANDBOX/contract/` — побайтовая неизменённая копия `BPKG_V1_0_0_PROPOSAL/` из BRN `03def74a1f5910f2bc45345fefe3fbd65c604662` (7 JSON-схем Draft 2020-12, спецификации, `AUDIT/`, `CORRECTION_ROUND_1/`, `examples/`).
- `ABB_SANDBOX/abb-integration/`:
  - `m02-schemas/` — 6 замороженных схем M0.2 (только для справки/аудита, не изменялись).
  - `package.json` — изолированные зависимости (`ajv ^8.17.1`, `ajv-formats ^3.0.1`, `@types/node ^22.14.0`, `tsx ^4.21.0`, `typescript ^5.8.2`).
  - `tsconfig.json` — строгий TypeScript (`strict: true`, `allowImportingTsExtensions: true`, `noEmit: true`).
  - `src/` — экспериментальный импортёр, адаптеры Book IR / SQLite FTS5 / ReaderModel, генератор фикстур, CLI и `stage1.test.ts`.
  - `reader-preview/` — изолированный HTML/JS-предпросмотр Book IR (не трогает рабочий `/src/`).
- `ABB_SANDBOX/test-data/` — 2 сырых и 2 обновлённых до `BPKG v1.0.0` реальных 24-страничных `.bpkg` + 16 синтетических негативных/граничных пакетов.
- `ABB_SANDBOX/reports/` — 7 отчётов Stage 1.

## 3. Проверка среды выполнения

- **Node.js:** `v22.24.0` с встроенным `node:sqlite` (`DatabaseSync`, `readOnly: true`; выводит штатное `ExperimentalWarning: SQLite`).
- **Python:** `3.11.2` (`sqlite3 3.40.1` + `FTS5`).
- **Менеджер пакетов:** `npm install --prefix ABB_SANDBOX/abb-integration` (12 пакетов).
- **Примечание:** рабочий `package.json`, `/src/`, `/schemas/`, `/docs/`, `README.md`, `CHANGELOG.md` в корне не затрагивались. `git commit` / `git push` не выполнялись.

## 4. Контроль изоляции

- `diff -qr` рабочего корня ABB против `/tmp/abb-stage1` (исключая `node_modules`, `dist`, `.git`, `.aistudio`, `ABB_SANDBOX`, `bun.lock`): **0 расхождений**.
- `diff -qr ABB_SANDBOX/contract /tmp/brn-stage1/BPKG_V1_0_0_PROPOSAL`: **0 расхождений (побайтово идентично)**.
- Android / Kotlin / Gradle / `.apk` файлов в рабочем репозитории ABB: **0**.

## 5. Известное ограничение по данным

Крупный 248-страничный пакет `book_5a1235f128f9df15` отсутствует в репозиториях и в контейнере — **не тестировался**. Вместо него в песочнице сгенерированы и проверены реальные 24-страничные `.bpkg` из неизменённого кода BRN Stage 1 (`03def74a`) по `examples/fixtures/intro_mechanics_test_book.pdf`.
