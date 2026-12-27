# 10. Перечень выявленных пробелов в материалах BRN и предложения к контракту

> **Принцип:** ABB **не меняет** схемы BRN самостоятельно и **не дублирует** реконструкцию. Ниже сформулированы конкретные, приоритизированные требования к контракту `Production BookPackage` (`.bpkg`), которые предлагается рассмотреть владельцу проекта для включения в этапы BRN.

---

## 1. Реестр пробелов (`GAP-01` .. `GAP-15`)

### Приоритет P0 — Блокирующие для автономного приложения книги

| ID | Пробел в BRN | Где подтверждено | Что нужно добавить в `.bpkg` (предложение) | Какую функцию ABB открывает |
| :--- | :--- | :--- | :--- | :--- |
| **`GAP-01`** | **Отсутствует полный текст книги в `.bpkg`** (`nodes.json` обрезает `text_excerpt` до 320 символов) | `bpkgBuilder.ts:142–159`, `readerRecovery.ts` | JSON Schema + файл **`content/book-source.json`** с полными полями: `order_index`, `node_id`, `parent_section_id`, `kind`, `heading_level`, `role_tag` (`body`/`running_header`/`page_number`), `raw_text` (неизменяемый), `effective_text` (актуальный), `dehyphenation_edits[]`, `page_index`, `printed_page_label`, `source_model_revision`. | Полноценное Reflow-чтение, копирование, скрытие колонтитулов, контекст для ИИ |
| **`GAP-04`** | **Нет JSON-схем и реализации новых файлов `Production BookPackage`** (`package-meta.json`, `passport/metadata.json`, `provenance/sources.json`, `provenance/source-mapping.json`, `reports/readiness-report.json`) | Отсутствуют в `schemas/` и `src/` | Опубликовать версионированные JSON Schema (Draft 2020-12) в `schemas/bookpackage/` (или `schemas/production/1.0.0/`) и реализовать их экспорт в `bpkgBuilder.ts`. | Безопасная приёмка ABB (отсечение `.brn-workspace.zip` и legacy `compact`), экран Паспорта, 7 групп метрик, предупреждения |
| **`GAP-06`** | **Нет раздельных полей достоверности A2–A3 в `.bpkg`** (`reliability_status`, `processing_state`, `auto_check`, `human_verification`) | `bpkgBuilder.ts` пишет только M0.2 (`verified`/`unverified`/`ambiguous`) | В каждом узле `content/book-source.json` передавать строгий объект `{ reliability_status, processing_state, auto_check, human_verification }` с `origin`, `verified_by`, `verified_at`, `source_pdf_sha256`, `extraction_version`. | Честная цвето-символьная индикация «Проверено человеком» vs «Распознано» vs техн. ошибки (`OCR_REQUIRED` ≠ `LOST`) |

### Приоритет P1 — Критические для научных, технических и учебных книг

