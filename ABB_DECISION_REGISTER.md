# ABB Decision Register — Единый сводный реестр решений и открытых вопросов

> **Статус документа:** `PROPOSED — FOR OWNER REVIEW`  
> **Правило документа:** ни один исходный файл журналов решений (`docs/10_DECISIONS/DECISIONS_LOG.md` в ABB и `docs/00_PROJECT/DECISIONS_LOG.md` в BRN) не изменялся. Открытые вопросы и проектные предложения **не утверждаются** агентом за владельца.  
> **Источники истины:** ABB `docs/10_DECISIONS/DECISIONS_LOG.md`, `docs/03_BOOKPACKAGE_CONTRACT/{17_,18_,19_}`, `docs/08_GAPS_AND_PROPOSALS/{10_,15_}`; BRN `docs/00_PROJECT/DECISIONS_LOG.md`, `docs/01_ARCHITECTURE/PRODUCTION_QUALITY_ASSESSMENT.md`, `docs/02_BOOKPACKAGE/SCHEMA_ISSUES.md`, `ABB_SANDBOX/{ABB_HANDOVER_CONTEXT.md,BRN_ABB_CONTRACT_RECONCILIATION.md,BRN_ABB_JOINT_INTEGRATION_PLAN.md}`.

---

## 1. Утверждённые решения и действующие инварианты (`APPROVED` / `IMPLEMENTED` / `VERIFIED`)

Изменять эти правила **запрещено** без отдельного отменяющего решения владельца.

### 1.1. Решения архитектуры ABB (`ABB-D01..D05`)

| ID | Суть решения | Статус | Затрагиваемые компоненты |
| :--- | :--- | :---: | :--- |
| **`ABB-D01`** | **Параллельное проектирование контракта:** ABB проектируется как потребитель `.bpkg` до завершения BRN. | `APPROVED` | Вся документация ABB (`01_..19_`) |
| **`ABB-D02`** | **Независимость станков:** ABB работает только через документированный `.bpkg`, не лезет во внутренние каталоги BRN и не дублирует OCR/парсинг PDF. | `APPROVED` | `02_`, `06_`, входной конвейер ABB |
| **`ABB-D03`** | **Единый контракт `.bpkg` с уровнями комплектности:** не плодить несовместимые ZIP-форматы; обязательное ядро + `minimal` / `full` / `extended`. | `APPROVED` | `13_`, `17_`, `schemas/production-bpkg-*` |
| **`ABB-D04`** | **3-уровневая классификация изданий:** раздельные `publication_types[]`, `subject_domains[]` и `bibliographic_classifications[]` (ББК, УДК и др. с сохранением оригинального написания). | `APPROVED` | `14_`, `passport/metadata.json` |
| **`ABB-D05`** | **Раздельные репозитории:** ABB ведётся в отдельном репозитории `Android-Book-Builder-ABB` без самовольной правки BRN. | `APPROVED` | Организация разработки BRN ↔ ABB |

### 1.2. Наследованные и подтверждённые решения BRN (`A1–A9` и `BRN-DEC-01..10`)

