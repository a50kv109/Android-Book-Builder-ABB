import fs from 'node:fs';
import path from 'node:path';
import { readSafeZipBuffer, ZipValidationError, type SafeZipEntry } from './zipReader.ts';
import {
  PRODUCTION_JSON_FILES,
  checkSemverPolicy,
  loadBpkgV1Validators,
  validateSixProductionSchemas,
  type ProductionJsonFile,
  type SchemaValidationBundle,
} from './schemaValidator.ts';
import { verifyContainerIntegrity, verifyCrossReferences } from './crossRefValidator.ts';
import { buildAbbBookIr } from './bookIrBuilder.ts';
import { attachSearchDb, buildLocalFallbackSearch, type SearchDbHandle } from './searchAdapter.ts';
import { buildReaderModel, type ReaderModel } from './readerModelAdapter.ts';
import type { DiagnosticItem, ImportResult, StageOutcome } from './types.ts';

export interface FullImportSession extends ImportResult {
  searchHandle: SearchDbHandle | null;
  readerModel: ReaderModel | null;
  entriesByPath: Map<string, SafeZipEntry>;
  close: () => void;
}

const DEFAULT_CONTRACT_SCHEMAS = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  '../../contract/schemas'
);

let cachedBundle: SchemaValidationBundle | null = null;

function getBundle(contractSchemasDir: string): SchemaValidationBundle {
  if (contractSchemasDir === DEFAULT_CONTRACT_SCHEMAS && cachedBundle) {
    return cachedBundle;
  }
  const bundle = loadBpkgV1Validators(contractSchemasDir);
  if (contractSchemasDir === DEFAULT_CONTRACT_SCHEMAS) {
    cachedBundle = bundle;
  }
  return bundle;
}

export function importBpkgFile(
  filePath: string,
  options?: { contractSchemasDir?: string }
): FullImportSession {
  const buf = fs.readFileSync(filePath);
  return importBpkgBuffer(buf, path.basename(filePath), options);
}