| ID | Пробел в BRN | Где подтверждено | Что нужно добавить в `.bpkg` (предложение) | Какую функцию ABB открывает |
| :--- | :--- | :--- | :--- | :--- |
| **`GAP-02`** | **Отброшены строки таблиц (`rows[]`) и нет кропов таблиц** | `bpkgBuilder.ts:150–152` пишет только `headers` и `row_count` | В `structures/tables.json` (или `content/book-source.json`) для таблиц хранить `headers[]`, `rows[][]` (с опциональными `colspan`/`rowspan`, `continued_from_table_id`, `cell_confidence`), `raw_text`, **и** обязательно прикладывать PNG-кроп в `assets/tables/<node_id>.png` (`asset_crop_path`). | Нативное отображение/копирование таблиц + надёжный fallback на оригинал |
| **`GAP-03`** | **Только слабый эвристический `latex_hint` (≤ 140 симв.) для формул** | `readerBuilder.ts:92–116`, `bpkgBuilder.ts:144–148` | В `structures/formulas.json` (или `content/book-source.json`) хранить `raw_text` (без обрезки!), `latex` (если получен), `math_format` (`"raw_text"|"latex_heuristic"|"latex_verified"|"mathml"`), `display_mode` (`inline`|`block`), **и** обязательный PNG/SVG-кроп в `assets/formulas/<node_id>.png`. | Качественный оффлайн-рендеринг (KaTeX) + гарантированно точный кроп оригинала |
| **`GAP-05`** | **Метаданные страниц M1.4 (`rotation`, `coverage`) не экспортируются в `.bpkg`** | `bpkgBuilder.ts` не пишет массив `pages[]` | Добавить `navigation/page-map.json`: `page_index`, `printed_page_label`, `rotation_deg` (`0/90/180/270`), `coverage_classification`, `page_width_pt`, `page_height_pt`, `has_encoding_warning`, `node_ids[]`. | Точная подсветка `bbox` на повёрнутых сканах, обратный переход PDF → текст |
| **`GAP-07`** | **Нет обложки (`cover.*`), схем и `assets/catalog.json` в архиве** | `bpkgBuilder.ts:242–258` копирует только `page_NNN_img_M.png` | Включать `assets/cover.png` (или `.webp`) с указанием `manifest.cover_path`, кропы таблиц/формул/схем и реестр `assets/catalog.json` (`asset_path`, `kind`, `sha256`, `width`, `height`, `node_id`, `bbox`). | Adaptive Icon приложения, полноценный реестр иллюстраций/схем, проверка целостности ассетов |
| **`GAP-09`** | **Нестабильные порядковые `node_id` (`p{page}_b{idx}`)** | `pdfExtractionEngine.ts`, разд. 10 дорожной карты BRN | Обеспечить устойчивый `node_id` (или `navigation/id-aliases.json` при перевыпуске `.bpkg`) + обязательный `quote_hash` в `text_anchor` для резервной привязки закладок. | Сохранение закладок, заметок и AI-анализов при обновлении книги |
| **`GAP-13`** | **Тип издания и тематическая область смешаны в `classification.json → categories[]`** | `schemas/bookpackage/classification.schema.json` | Вынести раздельные расширяемые массивы `publication_types[]`, `subject_domains[]`, `topics[]` и опц. `genre` в `passport/metadata.json` (подробно — [`14_BOOK_CLASSIFICATION_AND_PROFILING.md`](../04_BOOK_CLASSIFICATION/14_BOOK_CLASSIFICATION_AND_PROFILING.md)). | Профилирование Android-приложения (учебник/справочник/художественная/нормативная/словарь) |
| **`GAP-14`** | **Отсутствуют библиографические классификационные индексы (ББК, УДК и др.)** | 0 совпадений в `schemas/`, `src/` и `docs/` BRN (`e985fce`) | Добавить расширяемый массив `bibliographic_classifications[]` (`scheme`: `BBK`/`UDK`/`DDC`/`LCC`/`CUSTOM`, `raw_value` с сохранением оригинала, `normalized_value?`, `source`, `source_page_index?`, `verification_status`). | Библиографический паспорт, точная классификация технических и научных изданий |

### Приоритет P2 — Важные для качества, масштаба и чистоты контракта

