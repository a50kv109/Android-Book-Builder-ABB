# 06. Архитектура производственного конвейера ABB

## 1. Девять стадий сборки (от `.bpkg` до готового APK)

```text
  Input: book.bpkg + build-config.json + (optional) keystore env
        │
  [Stage 1] Приём и безопасная инспекция ZIP (Safe Streaming Intake)
        │  └─▶ ❌ STOP: INVALID_ZIP / ZIP_SLIP / SYMLINK / ZIP_BOMB / CRC_MISMATCH
  [Stage 2] Проверка контракта и целостности (Integrity & Schema L1/L2)
        │  └─▶ ❌ STOP: REJECT_WORKSPACE_ARCHIVE / REJECT_LEGACY_COMPACT /
        │               SOURCE_PDF_MISSING / SHA256_MISMATCH / SCHEMA_MAJOR_UNSUPPORTED
  [Stage 3] Анализ комплектности и профилей (Completeness & Feature Matrix)
        │  └─▶ вычисляет feature_flags.json + missing-requirements.json (для BRN!)
        │  └─▶ ❌ STOP (если отсутствует Категория 1 или readiness="working" без --allow-working)
  [Stage 4] Трансформация во внутреннюю модель (Book IR Builder)
        │  └─▶ формирует book_content.db (Read-Only), проверяет search.db (PRAGMA quick_check)
        │  └─▶ ❌ STOP: IR_BUILD_ERROR / SEARCH_DB_CORRUPT
  [Stage 5] Подготовка Android-ресурсов (Resource Packager)
        │  └─▶ applicationId, app_label, Adaptive Icon (из обложки или шаблонная),
        │      font subset/pack, assets (source.pdf и *.db несжатыми!), passport.json
  [Stage 6] Инстанцирование шаблона Android-проекта (Template Instantiation)
        │  └─▶ изолированный build-workspace из runtime-templates/<runtime_version>/
        │      + подстановка config/flags/resources без правки исходного шаблона
  [Stage 7] Компиляция и подпись APK / AAB (Gradle Build Runner)
        │  └─▶ оффлайн-зависимости (locked Gradle cache), ключ подписи только из env/vault
        │  └─▶ ❌ STOP: GRADLE_BUILD_FAILED / SIGNING_CONFIG_ERROR
  [Stage 8] Проверка готового артефакта (Artifact Verification)
        │  └─▶ apksigner verify, aapt2 dump badging (packageName, permissions, minSdk),
        │      контроль размера, проверка наличия source.pdf в APK (uncompressed!),
        │      опционально: automated headless/emulator smoke check
  [Stage 9] Формирование отчётов и очистка (Report & Feedback Emitter)
        ▼
  Output:
    ├── <book_id>-v<book_ver>-rt<rt_ver>.apk  (+ .sha256)
    ├── build-report.json                     (версии, хэши, флаги, размеры, тайминги)
    ├── feature-matrix.json                   (какие функции включены/ограничены и почему)
    └── brn-feedback-report.json              (конкретные требования к BRN при нехватке данных)
```

---

## 2. Обработка ошибок и диагностические коды

ABB различает **критические блокирующие ошибки** (`ERROR` — сборка прекращается), **управляемые деградации** (`DEGRADED` — функция отключена без выдумывания данных) и **предупреждения** (`WARN` — сборка успешна, но требуется внимание владельца).