export function importBpkgBuffer(
  buf: Buffer,
  sourceFile: string,
  options?: { contractSchemasDir?: string }
): FullImportSession {
  const diagnostics: DiagnosticItem[] = [];
  const stages: StageOutcome = {
    zipValid: false,
    integrityValid: false,
    schemaValid: false,
    semverValid: false,
    crossRefValid: false,
    bookIrBuilt: false,
    searchDbAttached: false,
    searchFallbackReady: false,
    readerModelBuilt: false,
  };

  let entries: SafeZipEntry[];
  const byPath = new Map<string, SafeZipEntry>();

  const fail = (entryCount = 0): FullImportSession => ({
    ok: false,
    sourceFile,
    stages,
    diagnostics,
    bookIr: null,
    entryCount,
    searchHandle: null,
    readerModel: null,
    entriesByPath: byPath,
    close: () => {},
  });

  // Stage 1: Strict Safe ZIP extraction
  try {
    entries = readSafeZipBuffer(buf);
    stages.zipValid = true;
  } catch (err) {
    const code = err instanceof ZipValidationError ? err.code : 'ZIP_UNKNOWN_ERROR';
    diagnostics.push({
      code,
      severity: 'ERROR',
      stage: 'zip',
      message: (err as Error).message,
    });
    return fail(0);
  }

  for (const e of entries) byPath.set(e.path, e);

  // Stage 2: Container integrity (source.pdf STORE + package-integrity.json SHA-256 & sizes)
  stages.integrityValid = verifyContainerIntegrity(byPath, diagnostics);

  // Stage 3: Parse 6 required BPKG v1.0.0 JSON documents
  const docs: Partial<Record<ProductionJsonFile, Record<string, any>>> = {};
  for (const rel of PRODUCTION_JSON_FILES) {
    const entry = byPath.get(rel);
    if (!entry) {
      diagnostics.push({
        code: 'MISSING_REQUIRED_JSON',
        severity: 'ERROR',
        stage: 'schema',
        file: rel,
        message: `Required BPKG v1.0.0 file missing: ${rel}`,
      });
      continue;
    }
    try {
      docs[rel] = JSON.parse(entry.data.toString('utf8'));
    } catch (err) {
      diagnostics.push({
        code: 'INVALID_JSON',
        severity: 'ERROR',
        stage: 'schema',
        file: rel,
        message: `JSON parse failed: ${(err as Error).message}`,
      });
    }
  }

  // Stage 4: SemVer policy (MAJOR/MINOR)
  const semver = checkSemverPolicy(docs, diagnostics);
  stages.semverValid = semver.valid;

  // Stage 5: Ajv2020 strict schema validation across all 6 production JSONs
  const schemasDir = options?.contractSchemasDir ?? DEFAULT_CONTRACT_SCHEMAS;
  const bundle = getBundle(schemasDir);
  if (Object.keys(docs).length === PRODUCTION_JSON_FILES.length) {
    stages.schemaValid = validateSixProductionSchemas(
      bundle,
      docs,
      semver.forwardMinorMode,
      diagnostics
    );
  }

  // Abort BookIR if integrity, SemVer, or schemas failed
  if (!stages.integrityValid || !stages.semverValid || !stages.schemaValid) {
    return fail(entries.length);
  }

  const fullDocs = docs as Record<ProductionJsonFile, Record<string, any>>;

  // Optional manifest.json check
  let manifest: Record<string, any> | null = null;
  if (byPath.has('manifest.json')) {
    try {
      manifest = JSON.parse(byPath.get('manifest.json')!.data.toString('utf8'));
    } catch (err) {
      diagnostics.push({
        code: 'INVALID_MANIFEST_JSON',
        severity: 'WARNING',
        stage: 'schema',
        file: 'manifest.json',
        message: `Could not parse optional manifest.json: ${(err as Error).message}`,
      });
    }
  }

  // Stage 6: Cross-file referential integrity (all 8 contract rules)
  stages.crossRefValid = verifyCrossReferences(byPath, fullDocs, manifest, diagnostics);
  if (!stages.crossRefValid) {
    return fail(entries.length);
  }

  // Parse optional toc.json & relations.json
  let tocRaw: Array<Record<string, any>> = [];
  if (byPath.has('toc.json')) {
    try {
      const parsed = JSON.parse(byPath.get('toc.json')!.data.toString('utf8'));
      if (Array.isArray(parsed)) tocRaw = parsed;
    } catch (err) {
      diagnostics.push({
        code: 'INVALID_TOC_JSON',
        severity: 'WARNING',
        stage: 'book_ir',
        file: 'toc.json',
        message: `Failed to parse toc.json: ${(err as Error).message}`,
      });
    }
  }

  let relationsRaw: Array<Record<string, any>> = [];
  if (byPath.has('relations.json')) {
    try {
      const parsed = JSON.parse(byPath.get('relations.json')!.data.toString('utf8'));
      if (Array.isArray(parsed)) relationsRaw = parsed;
      else if (parsed && Array.isArray(parsed.relations)) relationsRaw = parsed.relations;
    } catch (err) {
      diagnostics.push({
        code: 'INVALID_RELATIONS_JSON',
        severity: 'WARNING',
        stage: 'book_ir',
        file: 'relations.json',
        message: `Failed to parse relations.json: ${(err as Error).message}`,
      });
    }
  }

  // Stage 7: Build ABB Book IR
  const bookIr = buildAbbBookIr(byPath, fullDocs, tocRaw, relationsRaw);
  stages.bookIrBuilt = true;

  // Stage 8: Attach search.db (SQLite FTS5) or build honest local fallback
  let searchHandle: SearchDbHandle | null = null;
  let searchMode: ReaderModel['searchMode'] = 'UNAVAILABLE';
  const searchEntry = byPath.get('search.db');
  if (searchEntry) {
    searchHandle = attachSearchDb(searchEntry.data, bookIr, diagnostics);
    if (searchHandle) {
      stages.searchDbAttached = true;
      searchMode = 'SQLITE_FTS5';
    } else {
      searchHandle = buildLocalFallbackSearch(bookIr);
      stages.searchFallbackReady = true;
      searchMode = 'LOCAL_FALLBACK';
      diagnostics.push({
        code: 'SEARCH_DB_FALLBACK_ACTIVE',
        severity: 'WARNING',
        stage: 'search_db',
        file: 'search.db',
        message: 'search.db failed validation; falling back to honest in-memory BookIR search',
      });
    }
  } else {
    searchHandle = buildLocalFallbackSearch(bookIr);
    stages.searchFallbackReady = true;
    searchMode = 'LOCAL_FALLBACK';
    diagnostics.push({
      code: 'SEARCH_DB_ABSENT_FALLBACK',
      severity: 'INFO',
      stage: 'search_db',
      message: 'search.db not included in package (OD-03); local in-memory search active',
    });
  }

  // Stage 9: Build ReaderModel aligned with ABB Reader Concept 2.1
  const readerModel = buildReaderModel(bookIr, searchMode);
  stages.readerModelBuilt = true;

  return {
    ok: true,
    sourceFile,
    stages,
    diagnostics,
    bookIr,
    entryCount: entries.length,
    searchHandle,
    readerModel,
    entriesByPath: byPath,
    close: () => searchHandle?.close(),
  };
}
