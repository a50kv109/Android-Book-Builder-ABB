import { createHash } from 'node:crypto';
import type { SafeZipEntry } from './zipReader.ts';
import type { DiagnosticItem } from './types.ts';
import type { ProductionJsonFile } from './schemaValidator.ts';

export function sha256Hex(buf: Buffer | string): string {
  return createHash('sha256').update(buf).digest('hex');
}

export function verifyContainerIntegrity(
  byPath: Map<string, SafeZipEntry>,
  diagnostics: DiagnosticItem[]
): boolean {
  let ok = true;

  // 1) Mandatory immutable source.pdf (STORE = 0)
  const srcPdf = byPath.get('source.pdf');
  if (!srcPdf) {
    diagnostics.push({
      code: 'MISSING_SOURCE_PDF',
      severity: 'ERROR',
      stage: 'integrity',
      file: 'source.pdf',
      message: 'Mandatory immutable source.pdf is missing from archive (G0-01 / ABB-D06)',
    });
    ok = false;
  } else if (srcPdf.method !== 0) {
    diagnostics.push({
      code: 'SOURCE_PDF_NOT_STORE',
      severity: 'ERROR',
      stage: 'integrity',
      file: 'source.pdf',
      message: `source.pdf must use ZIP STORE (method 0), got method ${srcPdf.method}`,
    });
    ok = false;
  }

  // 2) Mandatory M0.2 package-integrity.json (no self-hash, covers every other entry)
  const integrityEntry = byPath.get('package-integrity.json');
  if (!integrityEntry) {
    diagnostics.push({
      code: 'MISSING_INTEGRITY_FILE',
      severity: 'ERROR',
      stage: 'integrity',
      file: 'package-integrity.json',
      message: 'Mandatory package-integrity.json is missing from archive',
    });
    return false;
  }

  let integrity: { algorithm?: string; files?: Record<string, { sha256?: string; size_bytes?: number }> };
  try {
    integrity = JSON.parse(integrityEntry.data.toString('utf8'));
  } catch (err) {
    diagnostics.push({
      code: 'INVALID_INTEGRITY_JSON',
      severity: 'ERROR',
      stage: 'integrity',
      file: 'package-integrity.json',
      message: `Failed to parse package-integrity.json: ${(err as Error).message}`,
    });
    return false;
  }

  if (integrity.algorithm !== 'sha256' || !integrity.files || typeof integrity.files !== 'object') {
    diagnostics.push({
      code: 'INVALID_INTEGRITY_FORMAT',
      severity: 'ERROR',
      stage: 'integrity',
      file: 'package-integrity.json',
      message: 'package-integrity.json must specify algorithm="sha256" and files object',
    });
    return false;
  }

  if ('package-integrity.json' in integrity.files) {
    diagnostics.push({
      code: 'INTEGRITY_SELF_HASH_FORBIDDEN',
      severity: 'ERROR',
      stage: 'integrity',
      file: 'package-integrity.json',
      message: 'package-integrity.json must not hash itself',
    });
    ok = false;
  }

  for (const [entryPath, entry] of byPath.entries()) {
    if (entryPath === 'package-integrity.json') continue;
    const rec = integrity.files[entryPath];
    if (!rec) {
      diagnostics.push({
        code: 'INTEGRITY_UNREGISTERED_FILE',
        severity: 'ERROR',
        stage: 'integrity',
        file: entryPath,
        message: `File "${entryPath}" exists in ZIP but is not listed in package-integrity.json`,
      });
      ok = false;
      continue;
    }
    const actualSha = sha256Hex(entry.data);
    if (rec.sha256 !== actualSha) {
      diagnostics.push({
        code: 'INTEGRITY_SHA256_MISMATCH',
        severity: 'ERROR',
        stage: 'integrity',
        file: entryPath,
        message: `SHA-256 mismatch for "${entryPath}": expected ${rec.sha256}, actual ${actualSha}`,
      });
      ok = false;
    }
    if (rec.size_bytes !== entry.data.length) {
      diagnostics.push({
        code: 'INTEGRITY_SIZE_MISMATCH',
        severity: 'ERROR',
        stage: 'integrity',
        file: entryPath,
        message: `Byte size mismatch for "${entryPath}": expected ${rec.size_bytes}, actual ${entry.data.length}`,
      });
      ok = false;
    }
  }

  for (const listedPath of Object.keys(integrity.files)) {
    if (listedPath === 'package-integrity.json') continue;
    if (!byPath.has(listedPath)) {
      diagnostics.push({
        code: 'INTEGRITY_MISSING_FILE',
        severity: 'ERROR',
        stage: 'integrity',
        file: listedPath,
        message: `File "${listedPath}" listed in package-integrity.json is missing from ZIP`,
      });
      ok = false;
    }
  }

  // Zero-hash placeholder guard (lesson from Vanin M0.2 audit)
  if (srcPdf) {
    const srcSha = sha256Hex(srcPdf.data);
    if (/^0+$/.test(srcSha)) {
      diagnostics.push({
        code: 'ZERO_SHA256_FORBIDDEN',
        severity: 'ERROR',
        stage: 'integrity',
        file: 'source.pdf',
        message: 'Zero-filled SHA-256 placeholder is forbidden',
      });
      ok = false;
    }
  }

  return ok;
}

