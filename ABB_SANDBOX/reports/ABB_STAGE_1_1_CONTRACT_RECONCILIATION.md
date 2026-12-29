# ABB Stage 1.1 — Contract Reconciliation Report

**Дата:** 2026-12-29  
**Режим:** только чтение и сверка контрольных сумм SHA-256. Файлы в `ABB_SANDBOX/contract/`, рабочем ABB и BRN **не изменялись**.

## 1. Главный вывод по версиям BRN (`03def74a` vs `11688f66`)

Проверка живой истории репозитория `https://github.com/a50kv109/Book-Reconstruction-Navigator-BRN-.git` показала, что **`03def74a1f5910f2bc45345fefe3fbd65c604662` — это действительно самый новый коммит ветки `main` (`HEAD`)**, а **`11688f661f38190cb085c64fa82935517ce6e52e` — более старый коммит** (на 4 коммита раньше, в нём каталог `BPKG_V1_0_0_PROPOSAL/` **ещё отсутствует**).

| Commit SHA | Дата (UTC+2) | Сообщение | Наличие `BPKG_V1_0_0_PROPOSAL/` |
| --- | --- | --- | --- |
| **`03def74a1f5910f2bc45345fefe3fbd65c604662`** | `2026-12-29 12:17:46` | `docs: update BPKG v1.0.0 correction round 1 reports and specifications` (**`HEAD -> main`**) | **Да (62 файла)** |
| `45c74db40bd6cdffc4a6c39955151d5726fc652b` | `2026-12-29 12:12:34` | `refactor(schemas): apply BPKG v1.0.0 correction round 1` | Да |
| `5cd9a0788043568ca0146e8eed1dc51332c91102` | `2026-12-29 12:05:57` | `docs: add BPKG v1.0.0 independent audit documentation` | Да |
| `050a9c0abf1004a224b5b7ba1cae3be98c7dbf8c` | `2026-12-29 11:55:23` | `feat(schemas): add BPKG v1.0.0 proposed JSON schemas` | Да |
| `11688f661f38190cb085c64fa82935517ce6e52e` | `2026-12-29 11:00:22` | `feat(bpkg): integrate Ajv2020 JSON Schema validation` | **Нет (`NONE`)** |

Дополнительная ветка `origin/antigravity/engineering-audit-fixes` оканчивается на `26e57aaef35e6afc6637e7268d8eb5f21dd596e8` (`2026-12-26 18:28:06`) и также более старая.  
Разница `git diff --stat 11688f66..03def74a -- BPKG_V1_0_0_PROPOSAL`: **`62 files changed, 3611 insertions(+)`**.

## 2. Итог побайтовой сверки `ABB_SANDBOX/contract/` vs BRN `main` (`03def74a`)

- **Всего файлов в `ABB_SANDBOX/contract/`:** `62`
- **Всего файлов в BRN `main` `BPKG_V1_0_0_PROPOSAL/`:** `62`
- **Совпадений SHA-256 (`MATCH`):** **`62 / 62`**
- **Расхождений (`DIFF` / `MISSING`):** **`0`**

| Категория | Файлов | Расхождений |
| --- | ---: | ---: |
| JSON-схемы (`schemas/*.schema.json`) | 7 | 0 |
| Основные спецификации + `VALIDATION_REPORT.md` | 5 | 0 |
| `AUDIT/` | 5 | 0 |
| `CORRECTION_ROUND_1/` | 6 | 0 |
| `examples/` (валидные, граничные, невалидные кейсы) | 39 | 0 |
| **ИТОГО** | **62** | **0** |

## 3. Таблица SHA-256 ключевых файлов (23 не-example файла)

