import fs from 'node:fs';
import path from 'node:path';
import { importBpkgFile } from './importer.ts';

const baseDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const defaultPkg = path.resolve(baseDir, '../test-data/book_15d6c47d88431813.v1_0_0_with_search.bpkg');
const targetPkg = process.argv[2] ? path.resolve(process.argv[2]) : defaultPkg;

const session = importBpkgFile(targetPkg);
try {
  const summary = {
    ok: session.ok,
    sourceFile: session.sourceFile,
    entryCount: session.entryCount,
    stages: session.stages,
    diagnosticsCount: session.diagnostics.length,
    diagnostics: session.diagnostics,
    bookIr: session.bookIr
      ? {
          contractVersion: session.bookIr.contractVersion,
          bookId: session.bookIr.bookId,
          title: session.bookIr.passport.title,
          packageVariant: session.bookIr.packageVariant,
          completenessTier: session.bookIr.completenessTier,
          productionReadiness: session.bookIr.productionReadiness,
          pageCount: session.bookIr.pages.length,
          blockCount: session.bookIr.blocks.length,
          anchorCount: session.bookIr.blocks.reduce((n, b) => n + b.anchors.length, 0),
          tocRootCount: session.bookIr.toc.length,
          assetCount: session.bookIr.assetPaths.length,
          sourcePdfSha256: session.bookIr.sourcePdf.sha256,
          searchDb: session.bookIr.searchDb,
        }
      : null,
  };

  console.log(JSON.stringify(summary, null, 2));

  if (session.ok && session.readerModel) {
    const previewDir = path.join(baseDir, 'reader-preview');
    fs.mkdirSync(previewDir, { recursive: true });
    const assetsDir = path.join(previewDir, 'assets');
    fs.mkdirSync(assetsDir, { recursive: true });

    // Extract referenced images so standalone preview renders real book figures/cover
    for (const rel of session.readerModel.assetPaths) {
      const entry = session.entriesByPath.get(rel);
      if (entry) {
        const dest = path.join(previewDir, rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, entry.data);
      }
    }

    fs.writeFileSync(
      path.join(previewDir, 'book-ir-preview.json'),
      JSON.stringify(session.readerModel, null, 2),
      'utf8'
    );
    fs.writeFileSync(
      path.join(previewDir, 'import-summary.json'),
      JSON.stringify(summary, null, 2),
      'utf8'
    );
  }
} finally {
  session.close();
}
