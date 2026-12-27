# 08. Модель шаблонов и сборки множества приложений

## 1. Архитектура «Единый движок + индивидуальный пакет данных»

Чтобы выпускать десятки и сотни независимых Android-приложений без копирования кода:

```text
  runtime-templates/
  ├── v1.0.0/  (замороженный артефакт Universal Android Runtime, подписанный SHA-256)
  │   ├── core-reader/        (Reflow, PDF, sync, accessibility)
  │   ├── core-data/          (Book IR reader, FTS5, Room user DB)
  │   ├── core-passport/      (Паспорт, 7 групп метрик, индикаторы)
  │   ├── feature-ai-bridge/  (опциональный Gradle productFlavor: offlineOnly | aiEnabled)
  │   └── app-shell/          (тонкая оболочка с точками подстановки build-config)
  └── v1.1.0/  (следующее поколение движка, совместимое с schema_version 1.x)
```

Каждая книга собирается как **независимый инстанс** шаблона:

```text
Book_A.bpkg + config_A.json + Runtime v1.0.0  ──▶  com.digitalbook.<hash_A>  (Book_A.apk)
Book_B.bpkg + config_B.json + Runtime v1.0.0  ──▶  com.digitalbook.<hash_B>  (Book_B.apk)
Book_A.bpkg + config_A.json + Runtime v1.1.0  ──▶  com.digitalbook.<hash_A>  (Book_A_v2.apk, обновление поверх!)
```

---

## 2. Идентичность и индивидуальные метаданные каждой книги

| Параметр Android | Правило генерации | Инвариант |
| :--- | :--- | :--- |
| **`applicationId`** | `<namespace_prefix>.b<first_12_hex(book_id)>` *(напр., `org.example.books.b15d6c47d8843`)* | Детерминирован от `book_id` (т.е. от SHA-256 основного `source.pdf`). **Всегда валиден** (только латиница, цифры, точка; сегмент начинается с буквы `b`!). Префикс домена задаётся владельцем (`OD-05`). |
| **`app_name` (label)** | Переопределение из `build-config.json` либо `manifest.title` (с безопасным усечением и экранированием XML) | Корректная кириллица и спецсимволы (`&`, `<`, `'`) |
| **Иконка (`Adaptive Icon`)** | Из `manifest.cover_path` (если включена в `.bpkg`) или из `build-config.override_icon` либо генерируемая типографическая обложка по умолчанию (`title` + детерминированная палитра от `book_id`) | Без ручной правки шаблона |
| **`versionCode` (монотонный int)** | `RT_MAJOR*1_000_000 + RT_MINOR*10_000 + BOOK_REV*100 + BUILD_PATCH` *(или явно передаётся из реестра релизов)* | **Строго возрастает** при любом обновлении APK той же книги (обязательное требование Android!) |
| **`versionName`** | `<book_content_ver>+rt<runtime_ver>` *(напр., `1.0+rt1.0.0`)* | Понятна читателю и поддержке |
| **Флаги функций** | `feature_flags.json` из Stage 3 (`has_search`, `has_figures`, `has_structured_tables`, `has_latex_formulas`, `ai_enabled`, `is_working_draft`) | Конфигурация без перекомпиляции разных веток кода |

---

## 3. Стратегия подписи (Signing & Keystore)

Критическое правило Android: **обновление приложения поверх уже установленной книги возможно только при совпадении ключа подписи.**

- **Debug-сборка (тестирование):** локальный debug-keystore, явная пометка в `build-report.json` (`"signed_mode": "debug"`).
- **Release-сборка (распространение):** keystore **никогда** не хранится в git-репозитории или внутри `.bpkg`. Передаётся исключительно через переменные окружения (`ABB_KEYSTORE_PATH`, `ABB_KEYSTORE_ALIAS`, секреты паролей) или внешний secret-manager.
- **Один общий keystore vs индивидуальный на книгу:** рекомендуется **единый release-keystore издателя** (или управляемая схема с Google Play App Signing), чтобы гарантированно перевыпускать обновления сотен книг через годы. Обязательно резервное хранение ключа и его SHA-256 fingerprint в реестре выпусков.

---

## 4. Четырёхмерное версионирование

В системе независимо версионируются четыре слоя:

| Версия | Где хранится | Что означает изменение |
| :--- | :--- | :--- |
| **`bpkg_schema_version`** | `manifest.json` | Формат контракта BRN → ABB (`1.x` совместимы обратно; смена `MAJOR` требует нового парсера ABB) |
| **`runtime_version`** | `runtime-templates/<ver>/` | Версия движка чтения (UI, PDF, FTS5, багфиксы) |
| **`abb_version`** | `ABB` | Версия самого станка-сборщика (конвейер, валидаторы, генератор ресурсов) |
| **`user_db_version`** | `Room` внутри APK | Схема закладок, заметок и записей анализа ИИ (автоматическая миграция при обновлении APK **без потери данных читателя**) |

---

## 5. Независимое обновление станка ABB и выпущенных приложений

1. **Выход нового Runtime (напр. `1.0.0 → 1.1.0`):**  
   Из неизменного архивного `Book_A.bpkg` (без повторного обращения к BRN!) пересобирается `Book_A.apk` с тем же `applicationId`, тем же keystore и повышенным `versionCode`. При установке поверх пользователь **сохраняет все закладки, заметки, позицию и историю AI-анализа** (миграция `user_db_version`).
2. **Выход исправленной редакции книги (новый `Book_A_r2.bpkg` от того же `source.pdf`):**  
   `book_id` остаётся тем же (поскольку `source_pdf_sha256` неизменен!), `applicationId` совпадает → APK обновляется поверх. Позиция и закладки сохраняются по `node_id`, а если `node_id` изменился — по резервной паре `(page_index, quote_hash)`.
3. **Разная версия `source.pdf` (другое издание / другой скан):**  
   Другой `source_pdf_sha256` → другой `book_id` → отдельное приложение (либо явное указание `canonical_book_family_id` в `build-config.json`, если владелец решит считать его обновлением старого издания).

---

## 6. Воспроизводимость сборок и контроль целостности

Для каждой выпущенной сборки формируется паспорт сборки (`build-report.json`), включающий:
- `input_bpkg_sha256` и `source_pdf_sha256`;
- `abb_version`, `runtime_version`, `runtime_template_sha256`;
- версии JDK, Gradle, Android Gradle Plugin, Build Tools, Compile/Target SDK;
- SHA-256 lockfile зависимостей (`gradle.lockfile` + режим `--offline` по локальному кэшу);
- `output_apk_sha256`, `output_apk_size_bytes`, `signing_cert_sha256`;
- детерминированный порядок записей и фиксированный timestamp в архиве ресурсов книги (`book_content.db`).

**Важная честная оговорка:** побайтовая (bit-for-bit) воспроизводимость *подписанных* APK требует отдельной настройки `reproducible builds` в AGP/Gradle (выравнивание timestamps, `preserveFileTimestamps = false`, `reproducibleFileOrder = true`) и фиксации версии инструментов. На этапе ABB-1 гарантируется *функциональная воспроизводимость* с полным аудитом хэшей; побайтовая — отдельная цель этапа ABB-4.
