import React, { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCw, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { BookPage, BboxRect } from '../prototype/types';

interface Screen5PdfViewerProps {
  pages: BookPage[];
  pdfPage: number;
  highlightBbox?: BboxRect;
  sourcePdfName: string;
  onSelectPdfPage: (nextPdfPage: number) => void;
  onReturnToDigital: (printedPage: number) => void;
  isSplitPane?: boolean;
  onCloseSplitPane?: () => void;
}

export const Screen5PdfViewer: React.FC<Screen5PdfViewerProps> = ({
  pages,
  pdfPage,
  highlightBbox,
  sourcePdfName,
  onSelectPdfPage,
  onReturnToDigital,
  isSplitPane = false,
  onCloseSplitPane,
}) => {
  const [zoomPct, setZoomPct] = useState<number>(100);

  const currentIdx = pages.findIndex((p) => p.pdfPage === pdfPage);
  const matchedPage = currentIdx >= 0 ? pages[currentIdx] : pages[2]; // fallback to p.14 / pdf 16
  const prevPdf = currentIdx > 0 ? pages[currentIdx - 1] : null;
  const nextPdf = currentIdx >= 0 && currentIdx < pages.length - 1 ? pages[currentIdx + 1] : null;

  const basePaperWidth = isSplitPane ? 320 : 360;

  return (
    <div className={isSplitPane ? 'space-y-3 px-4 pb-6 pt-3' : 'mx-auto max-w-3xl space-y-3 px-4 pb-6 pt-3'}>
      {/* PDF Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoomPct((z) => Math.max(75, z - 25))}
            disabled={zoomPct <= 75}
            aria-label="Уменьшить масштаб PDF"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[46px] text-center text-xs font-medium text-slate-700 font-mono-num">
            {zoomPct}%
          </span>
          <button
            type="button"
            onClick={() => setZoomPct((z) => Math.min(175, z + 25))}
            disabled={zoomPct >= 175}
            aria-label="Увеличить масштаб PDF"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomPct(100)}
            aria-label="Сбросить масштаб"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
        </div>

        {isSplitPane && onCloseSplitPane ? (
          <button
            type="button"
            onClick={onCloseSplitPane}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <span>Скрыть PDF</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onReturnToDigital(matchedPage.printedPage)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-800 px-3 text-xs font-medium text-white hover:bg-teal-900"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">К цифровому тексту</span>
          </button>
        )}
      </div>

      {/* Immutable Source Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-600">
        <span>Неизменяемый первоисточник: {sourcePdfName}</span>
        <span className="font-mono-num font-semibold text-slate-900">
          PDF с. {matchedPage.pdfPage} (книга стр. {matchedPage.printedPage})
        </span>
      </div>

      {highlightBbox && (
        <div className="rounded-xl border border-lime-400 bg-[#F2FCE2] px-3 py-2 text-xs text-lime-950">
          Выделена область привязки: <strong>{highlightBbox.label}</strong>
        </div>
      )}

      {/* Simulated Archival Scanned Page Canvas */}
      <div className="overflow-auto rounded-2xl border border-stone-300 bg-stone-200/70 p-3">
        <div
          className="pdf-paper-surface relative mx-auto origin-top rounded-sm border border-stone-300 p-5 shadow-sm transition-transform duration-150"
          style={{
            width: `${Math.round((basePaperWidth * zoomPct) / 100)}px`,
            minHeight: `${Math.round((460 * zoomPct) / 100)}px`,
          }}
          aria-label={`Скан страницы ${matchedPage.pdfPage} оригинального PDF`}
        >
          {/* Running Header */}
          <div className="mb-4 border-b border-stone-300/80 pb-1.5 text-center font-book text-[10px] tracking-widest text-stone-600 uppercase">
            {matchedPage.pdfScanLines.header}
          </div>

          {/* Heading */}
          {matchedPage.pdfScanLines.heading && (
            <h3 className="mb-3 text-center font-book text-xs font-semibold text-stone-900">
              {matchedPage.pdfScanLines.heading}
            </h3>
          )}

          {/* Scanned Paragraphs */}
          <div className="space-y-2.5 font-book text-[11px] leading-[1.6] text-stone-800">
            {matchedPage.pdfScanLines.paragraphs.map((para, idx) => (
              <p key={idx} className="text-justify indent-4">
                {para}
              </p>
            ))}
          </div>

          {/* Formula / Equation Plate */}
          {matchedPage.pdfScanLines.formulaBox && (
            <div className="my-4 rounded border border-stone-300 bg-stone-100/80 px-3 py-2 text-center font-mono-num text-[11px] text-stone-900">
              {matchedPage.pdfScanLines.formulaBox}
            </div>
          )}

          {/* Damaged OCR Overlay on Scan */}
          {matchedPage.pdfScanLines.damagedMask && (
            <div
              className="mt-4 rounded border border-dashed border-amber-600/60 bg-stone-300/60 p-3 text-center text-[10px] text-stone-700"
              aria-label="Повреждённая область скана"
            >
              [Выцветший участок оригинала: {matchedPage.pdfScanLines.damagedMask.label}]
            </div>
          )}

          {/* Bbox Highlight Overlay when opened from Search or Reconstruction Audit */}
          {highlightBbox && (
            <div
              className="pointer-events-none absolute rounded border-2 border-lime-700 bg-lime-300/30"
              style={{
                left: `${highlightBbox.x * 100}%`,
                top: `${highlightBbox.y * 100}%`,
                width: `${highlightBbox.w * 100}%`,
                height: `${highlightBbox.h * 100}%`,
              }}
              aria-label={`Выделение фрагмента: ${highlightBbox.label}`}
            >
              <span className="absolute -top-5 left-0 rounded bg-lime-900 px-1.5 py-0.5 text-[9px] font-medium whitespace-nowrap text-white">
                {highlightBbox.label}
              </span>
            </div>
          )}

          {/* Footer stamp */}
          <div className="mt-8 border-t border-stone-200 pt-2 text-center text-[9px] text-stone-500">
            Макет скана исходного PDF (1962) · Демонстрационная страница
          </div>
        </div>
      </div>

      {/* Page Navigation in PDF */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => prevPdf && onSelectPdfPage(prevPdf.pdfPage)}
          disabled={!prevPdf}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>{prevPdf ? `PDF с. ${prevPdf.pdfPage}` : 'Начало'}</span>
        </button>
        <button
          type="button"
          onClick={() => nextPdf && onSelectPdfPage(nextPdf.pdfPage)}
          disabled={!nextPdf}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
        >
          <span>{nextPdf ? `PDF с. ${nextPdf.pdfPage}` : 'Конец выборки'}</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
