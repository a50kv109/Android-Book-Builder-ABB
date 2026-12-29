import fs from 'node:fs';
import path from 'node:path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import type { DiagnosticItem } from './types.ts';

export const PRODUCTION_JSON_FILES = [
  'package-meta.json',
  'content/book-source.json',
  'navigation/page-map.json',
  'passport/metadata.json',
  'provenance/sources.json',
  'reports/readiness-report.json',
] as const;

export type ProductionJsonFile = (typeof PRODUCTION_JSON_FILES)[number];

const FILE_TO_SCHEMA: Record<ProductionJsonFile, string> = {
  'package-meta.json': 'https://schemas.bpkg.local/v1.0.0/package-meta.schema.json',
  'content/book-source.json': 'https://schemas.bpkg.local/v1.0.0/book-source.schema.json',
  'navigation/page-map.json': 'https://schemas.bpkg.local/v1.0.0/page-map.schema.json',
  'passport/metadata.json': 'https://schemas.bpkg.local/v1.0.0/passport-metadata.schema.json',
  'provenance/sources.json': 'https://schemas.bpkg.local/v1.0.0/sources.schema.json',
  'reports/readiness-report.json': 'https://schemas.bpkg.local/v1.0.0/readiness-report.schema.json',
};

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

export interface SchemaValidationBundle {
  ajv: Ajv2020;
  validators: Record<ProductionJsonFile, ValidateFunction>;
  schemaCount: number;
  strictPassed: boolean;
}

export function loadBpkgV1Validators(contractSchemasDir: string): SchemaValidationBundle {
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);

  const schemaFiles = fs
    .readdirSync(contractSchemasDir)
    .filter((f) => f.endsWith('.schema.json'))
    .sort();

  for (const f of schemaFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(contractSchemasDir, f), 'utf8'));
    ajv.addSchema(raw);
  }

  const validators = {} as Record<ProductionJsonFile, ValidateFunction>;
  for (const file of PRODUCTION_JSON_FILES) {
    const id = FILE_TO_SCHEMA[file];
    const fn = ajv.getSchema(id);
    if (!fn) {
      throw new Error(`Missing compiled Ajv2020 schema for ${file} (${id})`);
    }
    validators[file] = fn;
  }

  return {
    ajv,
    validators,
    schemaCount: schemaFiles.length,
    strictPassed: true,
  };
}

export interface SemverCheckResult {
  valid: boolean;
  forwardMinorMode: boolean;
  detectedVersions: Record<string, string>;
}

export function checkSemverPolicy(
  docs: Partial<Record<ProductionJsonFile, Record<string, unknown>>>,
  diagnostics: DiagnosticItem[]
): SemverCheckResult {
  const detectedVersions: Record<string, string> = {};
  const majors = new Set<number>();
  let forwardMinorMode = false;
  let valid = true;

  for (const file of PRODUCTION_JSON_FILES) {
    const doc = docs[file];
    if (!doc) continue;
    const rawVer = doc['schema_version'];
    if (typeof rawVer !== 'string') {
      diagnostics.push({
        code: 'UNSUPPORTED_CONTRACT_VERSION',
        severity: 'ERROR',
        stage: 'semver',
        file,
        path: '/schema_version',
        message: `Missing or non-string schema_version in ${file} (got ${typeof rawVer}; hint: legacy BRN Stage 1 uses format_version)`,
      });
      valid = false;
      continue;
    }
    detectedVersions[file] = rawVer;
    const m = SEMVER_RE.exec(rawVer);
    if (!m) {
      diagnostics.push({
        code: 'UNSUPPORTED_CONTRACT_VERSION',
        severity: 'ERROR',
        stage: 'semver',
        file,
        path: '/schema_version',
        message: `Invalid SemVer "${rawVer}" in ${file}; expected 1.x.y`,
      });
      valid = false;
      continue;
    }
    const major = Number(m[1]);
    const minor = Number(m[2]);
    majors.add(major);
    if (major !== 1) {
      diagnostics.push({
        code: 'UNSUPPORTED_CONTRACT_VERSION',
        severity: 'ERROR',
        stage: 'semver',
        file,
        path: '/schema_version',
        message: `Unsupported MAJOR contract version "${rawVer}" in ${file}; ABB supports 1.x.y`,
      });
      valid = false;
    } else if (minor > 0) {
      forwardMinorMode = true;
      diagnostics.push({
        code: 'COMPAT_MINOR_FORWARD',
        severity: 'WARNING',
        stage: 'semver',
        file,
        path: '/schema_version',
        message: `Forward MINOR version "${rawVer}" in ${file}; unknown non-x_* optional fields will be ignored with WARNING`,
      });
    }
  }

  if (majors.size > 1) {
    diagnostics.push({
      code: 'INCONSISTENT_SCHEMA_VERSION',
      severity: 'ERROR',
      stage: 'semver',
      message: `Inconsistent MAJOR versions across package files: ${JSON.stringify(detectedVersions)}`,
    });
    valid = false;
  }

  return { valid, forwardMinorMode, detectedVersions };
}

/** Recursively extract `x_*` extension properties from an object (preserving them for round-trip). */
export function extractExtensions(obj: unknown): Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (/^x_[a-z0-9_]+$/.test(k)) {
      out[k] = v;
    }
  }
  return out;
}

export function validateSixProductionSchemas(
  bundle: SchemaValidationBundle,
  docs: Partial<Record<ProductionJsonFile, Record<string, unknown>>>,
  forwardMinorMode: boolean,
  diagnostics: DiagnosticItem[]
): boolean {
  let allValid = true;

  for (const file of PRODUCTION_JSON_FILES) {
    const doc = docs[file];
    if (!doc) {
      diagnostics.push({
        code: 'MISSING_REQUIRED_JSON',
        severity: 'ERROR',
        stage: 'schema',
        file,
        message: `Required BPKG v1.0.0 file missing: ${file}`,
      });
      allValid = false;
      continue;
    }

    const validate = bundle.validators[file];
    const ok = validate(doc);
    if (!ok) {
      for (const err of validate.errors ?? []) {
        // In forward MINOR runtime mode (1.x where x > 0), unknown optional non-x_* properties become WARNINGs
        const isUnknownProp = err.keyword === 'additionalProperties';
        const isForbiddenA6 =
          file === 'reports/readiness-report.json' &&
          /(overall_percent|overall_score|readiness_percent|total_score|quality_percent)/.test(
            String((err.params as Record<string, unknown>)?.additionalProperty ?? '')
          );
        if (forwardMinorMode && isUnknownProp && !isForbiddenA6) {
          diagnostics.push({
            code: 'MINOR_UNKNOWN_FIELD_IGNORED',
            severity: 'WARNING',
            stage: 'schema',
            file,
            path: err.instancePath || '/',
            message: `Forward MINOR ignored unknown property: ${err.message} (${JSON.stringify(err.params)})`,
          });
          continue;
        }
        diagnostics.push({
          code: 'SCHEMA_VALIDATION_ERROR',
          severity: 'ERROR',
          stage: 'schema',
          file,
          path: err.instancePath || '/',
          message: `${err.keyword}: ${err.message} (${JSON.stringify(err.params)})`,
        });
        allValid = false;
      }
    }
  }

  return allValid;
}