| ID | Суть решения | Статус | Влияние на ABB |
| :--- | :--- | :---: | :--- |
| **`A1`** | Обязательный неизменённый `source.pdf` во **всех** производственных `.bpkg` (вкл. `production_lite`). Legacy `compact` запрещён. | `APPROVED` (`IMPLEMENTED` в BRN Stage 1) | `REJECT_MISSING_SOURCE_PDF` при отсутствии или не-`STORE` *(с оговоркой `SD-05`)* |
| **`A2`** | `CHECKED` (зелёный) означает **строго только** проверку человеком по оригиналу; `auto_check` и `human_verification` разделены. | `APPROVED` | Запрет превращения `auto_check: passed` в `CHECKED` и жёсткие инварианты валидации |
| **`A3`** | `LOST` (красный) означает **строго только** подтверждённый дефект оригинала; ошибки ПО получают `processing_state`. | `APPROVED` | Запрет смешения `OCR_ERROR`/`EXTRACTION_ERROR` с `LOST` |
| **`A4`** | `.bpkg` (`Production BookPackage`) и `.brn-workspace.zip` — строго раздельные контейнеры. | `APPROVED` | `REJECT_WORKSPACE_ARCHIVE` в ABB |
| **`A5`, `A8`, `A9`** | *(В `DECISIONS_LOG.md` BRN)*: лимит 10 активных книг, сменный OCR-адаптер, Python-бэкенд резервный. | `VERIFIED` (в BRN) | Не накладывают ограничений на ABB; ABB не привязывается к имени OCR-движка |
| **`A6`** | Ровно **7 независимых групп метрик** в `readiness-report.json` без единого взвешенного процента (`overall_percent`). | `APPROVED` | Паспорт книги и валидация `reports/readiness-report.json` |
| **`A7`** | В `production_full` доп. PDF включены физически (`provenance/sources/*.pdf`); в `production_lite` — метаданные, SHA-256 и `basis_source_id`. | `APPROVED` | `provenance/sources.json`, `human_verification.basis_source_id` |
| **`BRN-DEC-02`, `04`, `08`** | Page-Anchored Model; неизменяемый `raw_text`; строгое разделение Read-Only книги и Read-Write данных читателя (`Room`). | `APPROVED` | `Book IR` (`book_content.db`) vs `Room`, запрет правки оригинала |
| **`BRN-DEC-10`** (`M0.2`) | Заморозка 6 базовых схем `schemas/bookpackage/*.schema.json` M0.2 v1.0.0. | `APPROVED` (`IMPLEMENTED`) | Корневые файлы M0.2 в `.bpkg` не ломаются; правки `ISS-01..12` идут через `M0.2.1` |
| **`D-04`** (BRN Stage 0) | `64-hex` SHA-256 от точных байтов UTF-8 текста без нормализации/обрезки. | `APPROVED` (`IMPLEMENTED` как `computeFullQuoteHash`) | В `17_` §4.2 зафиксирована опечатка про «нормализованный» текст — приоритет за точным UTF-8 *(синхронизация с `Q3/Q3a`)* |
| **`D-05`** (BRN Stage 0) | Автоматическая проверка **никогда** не ставит `human_verification.status = "confirmed"`. | `APPROVED` (`IMPLEMENTED`) | Проверка `humanConfirmedCount === 0` для авто-пакетов |
| **`D-06`** (BRN Stage 0) | Корневой `relations.json` остаётся массивом по схеме M0.2 (`[]` в `minimal`). | `APPROVED` (`IMPLEMENTED`) | `ABB relations-ext.schema.json` (обёртка) переносится в `DEFERRED` / отдельный путь |

---

## 2. Инженерные предложения в статусе `PROPOSED` / `DEFERRED` (ещё НЕ утверждены как стандарт)