/**
 * Checks all 8 referential integrity rules from BPKG_V1_0_0_CONTRACT_PROPOSAL.md §4.
 */
export function verifyCrossReferences(
  byPath: Map<string, SafeZipEntry>,
  docs: Record<ProductionJsonFile, Record<string, any>>,
  manifest: Record<string, any> | null,
  diagnostics: DiagnosticItem[]
): boolean {
  let ok = true;
  const meta = docs['package-meta.json'];
  const bookSource = docs['content/book-source.json'];
  const pageMap = docs['navigation/page-map.json'];
  const passport = docs['passport/metadata.json'];
  const sources = docs['provenance/sources.json'];
  const readiness = docs['reports/readiness-report.json'];

  const bookId = meta.book_id as string;
  const sourceSha = meta.source_pdf_sha256 as string;

  // Rule 1: book_id & source_pdf_sha256 consistency across all files
  for (const [label, obj] of [
    ['content/book-source.json', bookSource],
    ['navigation/page-map.json', pageMap],
    ['passport/metadata.json', passport],
    ['provenance/sources.json', sources],
    ['reports/readiness-report.json', readiness],
    ...(manifest ? [['manifest.json', manifest] as const] : []),
  ] as Array<[string, Record<string, any>]>) {
    if (obj.book_id !== bookId) {
      diagnostics.push({
        code: 'BOOK_ID_MISMATCH',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: label,
        path: '/book_id',
        message: `book_id mismatch: expected "${bookId}", got "${obj.book_id}"`,
      });
      ok = false;
    }
    if ('source_pdf_sha256' in obj && obj.source_pdf_sha256 !== sourceSha) {
      diagnostics.push({
        code: 'SOURCE_SHA256_MISMATCH',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: label,
        path: '/source_pdf_sha256',
        message: `source_pdf_sha256 mismatch: expected "${sourceSha}", got "${obj.source_pdf_sha256}"`,
      });
      ok = false;
    }
  }

  // Rule 2 & 3: source.pdf matches primary_original in provenance/sources.json
  const srcPdf = byPath.get('source.pdf');
  const primaryId = sources.primary_source_id as string;
  const primaryRec = (sources.sources as Array<Record<string, any>> | undefined)?.find(
    (s) => s.source_id === primaryId
  );
  if (!primaryRec) {
    diagnostics.push({
      code: 'PRIMARY_SOURCE_NOT_FOUND',
      severity: 'ERROR',
      stage: 'cross_ref',
      file: 'provenance/sources.json',
      path: '/primary_source_id',
      message: `primary_source_id "${primaryId}" does not match any entry in sources[]`,
    });
    ok = false;
  } else {
    if (primaryRec.role !== 'primary_original') {
      diagnostics.push({
        code: 'PRIMARY_SOURCE_WRONG_ROLE',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'provenance/sources.json',
        message: `primary_source_id "${primaryId}" has role "${primaryRec.role}" instead of "primary_original"`,
      });
      ok = false;
    }
    if (srcPdf) {
      const actualPdfSha = sha256Hex(srcPdf.data);
      if (actualPdfSha !== sourceSha || primaryRec.sha256 !== actualPdfSha) {
        diagnostics.push({
          code: 'SOURCE_PDF_HASH_DRIFT',
          severity: 'ERROR',
          stage: 'cross_ref',
          file: 'source.pdf',
          message: `Actual source.pdf SHA-256 (${actualPdfSha}) does not match metadata/sources`,
        });
        ok = false;
      }
      if (primaryRec.size_bytes !== srcPdf.data.length) {
        diagnostics.push({
          code: 'SOURCE_PDF_SIZE_DRIFT',
          severity: 'ERROR',
          stage: 'cross_ref',
          file: 'provenance/sources.json',
          message: `primary_original.size_bytes (${primaryRec.size_bytes}) != actual (${srcPdf.data.length})`,
        });
        ok = false;
      }
    }
  }

  // readiness consistency between package-meta and readiness-report
  if (meta.production_readiness !== readiness.production_readiness) {
    diagnostics.push({
      code: 'READINESS_STATUS_MISMATCH',
      severity: 'ERROR',
      stage: 'cross_ref',
      file: 'reports/readiness-report.json',
      message: `production_readiness mismatch: package-meta="${meta.production_readiness}" vs readiness-report="${readiness.production_readiness}"`,
    });
    ok = false;
  }

  // Rule 4 & 7: blocks uniqueness, reading_order, parent_node_id, caption_node_id, anchors, bbox, quote_hash
  const blocks = (bookSource.blocks as Array<Record<string, any>>) ?? [];
  const blockById = new Map<string, Record<string, any>>();
  let prevOrder = -1;
  const pageCount = pageMap.page_count as number;

  for (let i = 0; i < blocks.length; i++) {
    const blk = blocks[i];
    const nid = blk.node_id as string;
    if (blockById.has(nid)) {
      diagnostics.push({
        code: 'DUPLICATE_NODE_ID',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'content/book-source.json',
        path: `/blocks/${i}/node_id`,
        message: `Duplicate node_id "${nid}"`,
      });
      ok = false;
    }
    blockById.set(nid, blk);

    if (typeof blk.reading_order !== 'number' || blk.reading_order <= prevOrder) {
      diagnostics.push({
        code: 'NON_INCREASING_READING_ORDER',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'content/book-source.json',
        path: `/blocks/${i}/reading_order`,
        message: `reading_order (${blk.reading_order}) must strictly increase past ${prevOrder} on node "${nid}"`,
      });
      ok = false;
    }
    prevOrder = blk.reading_order;

    if (blk.page_index < 0 || blk.page_index >= pageCount) {
      diagnostics.push({
        code: 'INVALID_PAGE_INDEX',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'content/book-source.json',
        path: `/blocks/${i}/page_index`,
        message: `Block "${nid}" references out-of-range page_index ${blk.page_index} (page_count=${pageCount})`,
      });
      ok = false;
    }

    // raw_text_hash verification
    const expectedRawHash = sha256Hex(Buffer.from(String(blk.raw_text ?? ''), 'utf8'));
    if (blk.raw_text_hash !== expectedRawHash) {
      diagnostics.push({
        code: 'RAW_TEXT_HASH_MISMATCH',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'content/book-source.json',
        path: `/blocks/${i}/raw_text_hash`,
        message: `raw_text_hash mismatch on "${nid}"`,
      });
      ok = false;
    }

    // Anchors: bbox + quote_hash
    for (let j = 0; j < (blk.anchors?.length ?? 0); j++) {
      const anc = blk.anchors[j];
      if (anc.kind === 'region_anchor' && Array.isArray(anc.bbox)) {
        const [x0, y0, x1, y1] = anc.bbox as number[];
        if (!(x1 > x0 && y1 > y0)) {
          diagnostics.push({
            code: 'INVALID_BBOX',
            severity: 'ERROR',
            stage: 'cross_ref',
            file: 'content/book-source.json',
            path: `/blocks/${i}/anchors/${j}/bbox`,
            message: `Invalid bbox [${x0},${y0},${x1},${y1}] on "${nid}" (requires x1>x0 && y1>y0)`,
          });
          ok = false;
        }
      }
      if (anc.kind === 'text_anchor') {
        const cs = anc.char_start;
        const ce = anc.char_end;
        if (typeof cs === 'number' && typeof ce === 'number') {
          if (ce <= cs || ce > String(blk.raw_text ?? '').length) {
            diagnostics.push({
              code: 'INVALID_TEXT_ANCHOR_RANGE',
              severity: 'ERROR',
              stage: 'cross_ref',
              file: 'content/book-source.json',
              path: `/blocks/${i}/anchors/${j}`,
              message: `Invalid text_anchor range [${cs},${ce}] on "${nid}" (raw_text.length=${String(blk.raw_text ?? '').length})`,
            });
            ok = false;
          } else {
            const slice = String(blk.raw_text ?? '').slice(cs, ce);
            const expectedQuote = sha256Hex(Buffer.from(slice, 'utf8'));
            if (anc.quote_hash !== expectedQuote) {
              diagnostics.push({
                code: 'QUOTE_HASH_MISMATCH',
                severity: 'ERROR',
                stage: 'cross_ref',
                file: 'content/book-source.json',
                path: `/blocks/${i}/anchors/${j}/quote_hash`,
                message: `quote_hash mismatch on "${nid}" [${cs}:${ce}]`,
              });
              ok = false;
            }
          }
        }
      }
    }

    // Rule 5: figure_summary asset exists
    if (blk.figure_summary?.asset_path && !byPath.has(blk.figure_summary.asset_path)) {
      diagnostics.push({
        code: 'MISSING_FIGURE_ASSET',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'content/book-source.json',
        path: `/blocks/${i}/figure_summary/asset_path`,
        message: `Missing asset "${blk.figure_summary.asset_path}" referenced by "${nid}"`,
      });
      ok = false;
    }
  }

  // Secondary pass for parent_node_id & caption_node_id
  for (let i = 0; i < blocks.length; i++) {
    const blk = blocks[i];
    if (blk.parent_node_id && !blockById.has(blk.parent_node_id)) {
      diagnostics.push({
        code: 'DANGLING_PARENT_NODE_ID',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'content/book-source.json',
        path: `/blocks/${i}/parent_node_id`,
        message: `Block "${blk.node_id}" references missing parent_node_id "${blk.parent_node_id}"`,
      });
      ok = false;
    }
    if (blk.figure_summary?.caption_node_id && !blockById.has(blk.figure_summary.caption_node_id)) {
      diagnostics.push({
        code: 'DANGLING_CAPTION_NODE_ID',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'content/book-source.json',
        path: `/blocks/${i}/figure_summary/caption_node_id`,
        message: `Block "${blk.node_id}" references missing caption_node_id "${blk.figure_summary.caption_node_id}"`,
      });
      ok = false;
    }
  }

  // Rule 5: cover asset exists if ORIGINAL_COVER or GENERATED_COVER
  if (passport.cover?.asset_path && !byPath.has(passport.cover.asset_path)) {
    diagnostics.push({
      code: 'MISSING_COVER_ASSET',
      severity: 'ERROR',
      stage: 'cross_ref',
      file: 'passport/metadata.json',
      path: '/cover/asset_path',
      message: `Missing cover asset "${passport.cover.asset_path}"`,
    });
    ok = false;
  }

  // Rule 6: page-map covers 0..page_count-1 and matches blocks[].page_index bidirectionally
  const pages = (pageMap.pages as Array<Record<string, any>>) ?? [];
  if (pages.length !== pageCount) {
    diagnostics.push({
      code: 'PAGE_MAP_LENGTH_MISMATCH',
      severity: 'ERROR',
      stage: 'cross_ref',
      file: 'navigation/page-map.json',
      message: `pages.length (${pages.length}) != page_count (${pageCount})`,
    });
    ok = false;
  }

  const mappedNodes = new Map<string, number>();
  for (let i = 0; i < pages.length; i++) {
    const pg = pages[i];
    if (pg.page_index !== i) {
      diagnostics.push({
        code: 'PAGE_INDEX_SEQUENCE_ERROR',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'navigation/page-map.json',
        path: `/pages/${i}/page_index`,
        message: `Expected page_index ${i}, got ${pg.page_index}`,
      });
      ok = false;
    }
    for (const nid of pg.node_ids ?? []) {
      const target = blockById.get(nid);
      if (!target) {
        diagnostics.push({
          code: 'DANGLING_PAGE_NODE_ID',
          severity: 'ERROR',
          stage: 'cross_ref',
          file: 'navigation/page-map.json',
          message: `Page ${pg.page_index} lists unknown node_id "${nid}"`,
        });
        ok = false;
      } else if (target.page_index !== pg.page_index) {
        diagnostics.push({
          code: 'PAGE_NODE_BACKREF_MISMATCH',
          severity: 'ERROR',
          stage: 'cross_ref',
          file: 'navigation/page-map.json',
          message: `Page ${pg.page_index} lists "${nid}", whose page_index is ${target.page_index}`,
        });
        ok = false;
      }
      mappedNodes.set(nid, pg.page_index);
    }
  }
  for (const blk of blocks) {
    if (!mappedNodes.has(blk.node_id)) {
      diagnostics.push({
        code: 'BLOCK_MISSING_FROM_PAGE_MAP',
        severity: 'ERROR',
        stage: 'cross_ref',
        file: 'navigation/page-map.json',
        message: `Block "${blk.node_id}" (page ${blk.page_index}) missing from page-map.pages[].node_ids`,
      });
      ok = false;
    }
  }

  // Warn (do not fail) if toc_navigation points to unmatched node_id (per NODE_ID_POLICY §2)
  for (const item of (pageMap.toc_navigation as Array<Record<string, any>>) ?? []) {
    if (item.node_id && !blockById.has(item.node_id)) {
      diagnostics.push({
        code: 'TOC_NODE_ID_FALLBACK_PAGE',
        severity: 'WARNING',
        stage: 'cross_ref',
        file: 'navigation/page-map.json',
        message: `toc_navigation item "${item.title}" references missing node_id "${item.node_id}"; Reader will fall back to page_index ${item.page_index}`,
      });
    }
  }

  // Rule 8: search_db_included matches actual presence of search.db
  const hasSearchFile = byPath.has('search.db');
  if (Boolean(meta.search_db_included) !== hasSearchFile) {
    diagnostics.push({
      code: 'SEARCH_DB_PRESENCE_MISMATCH',
      severity: 'ERROR',
      stage: 'cross_ref',
      file: 'package-meta.json',
      path: '/search_db_included',
      message: `search_db_included=${meta.search_db_included} but archive search.db present=${hasSearchFile}`,
    });
    ok = false;
  }

  // Check readiness-report structural_extraction.total_nodes vs actual blocks count
  const reportedTotal = readiness.metrics?.structural_extraction?.total_nodes;
  if (typeof reportedTotal === 'number' && reportedTotal !== blocks.length) {
    diagnostics.push({
      code: 'READINESS_NODE_COUNT_MISMATCH',
      severity: 'WARNING',
      stage: 'cross_ref',
      file: 'reports/readiness-report.json',
      message: `metrics.structural_extraction.total_nodes (${reportedTotal}) != blocks.length (${blocks.length})`,
    });
  }

  return ok;
}