| ID | Пробел в BRN | Где подтверждено | Что нужно добавить в `.bpkg` (предложение) | Какую функцию ABB открывает |
| :--- | :--- | :--- | :--- | :--- |
| **`GAP-08`** | **`relations.json` всегда пуст (`[]`) и расхождение по `evidence_anchor` (`ISS-09`)** | `bpkgBuilder.ts:226`, `SCHEMA_ISSUES.md` | Владельцу решить судьбу `evidence_anchor` в `relations.schema.json`; наполнение — этап M2+. | Интерактивные перекрёстные ссылки, карточки определений |
| **`GAP-10`** | **Неопределённость по `search.db` в профиле `production_lite`** | `BRN_ARCHITECTURE_ALIGNMENT_AND_REVISED_ROADMAP.md` (разд. 3–4) | Рекомендовать включение `search.db` как стандартное для обоих профилей `production_full` и `production_lite` (для 24–300 стр. он занимает единицы МБ и уже проверен), либо утвердить политику `OD-03`. | Быстрый оффлайн-поиск без переиндексации в ABB |
| **`GAP-11`** | **Жёсткие лимиты `safeZip.ts` в памяти (512 файлов / 128 МБ)** | `src/lib/bpkg/safeZip.ts:25–29` | Перейти на потоковую запись/чтение ZIP для `Production BookPackage` (или явно зафиксировать верхние лимиты контракта для книг 300–800 стр.). | Выпуск крупных сканированных учебников и монографий |
| **`GAP-12`** | **12 открытых замечаний в замороженных схемах M0.2 (`ISS-01..ISS-12`)** | `docs/02_BOOKPACKAGE/SCHEMA_ISSUES.md` | Закрыть в M0.2.1: обязательность полей в `textAnchor` (`ISS-01`), валидный `bbox` (`ISS-02`), `language ∈ languages` (`ISS-03`), `if/then` для `custom` (`ISS-04`, `ISS-05`), единый `pattern` путей (`ISS-07`, синхронный с `bookPackageValidator.ts`), RFC 3339 `date-time` (`ISS-08`), непустой `toc.title` (`ISS-11`), политику `additionalProperties` (`ISS-06`). | Исключение расхождения между Python/TS/Kotlin-валидаторами и схемами |
| **`GAP-15`** | **Неполная выгрузка библиографических полей (`year`, `publisher`, `isbn`, `edition`)** | `year` отсутствует в `manifest.schema.json`; `bpkgBuilder.ts` не пишет `publisher`/`isbn`/`edition` | Включить `year` (nullable), `publisher`, `city`, `edition`, `isbn`, `other_identifiers[]` в `passport/metadata.json` с поддержкой `null` (не выдумывать!) и флага `human_verified`. | Полный библиографический паспорт и цитирование |

> **Замечание по согласованности документации BRN:** в `LICENSE` и `package.json` указана лицензия `Apache-2.0`, однако в `docs/06_VERIFICATION/KNOWN_LIMITATIONS.md` (п. 8) всё ещё значится ожидание выбора владельца (`Apache-2.0` или `MIT`). Рекомендуется синхронизировать это при закрытии Этапа 0 BRN.

---

## 2. Вопросы, требующие решения владельца проекта (`OD-01` .. `OD-07`)

Ниже перечислены решения, которые **не были приняты за владельца** и блокируют переход к реализации:

| ID | Решение владельца | Варианты | Влияние |
| :--- | :--- | :--- | :--- |
| **`OD-01`** | **Целевой стек Android-приложения** | **(А, рекомендация)** Kotlin + Jetpack Compose + Material 3 / **(Б)** Flutter (если нужен iOS) | Определяет весь шаблон `Universal Android Runtime` |
| **`OD-02`** | **Язык CLI-оркестратора ABB** | **(А)** TypeScript / Node.js 22 (единый стек с BRN и `safeZip`) / **(Б)** Kotlin/JVM (единый стек с Gradle/Android) | Упрощение сопровождения и переиспользования валидатора |
| **`OD-03`** | **Поведение ABB, если в `production_lite` отсутствует `search.db`** | **(А)** Отключать поиск / **(Б)** Требовать `search.db` от BRN / **(В)** Разрешить ABB *только* индексировать готовый `content/book-source.json` в FTS5 (без изменения текста!) | Чистота разделения ответственности vs удобство |
| **`OD-04`** | **Модель API-ключей для опционального анализа нейросетью** | **(А)** Строго оффлайн в MVP, AI отложить / **(Б)** BYOK (пользователь вводит свой ключ на устройстве) / **(В)** Собственный прокси-сервер издателя | Безопасность, бюджет, приватность и отсутствие `INTERNET` в базовых сборках |
| **`OD-05`** | **Префикс `applicationId` и стратегия подписи (keystore)** | Задать доменный префикс (напр., `io.github.<user>.books`) и политику хранения общего release-keystore | Возможность обновлять выпущенные APK через годы |
| **`OD-06`** | **Допустимость сборки APK из пакета `production_readiness: "working"`** | **(А)** Разрешить с флагом `--allow-working` и постоянным баннером / **(Б)** Разрешить только `"production"` | Баланс между тестированием черновиков и качеством релизов |
| **`OD-07`** | **Выравнивание контракта BRN** | Разрешить ли включение `GAP-01..GAP-07` в ближайшие этапы BRN (`Этап 0–3`) и закрытие `ISS-01..ISS-12` (M0.2.1)? | Блокирует переход от проектирования ABB к фазе `ABB-1` |