| ID | Суть предложения | Где описано | Зависимость от открытых вопросов |
| :--- | :--- | :--- | :--- |
| **`PROP-01`** | Сохранение корня M0.2 + вынос производственных слоёв в `content/`, `structures/`, `navigation/`, `assets/`, `passport/`, `provenance/`, `reports/`. | ABB `DECISIONS_LOG.md`, `13_`, `17_` | Принято как структура Stage 1 в BRN, требует финализации `Draft rev. 3` |
| **`PROP-02`** | Раздельная классификация и ББК/УДК в `passport/metadata.json` без поломки M0.2 `classification.json`. | ABB `14_` | `Q6`, снятие `minItems: 1` в `passport-metadata.schema.json` |
| **`PROP-03`** | 3 уровня отображения формул/таблиц: кроп → оффлайн KaTeX / нативная таблица → `source.pdf`. | ABB `07_` | `OD-01`, `GAP-02`, `GAP-03` |
| **`PROP-04`** | Резервный многофакторный якорь закладок `(source_pdf_sha256, page_index, printed_page_label, bbox, raw_text_hash, quote_hash, text_excerpt)`. | ABB `04_`, `PQA` §10 | Синхронизация правил `node_id` (`PQA-OD-04`) |
| **`PROP-05`** | Включение `search.db` в `minimal` и `full`. | ABB `13_` | **Фактически конкурирует** с более новой рекомендацией в `17_`/`19_`/`Q5` (`OD-03`: ABB индексирует сам, `search.db` опционален) |
| **`GAP-16`, `18`, `19`, `20`** | Введение прослойки `Book Navigation Engine (BNE)` со стеком возврата, явным `UNRESOLVED` / `NOT_FOUND`, `ObjectContextPackage` и эпистемическими метками документов. | ABB `15_` | Требует утверждения до проектирования `ABB-1` |
| **`BRN-PROP-06..10`** | Архитектура PQA `0.2.1-draft` (3 оси, 5 профилей литературы, пропуски 2–4 стр., `continuity_break`, `AI Quarantine`, 7 сценарных правил `node_id` без `TPASS`). | BRN `DECISIONS_LOG.md`, `PQA` | Закрытие `PQA-OD-01..04` |
| **`18_` §10.2** | Изолированный слой переводов на стороне ABB (`Room`: `translation_sets` + `block_translations`), не входящий в обязательный `.bpkg` v1.0. | ABB `18_` | `DEFERRED` (после `ABB-1..ABB-3`) |
| **`ABB_SANDBOX` DEFERRED** | `Book Processing Profile` (`Demand-Driven Reconstruction`) и `Typography Profile` (`font_catalog`, `page_typography`). | BRN `ABB_HANDOVER_CONTEXT.md`, `BRN_BPKG_CONSUMER_SPEC.md` | `DEFERRED` (после синхронизации `Draft rev. 3`) |

---

## 3. Открытые вопросы, требующие решения владельца (`OPEN`)

### Группа 1. Немедленный Gate перед выпуском `Draft rev. 3` и `ABB-0` (контракт BRN ↔ ABB)