| Статус | Путь | Размер (байт) | SHA-256 |
| --- | --- | ---: | --- |
| `MATCH` | `schemas/book-source.schema.json` | 5398 | `a1cb08d4954872d88beac6df4df89c8a0d035aa6504f83aa3e4a0af400032b0e` |
| `MATCH` | `schemas/common.defs.schema.json` | 11344 | `a95868545cf8db958c488b41112a76f599c5a840ba5ca9febcb16fe0c3914cde` |
| `MATCH` | `schemas/package-meta.schema.json` | 5119 | `1817815f1bace4b8270126202bca5e2c738cd4ad6e73a767aa4ba9858d7c4bfd` |
| `MATCH` | `schemas/page-map.schema.json` | 3321 | `2eef07107407fa2329c5ccdb4f0b6c93118f3c2eba1fa9953d18d2c14e1a4018` |
| `MATCH` | `schemas/passport-metadata.schema.json` | 3352 | `19fa0f71ac4be43b671a5f76f0a3c1dccc1950da0ad1a629147503567659c0ef` |
| `MATCH` | `schemas/readiness-report.schema.json` | 10245 | `af2bcbeb831a33322f0d7c3fd663bcd40bca5e74aa0bdd98a5118ae5bb642e7a` |
| `MATCH` | `schemas/sources.schema.json` | 3266 | `f0af08fa09a7c80eedc78285974d88d47c3c9184eacd74989bd1349f6ed5bed0` |
| `MATCH` | `BPKG_V1_0_0_COMPATIBILITY_POLICY.md` | 9017 | `12dfac616b8b789d66bea7e6ff10fa54f361dbefbfd75f9405ca591fa300ab63` |
| `MATCH` | `BPKG_V1_0_0_CONTRACT_PROPOSAL.md` | 12729 | `0a8c34b7b0d79f4a86f8190aefdc048cebb513543eee86224eef86cf2901cbce` |
| `MATCH` | `BPKG_V1_0_0_FIELD_MAPPING.md` | 16609 | `4b33a337c4e2888b0d09c295d5d44f9b31d2701e91f5d004a1123b49e74872b6` |
| `MATCH` | `BPKG_V1_0_0_SEARCH_DB_SPEC.md` | 8246 | `9cb0929e4991b4b85d21ee34508b929568211cdd82708c0fc5a6009d29680497` |
| `MATCH` | `VALIDATION_REPORT.md` | 7563 | `cda165bb809ba5649d09316352e41c35cdc958f50353894f3ac43f7a4f71b008` |
| `MATCH` | `AUDIT/BPKG_V1_0_0_BRN_COMPATIBILITY_AUDIT.md` | 10919 | `bd30b254a6a1eb6c4d0be4703778110faa99fb8f174eb746b94ae9658c35a0ca` |
| `MATCH` | `AUDIT/BPKG_V1_0_0_FINAL_READINESS.md` | 7950 | `2aaa54fbf627ca479bdd2f7314381cbec7a04918e3ac1d8fcd77266d940a9216` |
| `MATCH` | `AUDIT/BPKG_V1_0_0_INDEPENDENT_AUDIT.md` | 11051 | `4eb9acbafaa66ca193bdbb80c39d19ec4048dabd4fab601c8e6213f6e60ef8fb` |
| `MATCH` | `AUDIT/BPKG_V1_0_0_OWNER_DECISIONS.md` | 7694 | `5fa618631143361cde643045d8aee14564d3e6a8b8572fb98a53c2ddf594f88e` |
| `MATCH` | `AUDIT/BPKG_V1_0_0_SCHEMA_AUDIT.md` | 10259 | `4d4ef3e3dc398e29d4f60599092481aa7f85cb8001e1706cb278244637f9f739` |
| `MATCH` | `CORRECTION_ROUND_1/CORRECTION_REPORT.md` | 11189 | `2779bca2ec41b71ddaab57abc89dc9402fff21ba014346a847128801a0f5a446` |
| `MATCH` | `CORRECTION_ROUND_1/EXAMPLES_VALIDATION_REPORT.md` | 3821 | `88850e487e872c52a1e93a3eaca7685eb22bb9b8f26f68aa9dfc8e5ff295436a` |
| `MATCH` | `CORRECTION_ROUND_1/NODE_ID_POLICY.md` | 7319 | `51873e74e2b472d7f7733ef9f9d96dad55f2c1759a02198a74673a62bb89741c` |
| `MATCH` | `CORRECTION_ROUND_1/REMAINING_ISSUES.md` | 4039 | `357bd388b385c7d37ab8dc485ab659079e9bd8d29123cd3d89a0628c811f4868` |
| `MATCH` | `CORRECTION_ROUND_1/SCHEMA_VALIDATION_REPORT.md` | 5748 | `b13caa3b908b5999c12f262b7c87cb08f1ce4682f5ec9c8130163951a58cbffe` |
| `MATCH` | `CORRECTION_ROUND_1/SEARCH_DB_RETEST_REPORT.md` | 7478 | `5fc609a4099f874652b9ad1ad4a9ee2623733837ca425442927190f666b7f49f` |

Все **39 / 39** файлов в `examples/` (`empty_arrays/`, `full_valid/`, `invalid_cases/`, `minimal_valid/`, `nullable_fields/`, `x_extensions/`) также имеют статус **`MATCH`** (0 расхождений SHA-256).

## 4. Статус утверждения контракта

Контракт в `ABB_SANDBOX/contract/` **полностью актуален** относительно `origin/main` BRN (`03def74a`), однако в самом репозитории BRN он по-прежнему имеет статус **`PROPOSED / FOR OWNER REVIEW`** (Correction Round 1), а рабочий экспортер BRN всё ещё формирует сырой формат Stage 1 (до 4 минимальных переименований/полей `v1.0.0`).