| Код диагностики | Уровень | Стадия | Причина | Действие / рекомендация |
| :--- | :---: | :-: | :--- | :--- |
| `E_ZIP_SECURITY` | `ERROR` | 1 | Zip Slip (`..`), симлинк, дубликат имени, zip-bomb, плохой CRC | Отклонить пакет; проверить сборщик BRN |
| `E_NOT_PRODUCTION_BPKG` | `ERROR` | 2 | Передан `.brn-workspace.zip` или `package_kind ≠ "production"` | Экспортировать из BRN именно `Production BookPackage` |
| `E_LEGACY_COMPACT_REJECTED` | `ERROR` | 2 | Передан legacy M0.2 `compact` без `source.pdf` | Нарушение правила A1; пересобрать в BRN с оригинальным PDF |
| `E_SOURCE_PDF_MISSING` / `E_SOURCE_PDF_SHA_MISMATCH` | `ERROR` | 2 | Отсутствует или повреждён `source.pdf` | Проверить неизменность оригинала и SHA-256 |
| `E_INTEGRITY_MISMATCH` | `ERROR` | 2 | Файл не совпадает с `package-integrity.json` или не перечислен в нём | Повреждение при передаче или ошибка упаковки |
| `E_SCHEMA_INCOMPATIBLE` | `ERROR` | 2 | Мажорная версия `schema_version` или `min_runtime_version` выше поддерживаемой | Обновить ABB / шаблон Runtime |
| `E_MISSING_FULL_TEXT` | `ERROR` | 3 | В пакете нет `content/book-source.json` (присутствует только `text_excerpt ≤ 320` из M0.2) | **Требование к BRN:** реализовать экспорт полного текста (`GAP-01`) |
| `E_WORKING_NOT_ALLOWED` | `ERROR` | 3 | `production_readiness = "working"`, флаг `--allow-working` не задан | Доработать книгу в BRN или явно разрешить рабочую сборку |
| `W_TABLES_CROP_ONLY` | `DEGRADED` | 3 | Нет структурированных строк `rows[]` таблиц (только `headers`/`raw_text`) | Показать PNG-кроп / ссылку на оригинал; внести в `brn-feedback-report.json` (`GAP-02`) |
| `W_FORMULAS_HINT_ONLY` | `DEGRADED` | 3 | Нет проверенного LaTeX/MathML (только эвристический `latex_hint`) | Показать PNG-кроп / ссылку на оригинал; внести в `brn-feedback-report.json` (`GAP-03`) |
| `W_SEARCH_DB_MISSING` | `DEGRADED` | 3 | В `production_lite` опущен `search.db` | Отключить поиск или применить политику `OD-03` |
| `W_TRUST_METADATA_LEGACY` | `WARN` | 3 | Есть только M0.2 `verification_status` без `human_verification` | Консервативно не показывать статус `CHECKED` (`GAP-06`) |
| `W_UNSTABLE_NODE_IDS` | `WARN` | 3 | Обнаружен шаблон порядковых ID (`p{N}_b{M}`) | Включить резервную привязку закладок по `(page_index, quote_hash)` (`GAP-09`) |
| `W_RELATIONS_EMPTY` | `INFO` | 3 | `relations.json` содержит `[]` | Отключить перекрёстные ссылки без ошибки |
| `W_INTERNET_REMOVED` | `INFO` | 5 | Включён `--strict-offline` | Подтвердить в Stage 8 отсутствие `INTERNET` в манифесте APK |
| `E_LARGE_ASSET_ALIGNMENT` | `ERROR` | 8 | `source.pdf` или `*.db` оказались сжаты в APK или не выровнены | Исправить `aaptOptions { noCompress += ["pdf", "db", "bpkg"] }` |

---

## 3. Структура диагностического отчёта обратной связи для BRN (`brn-feedback-report.json`)

Пример проектной структуры отчёта (не код):

```json
{
  "report_version": "1.0.0",
  "generated_by": "abb-0.x",
  "input_package": {
    "book_id": "book_15d6c47d88431813",
    "source_pdf_sha256": "...",
    "detected_profile": "full",
    "detected_variant": "legacy_m02_full",
    "production_readiness": "unknown"
  },
  "build_decision": "REJECTED",
  "missing_for_brn": [
    {
      "gap_id": "GAP-01",
      "severity": "blocking",
      "affected_abb_feature": "reflow_reading",
      "expected_artifact": "content/book-source.json",
      "reason": "nodes.json содержит только text_excerpt (до 320 символов); полный текст абзацев отсутствует."
    },
    {
      "gap_id": "GAP-02",
      "severity": "degraded",
      "affected_abb_feature": "structured_tables",
      "expected_artifact": "content/book-source.json (table.rows[]) / assets/tables/*.png",
      "reason": "В nodes.json переданы только metadata.headers и metadata.row_count без содержимого ячеек."
    }
  ]
}
```

---

## 4. Политика обработки временных файлов и сбоев

- Каждая сборка выполняется в уникальном каталоге `build-workspaces/<build_id>/`.
- При ошибке логи и `build-report.json` сохраняются; распакованный `build-workspace` очищается (либо сохраняется при флаге `--keep-workspace` для отладки).
- При параллельном пакетном производстве (`abb batch`) сборки изолированы и не делят изменяемое состояние; общий доступ только к `Read-Only` кэшу зависимостей Gradle.