| ID | Формулировка вопроса | Затрагиваемые файлы / компоненты | Варианты решения | Технические последствия | Рекомендация *(для владельца)* |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Q1`** *(связан с `SD-01`)* | Использовать в `package-meta.json` явное обязательное `package_variant` (`production_lite \| production_full`) + `completeness_tier` (`minimal \| full \| extended`) вместо опц. `brn_variant_compat`? | `package-meta.schema.json`, `17_`, `19_`, BRN `productionTypes.ts` | **(А)** Два обязательных ортогональных поля `package_variant` + `completeness_tier`<br>**(Б)** Оставить `brn_variant_compat: nullable` только в `OPT` | При (А) убирается двусмысленность приёмки для `lite`/`full` без ломки матрицы пар; при (Б) имя поля в Stage 1 BRN расходится со схемой ABB | **Вариант (А)** (`RECOMMENDED` в `BRN_ABB_CONTRACT_RECONCILIATION.md`). Требует решения владельца перед `Draft rev. 3`. |
| **`Q2`** | Разделять `production_readiness` (`"production" \| "working"`) в `package-meta.json` и `reconstruction_state` (`complete \| partial_ocr_required \| ocr_required \| incomplete`) в `readiness-report.json`? | `package-meta.schema.json`, `readiness-report.schema.json`, BRN `productionExporter.ts` | **(А)** Разделить: `production_readiness` = допуск ABB, `reconstruction_state` = качество OCR/текста<br>**(Б)** Оставить `"ocr_required"` внутри `production_readiness` | При (Б) ABB не сможет отличать завершённый производственный пакет частичного скана от незавершённого черновика `"working"` (риск ложного `REJECT` или потери фильтра) | **Вариант (А)** + запрет ставить `"production"` при 0 блоков текста и 0% OCR. Требует решения владельца перед `Draft rev. 3`. |
| **`Q3` + `Q3a`** | Утвердить раздельный `blocks[].raw_text_hash` (SHA-256 полного UTF-8 `raw_text`, `D-04`) + фрагментный `text_anchor.quote_hash` с **обязательным `target_text_layer: "raw_text" \| "effective_text"`** и запретом тихой автоподмены слоя? | `common.defs.schema.json`, `book-source.schema.json`, `17_` §4.2 (`опечатка!`), `BPKG_IMPORT_VALIDATION.md`, BRN `productionExporter.ts` | **(А)** `target_text_layer` обязателен без default; несоответствие → `REJECT_QUOTE_HASH_UNVERIFIABLE`<br>**(Б)** Неявный default `"raw_text"` с тихим fallback на `effective_text` | Вариант (Б) подменяет проверку привязки к неизменённому оригиналу текстом реконструкции, разрушая доказуемость якоря | **Вариант (А)** (строго при `raw_text === null` якорь явно указывает `effective_text`). Требует решения владельца + правки опечатки `17_` §4.2. |
| **`Q4`** | Как представлять нераспознанные/частичные таблицы и формулы в `minimal` (`book-source.json`)? | `book-source.schema.json`, `18_` §2.2, BRN `productionExporter.ts` | **(А)** `structure_ref` (`file: null`, `entry_present: false`, `parse_state: "absent"`), `asset_refs[]` + опц. `caption` для `figure`; BRN-подсказки `table_summary`/`latex_hint` — убрать или в `x_brn_*`<br>**(Б)** Ввести `table_summary`/`formula_summary` в ядро `minimal` | Вариант (Б) размывает границу `minimal` ↔ `full` и поощряет использование неструктурированных эвристик вместо `structures/*.json` | **Вариант (А)**. Требует решения владельца перед `Draft rev. 3`. |
| **`Q5` / `OD-03`** | Поведение при отсутствии `search.db` в `.bpkg` (`minimal` и `full`) и распределение ответственности по FTS5. | `17_` §8, `19_` §8, `DECISIONS_LOG.md`, `BRN_BPKG_CONSUMER_SPEC.md`, `PROP-05` | **(А)** Отключать поиск без `search.db`<br>**(Б)** Требовать `search.db` от BRN<br>**(В)** `search.db` строго опционален (`"search_fts5"`), а ABB сам индексирует `book-source.json` в FTS5 | (В) устраняет жёсткую связность станков, снимает конфликт `PROP-05` и позволяет ABB развивать поиск (вкл. `semantic_title`) без пересборки `.bpkg` | **Вариант (В)** (единодушно рекомендован в `17_`, `19_` и `ABB_SANDBOX`). Требует явного закрытия `OD-03` владельцем. |
| **`Q6` / `SD-03`** | Политика расширений `^x_[a-z0-9_]+$` на всех вложенных объектах и 3-режимная проверка SemVer (`MINOR`). | Все 13 схем `Draft rev. 2`, `18_` §7–8, `BPKG_SCHEMA_VERSIONING.md` | **(А)** `^x_*` на корневых и расширяемых вложенных объектах + 3-режимный SemVer (`pkg.MINOR > abb.MINOR` пропускает опц. поля данных, но отклоняет неизвестные `capabilities[]`)<br>**(Б)** `additionalProperties: true` везде | В `Draft rev. 2` сейчас баг: `^x_*` нет на вложенных объектах, а `additionalProperties: false` ломает `MINOR`-эволюцию. Вариант (Б) пропускает опечатки в ключах | **Вариант (А)**. Требует решения владельца перед правкой 13 схем. |
| **`OD-06`** | Разрешать ли сборку APK из пакета со статусом `production_readiness: "working"`? | `package-meta.schema.json`, `06_`, `17_`, `BPKG_IMPORT_VALIDATION.md` | **(А)** Запрещать по умолчанию (`REJECT_WORKING_NOT_ALLOWED`), разрешать по `--allow-working` с видимым баннером<br>**(Б)** Принимать только `"production"` | Без (А) усложняется отладка и ручное тестирование черновых книг на реальном устройстве; при (А) со случайным флагом есть риск выпустить черновик, если не ставить жёсткий баннер | **Вариант (А)**. Требует утверждения владельцем до `ABB-0`/`ABB-2`. |
| **`OD-07`** | Официальное утверждение передачи требований контракта (`GAP-01..15`, `GAP-17`, `GAP-21`, `19_`, правок Stage 1 и `ISS-01..12`) в план BRN и момент заморозки `v1.0.0`. | `DECISIONS_LOG.md`, `10_`, `19_`, BRN `Step D` | Утвердить пакетный перевод на `Draft rev. 3` + синхронизацию Stage 1 как единый контракт `Gate` перед `ABB-1` и BRN Этапом 2 | Без явного утверждения BRN и ABB расходятся на уровне схем (`19 240` ошибок `Ajv2020`) | **Утвердить** `Step D` (`Draft rev. 3` → синхронизация BRN Stage 1 → `PASS` в песочнице) до заморозки `v1.0.0`. |

### Группа 2. Контрактные детали `SD-02..SD-06` (`17_` §14)

| ID | Вопрос | Затрагиваемые файлы | Варианты | Технические последствия / рекомендация |
| :--- | :--- | :--- | :--- | :--- |
| **`SD-02`** | Размещение `passport/metadata.json` и корневого `search.db`. | `17_` §1.2, `package-meta.schema.json` | **(А)** Закрепить текущие пути (`passport/metadata.json` и корневой `search.db` ради M0.2)<br>**(Б)** Перенести `search.db` в `indexes/` | Рекомендация **(А)**: нулевая ломка M0.2 и `bpkgBuilder.ts` |
| **`SD-04`** | Судьба расширенных связей и `relations-ext.schema.json` (`ISS-09`). | `relations-ext.schema.json`, M0.2 `relations.schema.json`, `D-06` | **(А)** Сохранить корневой `relations.json` строго массивом M0.2 (`D-06`); `relations-ext` перенести в `DEFERRED` (для `EXT` — новый путь `content/relations-ext.json`)<br>**(Б)** Перезаписать `relations.json` объектом | Вариант (Б) нарушает `D-06` и ломает M0.2; обязателен вариант **(А)** |
| **`SD-05`** | Реакция ABB, если `source.pdf` в `.bpkg` сжат `DEFLATE`, а не `STORE`. | `06_`, `17_` §1.3, `BPKG_IMPORT_VALIDATION.md` | **(А)** `REJECT_MISSING_SOURCE_PDF` / `E_SOURCE_PDF_NOT_STORE`<br>**(Б)** `WARN` + принудительная распаковка/переупаковка в `STORE` внутри APK | Для APK `source.pdf` всё равно извлекается или перекладывается (`noCompress`), но нарушение `STORE` в `.bpkg` говорит о поломке сборки BRN. Требует выбора владельца (`REJECT` строже и чище). |
| **`SD-06`** | Эталонный синтетический пакет и критерий выхода `ABB-0`. | `11_`, `18_` §9 (`TC-01..TC-24`), BRN `Stage 1` | Объединить проверку на реальном `.bpkg` из BRN (`intro_mechanics_test_book.pdf`) и синтетической книге-фикстуре (`ABB-0`) со всеми крайними случаями (`T1..T9`, `LOST`, `OCR_REQUIRED`, `CHECKED`, `UNCERTAIN`) | Real-PDF фикстура проверяет связку с BRN, а синтетическая фикстура покрывает поля, которых нет в 24-стр. учебнике механики. Рекомендация: **оба набора** в `ABB-0`. |

### Группа 3. Открытые вопросы PQA BRN, затрагивающие ABB (`PQA-OD-01..04`)

| ID | Формулировка | Затрагиваемые файлы / компоненты | Варианты | Последствия и рекомендация |
| :--- | :--- | :--- | :--- | :--- |
| **`PQA-OD-01`** | Размещение расширенного отчёта PQA при сохранении запрета `A6` на единый % в `readiness-report.json`. | `reports/readiness-report.json`, предлагаемый `reports/pqa-report.json`, `05_` (экран «О книге») | **(А)** Отдельный опциональный `reports/pqa-report.json` (или `x_brn_pqa`) с профильными вердиктами и блокерами<br>**(Б)** Только категориальные статусы без профильного индекса | ABB должен знать, ожидать ли опциональный `pqa-report.json` (и отображать ли профильные блокеры вроде `NOT_SUITABLE` для справочника в карточке книги). Рекомендуется **(А)** с жёстким запретом переносить профильный балл в `readiness-report.json`. |
| **`PQA-OD-02`** | Контрактное представление `missing_page_gaps`, `continuity_break` и `AI Quarantine` (`ai_proposals`). | `book-source.schema.json`, `page-map.schema.json`, `Book IR` в ABB | **(А)** Временно через `x_brn_*` в `v1.0` до переноса в `MINOR 1.1`<br>**(Б)** Сразу добавить в `Draft rev. 3` | Чтобы не задерживать стабилизацию `v1.0`, разумнее **(А)** в `1.0` (`x_brn_continuity_break`, `x_brn_ai_proposals`), а `MINOR 1.1` оформить после прохождения `Stage 1`. Без этого ABB в `v1.0` игнорирует эти поля или требует явной поддержки `x_brn_continuity_break` для UI-предупреждения о разрыве текста. |
| **`PQA-OD-03`** | Стратегия профиля по умолчанию при `publication_types: []` и визуальная подача `[↺]` / `[AI?]` / `[⊕]` без нарушения цветовой легенды `A2/A3`. | `05_ANDROID_APP_SPEC.md` (стр. 51: **конфликт! Там указан «Синий / жёлтый» для `RECONSTRUCTED`**), `14_`, `PQA` §7 | **(А)** Без новых цветов (оставить только 4 цвета `A2/A3`: обычный/зелёный/жёлтый/красный + серо-оранжевый техн., а `[↺]`/`[AI?]`/`[⊕]` подавать не-цветовыми значками/бейджами)<br>**(Б)** Утвердить отдельный цвет (напр. синий) для `RECONSTRUCTED` | **Прямое внутреннее противоречие ABB:** `05_ANDROID_APP_SPEC.md` (строка 51) уже упоминает «Синий / жёлтый» для `RECONSTRUCTED`, что прямо запрещено `PQA` `R2` до решения владельца! Требуется явный выбор владельца и правка `05_`. |
| **`PQA-OD-04`** | Калибровка профильных блокеров и порогов 7 сценарных правил `node_id` (`IoU`, `Jaccard`, `norm_bbox_distance <= 0.15`, отрыв `0.15`). | `PQA` §10.2, `18_` §5.1 (`merge` old vs new ID!), BRN `node_id` reconciliation, ABB перепривязка закладок | Откалибровать на 10–20 реальных книгах (категории 1–5) после Stage 1; **также синхронизировать `18_` §5.1 проход 4** с правилом PQA *«`merge` всегда даёт строго новый `new_id`»* | До калибровки числовые пороги имеют статус `PROVISIONAL / UNCALIBRATED` и запрещены как жёсткий норматив для безусловного авто-переноса ID/закладок. |

### Группа 4. Реализационные решения ABB, отложенные до закрытия контракта (`OPEN — DEFERRED`)

| ID | Вопрос | Варианты | Влияние на дорожную карту | Рекомендация |
| :--- | :--- | :--- | :--- | :--- |
| **`OD-01`** | Стек Android-приложения | **(А)** Kotlin + Jetpack Compose + Material 3 *(bundled SQLite FTS5 + `PdfRenderer` + оффлайн KaTeX/кропы)*<br>**(Б)** Flutter *(если обязателен iOS)* | Не блокирует `ABB-0` (валидатор/контракт), **полностью блокирует старт `ABB-1`**. | **Вариант (А)** (согласован с `07_`, минимальный размер APK ~8–14 МБ поверх `.bpkg`, прямая работа с `PdfRenderer` и FTS5). |
| **`OD-02`** | Язык CLI-оркестратора ABB (`abb verify-bpkg`, `build`, `batch`) | **(А)** TypeScript / Node.js 22 *(общий стек с `ABB_SANDBOX` и BRN)*<br>**(Б)** Kotlin/JVM *(общий стек с Gradle/Android)* | Не блокирует `ABB-0` прототип на Node, **блокирует старт `ABB-2`**. | **Вариант (А)** для быстрого переиспользования `Ajv2020`/контрактных проверок в `ABB-0`/`ABB-2`, либо **(Б)** если приоритет — единый JVM-рантайм с Gradle. |
| **`OD-04`** | Модель ключей и доступа для опционального внешнего ИИ | **(А)** Отложить в строго оффлайн-MVP (`ABB-1..ABB-4`)<br>**(Б)** BYOK на устройстве (`EncryptedSharedPreferences`)<br>**(В)** Собственный прокси | Не блокирует `ABB-0..ABB-4`, **блокирует `ABB-5`** (`aiEnabled` flavor). | **Вариант (А)** для MVP `ABB-1..ABB-4`, затем выбор (Б) или (В) перед `ABB-5`. |
| **`OD-05`** | Префикс `applicationId` (напр. `io.github.<user>.books.b<hash>`) и политика хранения release-keystore | Задать доменный префикс и правило подписи (общий keystore издателя vs debug-only на раннем этапе) | Нужно зафиксировать **до** выпуска первых тестовых APK в `ABB-1`/`ABB-2`, чтобы сохранить обновления поверх (`AC-A10`). | Задать стабильный доменный префикс до `ABB-1` и использовать единый release-keystore вне git для дистрибуции. |

### Группа 5. Замороженные замечания M0.2 (`ISS-01..ISS-12` / `GAP-12` → `M0.2.1`)

| Группа ID | Суть замечаний в `schemas/bookpackage/*.schema.json` BRN | Статус | Блокирует ли `ABB-0` / `ABB-1`? |
| :--- | :--- | :---: | :--- |
| **`ISS-01`, `ISS-02`** | Пустой `text_anchor` (без `block_id`/`quote_hash`/`char_*`); инвертированный/нулевой `bbox` (`x1 <= x0`) не отклоняется схемой M0.2. | `OPEN` (до `M0.2.1`) | **Нет, если** ABB опирается на `content/book-source.json` + программный валидатор (но должно быть закрыто в `M0.2.1` по `OD-07`). |
| **`ISS-03..ISS-08`, `ISS-10`, `ISS-11`** | `language ∈ languages`, `if/then` для `custom`/`custom_type`, `additionalProperties` в M0.2, regex путей (`STRICT_RELATIVE_PATH_RE`), RFC 3339 `FormatChecker`, проверка полноты `package-integrity.json`, непустой `toc.title`. | `OPEN` (до `M0.2.1`) | Частично уже строже проверяются в `bookPackageValidator.ts` BRN; **требуют закрытия на уровне схем/L2 валидатора**. |
| **`ISS-09`, `ISS-12`** | Отсутствие `evidence_anchor` в строгом `relations.schema.json` и неструктурированный `nodes[].metadata`. | `OPEN` (`DEFERRED` для `MIN`) | Относится к `M2+` / `EXT`; при сохранении `relations.json = []` (`D-06`) **не блокирует `ABB-0..ABB-2`**. |
