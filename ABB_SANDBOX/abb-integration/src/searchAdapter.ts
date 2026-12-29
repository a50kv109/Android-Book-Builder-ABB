import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { AbbBookIR, DiagnosticItem } from './types.ts';

export interface SearchHit {
  nodeId: string;
  pageIndex: number;
  printedPageLabel: string | null;
  title: string;
  sectionTitle: string | null;
  snippet: string;
  kind: string;
  humanStatus: string;
  processingState: string;
  mode: 'FTS5' | 'FTS5_PHRASE' | 'LIKE_FALLBACK' | 'LOCAL_FALLBACK';
  rank: number;
}

export interface SearchDbHandle {
  mode: 'SQLITE_FTS5' | 'LOCAL_FALLBACK';
  schemaVersion: string | null;
  metadata: Record<string, string>;
  documentsCount: number;
  ftsCount: number;
  yoFolded: boolean;
  tokenizer: string | null;
  query: (rawQuery: string, options?: { includeRejected?: boolean; limit?: number }) => SearchHit[];
  queryStrictPhrase: (phrase: string, options?: { limit?: number }) => SearchHit[];
  close: () => void;
}

function normalizeQueryLikeBrn(q: string): string {
  // Mirrors current BRN searchIndexBuilder.ts behavior (including known apostrophe defect).
  return q
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/['’ʼ`]/g, '')
    .replace(/\s+/g, ' ');
}

function escapeFtsToken(tok: string): string {
  return `"${tok.replace(/"/g, '""')}"`;
}

function makeSnippet(body: string, q: string): string {
  const clean = body.replace(/\s+/g, ' ').trim();
  const idx = clean.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return clean.slice(0, 140);
  const start = Math.max(0, idx - 45);
  const end = Math.min(clean.length, idx + q.length + 75);
  return (start > 0 ? '…' : '') + clean.slice(start, end) + (end < clean.length ? '…' : '');
}

/**
 * Honest local fallback search built strictly from Book IR when search.db is absent (OD-03).
 */
export function buildLocalFallbackSearch(bookIr: AbbBookIR): SearchDbHandle {
  const indexed = bookIr.blocks.filter((b) => b.effectiveText.trim().length > 0);
  return {
    mode: 'LOCAL_FALLBACK',
    schemaVersion: null,
    metadata: {},
    documentsCount: indexed.length,
    ftsCount: 0,
    yoFolded: true,
    tokenizer: null,
    query(rawQuery, options) {
      const limit = options?.limit ?? 30;
      const includeRejected = options?.includeRejected ?? false;
      const needle = rawQuery.trim().toLowerCase().replace(/ё/g, 'е');
      if (!needle) return [];
      const hits: SearchHit[] = [];
      for (const blk of indexed) {
        if (!includeRejected && blk.status.reliabilityStatus === 'REJECTED') continue;
        const hay = `${blk.sectionTitle ?? ''}\n${blk.effectiveText}`.toLowerCase().replace(/ё/g, 'е');
        if (hay.includes(needle)) {
          hits.push({
            nodeId: blk.nodeId,
            pageIndex: blk.pageIndex,
            printedPageLabel: blk.printedPageLabel,
            title: blk.kind === 'heading' ? blk.effectiveText.slice(0, 100) : '',
            sectionTitle: blk.sectionTitle,
            snippet: makeSnippet(blk.effectiveText, rawQuery.trim()),
            kind: blk.kind,
            humanStatus: blk.status.humanStatus,
            processingState: blk.status.processingState,
            mode: 'LOCAL_FALLBACK',
            rank: blk.kind === 'heading' ? -1 : 0,
          });
          if (hits.length >= limit) break;
        }
      }
      return hits;
    },
    queryStrictPhrase(phrase, options) {
      return this.query(phrase, options);
    },
    close() {
      // No-op for in-memory fallback
    },
  };
}

/**
 * Opens and validates BPKG search.db (SQLite FTS5 v1.2.0) via node:sqlite in read-only mode.
 */
export function attachSearchDb(
  searchDbBytes: Buffer,
  bookIr: AbbBookIR,
  diagnostics: DiagnosticItem[]
): SearchDbHandle | null {
  const tmpPath = path.join(
    os.tmpdir(),
    `abb-sandbox-search-${bookIr.bookId}-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`
  );
  fs.writeFileSync(tmpPath, searchDbBytes);

  let db: DatabaseSync;
  try {
    db = new DatabaseSync(tmpPath, { readOnly: true });
  } catch (err) {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // ignore
    }
    diagnostics.push({
      code: 'SEARCH_DB_OPEN_ERROR',
      severity: 'ERROR',
      stage: 'search_db',
      file: 'search.db',
      message: `Failed to open search.db via node:sqlite: ${(err as Error).message}`,
    });
    return null;
  }

  const close = () => {
    try {
      db.close();
    } catch {
      // ignore
    }
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // ignore
    }
  };

  try {
    const tables = new Set(
      (db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<{ name: string }>).map(
        (r) => r.name
      )
    );
    for (const reqTable of ['metadata', 'documents', 'search_fts']) {
      if (!tables.has(reqTable)) {
        diagnostics.push({
          code: 'SEARCH_DB_MISSING_TABLE',
          severity: 'ERROR',
          stage: 'search_db',
          file: 'search.db',
          message: `Required table "${reqTable}" missing from search.db`,
        });
        close();
        return null;
      }
    }

    const metaRows = db.prepare('SELECT key, value FROM metadata').all() as Array<{
      key: string;
      value: string;
    }>;
    const metadata: Record<string, string> = {};
    for (const r of metaRows) metadata[r.key] = String(r.value);

    const requiredKeys = ['book_id', 'source_sha256', 'tokenizer', 'yo_folded', 'schema_version'];
    for (const key of requiredKeys) {
      if (!(key in metadata)) {
        diagnostics.push({
          code: 'SEARCH_DB_MISSING_META_KEY',
          severity: 'ERROR',
          stage: 'search_db',
          file: 'search.db',
          message: `metadata table missing required key "${key}"`,
        });
      }
    }

    if (metadata.book_id && metadata.book_id !== bookIr.bookId) {
      diagnostics.push({
        code: 'SEARCH_DB_BOOK_ID_MISMATCH',
        severity: 'ERROR',
        stage: 'search_db',
        file: 'search.db',
        message: `search.db book_id "${metadata.book_id}" != BookIR "${bookIr.bookId}"`,
      });
    }
    if (metadata.source_sha256 && metadata.source_sha256 !== bookIr.sourcePdf.sha256) {
      diagnostics.push({
        code: 'SEARCH_DB_SHA_MISMATCH',
        severity: 'ERROR',
        stage: 'search_db',
        file: 'search.db',
        message: `search.db source_sha256 "${metadata.source_sha256}" != source.pdf "${bookIr.sourcePdf.sha256}"`,
      });
    }

    const docsCount = Number(
      (db.prepare('SELECT COUNT(*) as c FROM documents').get() as { c: number }).c
    );
    const ftsCount = Number(
      (db.prepare('SELECT COUNT(*) as c FROM search_fts').get() as { c: number }).c
    );

    if (docsCount !== ftsCount) {
      diagnostics.push({
        code: 'SEARCH_DB_ROW_COUNT_DRIFT',
        severity: 'ERROR',
        stage: 'search_db',
        file: 'search.db',
        message: `documents count (${docsCount}) != search_fts count (${ftsCount})`,
      });
    }

    // Verify all search.db node_ids exist inside BookIR blocks (no orphans)
    const validIds = new Set(bookIr.blocks.map((b) => b.nodeId));
    const dbIds = db.prepare('SELECT node_id FROM documents').all() as Array<{ node_id: string }>;
    let orphanCount = 0;
    for (const row of dbIds) {
      if (!validIds.has(row.node_id)) orphanCount++;
    }
    if (orphanCount > 0) {
      diagnostics.push({
        code: 'SEARCH_DB_ORPHAN_NODES',
        severity: 'ERROR',
        stage: 'search_db',
        file: 'search.db',
        message: `${orphanCount} search.db node_ids do not exist in BookIR blocks`,
      });
    }

    // Warn on missing human_status='rejected' exclusion visibility if any rejected docs present
    bookIr.searchDb.schemaVersion = metadata.schema_version ?? null;
    bookIr.searchDb.metadataOk =
      metadata.book_id === bookIr.bookId &&
      metadata.source_sha256 === bookIr.sourcePdf.sha256 &&
      docsCount === ftsCount &&
      orphanCount === 0;

    if (!bookIr.searchDb.metadataOk) {
      close();
      return null;
    }

    const runFtsQuery = (
      matchExpr: string,
      mode: 'FTS5' | 'FTS5_PHRASE',
      includeRejected: boolean,
      limit: number,
      rawQuery: string
    ): SearchHit[] => {
      const sql = `
        SELECT
          d.node_id, d.page_index, d.printed_page_label, d.title, d.section_title,
          d.body, d.kind, d.human_status, d.processing_state,
          bm25(search_fts) AS rank
        FROM search_fts
        JOIN documents d ON d.node_id = search_fts.node_id
        WHERE search_fts MATCH ?
        ${includeRejected ? '' : "AND d.human_status != 'rejected'"}
        ORDER BY rank ASC
        LIMIT ?
      `;
      const rows = db.prepare(sql).all(matchExpr, limit) as Array<Record<string, any>>;
      return rows.map((r) => ({
        nodeId: String(r.node_id),
        pageIndex: Number(r.page_index),
        printedPageLabel: r.printed_page_label ?? null,
        title: String(r.title ?? ''),
        sectionTitle: r.section_title ?? null,
        snippet: makeSnippet(String(r.body ?? ''), rawQuery.trim()),
        kind: String(r.kind ?? 'paragraph'),
        humanStatus: String(r.human_status ?? 'not_reviewed'),
        processingState: String(r.processing_state ?? 'processed'),
        mode,
        rank: Number(r.rank ?? 0),
      }));
    };

    const runLikeFallback = (
      needle: string,
      includeRejected: boolean,
      limit: number,
      rawQuery: string
    ): SearchHit[] => {
      const sql = `
        SELECT
          node_id, page_index, printed_page_label, title, section_title,
          body, kind, human_status, processing_state
        FROM documents
        WHERE (body LIKE ? OR title LIKE ? OR COALESCE(section_title, '') LIKE ?)
        ${includeRejected ? '' : "AND human_status != 'rejected'"}
        LIMIT ?
      `;
      const pat = `%${needle}%`;
      const rows = db.prepare(sql).all(pat, pat, pat, limit) as Array<Record<string, any>>;
      return rows.map((r) => ({
        nodeId: String(r.node_id),
        pageIndex: Number(r.page_index),
        printedPageLabel: r.printed_page_label ?? null,
        title: String(r.title ?? ''),
        sectionTitle: r.section_title ?? null,
        snippet: makeSnippet(String(r.body ?? ''), rawQuery.trim()),
        kind: String(r.kind ?? 'paragraph'),
        humanStatus: String(r.human_status ?? 'not_reviewed'),
        processingState: String(r.processing_state ?? 'processed'),
        mode: 'LIKE_FALLBACK',
        rank: 0,
      }));
    };

    return {
      mode: 'SQLITE_FTS5',
      schemaVersion: metadata.schema_version ?? null,
      metadata,
      documentsCount: docsCount,
      ftsCount,
      yoFolded: metadata.yo_folded === 'true',
      tokenizer: metadata.tokenizer ?? null,
      query(rawQuery, options) {
        const limit = options?.limit ?? 30;
        const includeRejected = options?.includeRejected ?? false;
        const trimmed = rawQuery.trim();
        if (!trimmed) return [];

        const normalized = normalizeQueryLikeBrn(trimmed);
        const tokens = normalized.split(' ').filter(Boolean);
        if (tokens.length > 0) {
          const matchExpr = tokens.map(escapeFtsToken).join(' AND ');
          try {
            const ftsHits = runFtsQuery(matchExpr, 'FTS5', includeRejected, limit, trimmed);
            if (ftsHits.length > 0) return ftsHits;
          } catch {
            // fall through to LIKE_FALLBACK
          }
        }
        // Known BRN searchIndexBuilder.ts fallback behavior (case-sensitive for Cyrillic in SQLite LIKE)
        return runLikeFallback(trimmed, includeRejected, limit, trimmed);
      },
      queryStrictPhrase(phrase, options) {
        const limit = options?.limit ?? 30;
        const trimmed = phrase.trim();
        if (!trimmed) return [];
        const norm = normalizeQueryLikeBrn(trimmed);
        const expr = `"${norm.replace(/"/g, '""')}"`;
        try {
          return runFtsQuery(expr, 'FTS5_PHRASE', false, limit, trimmed);
        } catch {
          return [];
        }
      },
      close,
    };
  } catch (err) {
    diagnostics.push({
      code: 'SEARCH_DB_INSPECT_ERROR',
      severity: 'ERROR',
      stage: 'search_db',
      file: 'search.db',
      message: `Failed inspecting search.db: ${(err as Error).message}`,
    });
    close();
    return null;
  }
}
