import React, { useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  FileText,
  AlertTriangle,
  RotateCcw,
  X,
  Info,
} from 'lucide-react';
import {
  BookPage,
  BboxRect,
  ReaderTheme,
  ReconstructionInfo,
  ScreenId,
} from '../prototype/types';

interface Screen2ReaderProps {
  pages: BookPage[];
  currentPage: BookPage;
  totalExpectedPages: number;
  fontSizePx: number;
  readerTheme: ReaderTheme;
  isBookmarked: boolean;
  onChangeFontSize: (next: number) => void;
  onChangeTheme: (next: ReaderTheme) => void;
  onSelectPage: (printedPage: number, via: string) => void;
  onToggleBookmark: (page: BookPage) => void;
  onOpenPdf: (pdfPage: number, highlightBbox?: BboxRect) => void;
  onNavigate: (screen: ScreenId) => void;
  initialActiveReconstruction?: ReconstructionInfo | null;
  onClearInitialReconstruction?: () => void;
  isSplitPane?: boolean;
}

export const Screen2Reader: React.FC<Screen2ReaderProps> = ({
  pages,
  currentPage,
  totalExpectedPages,
  fontSizePx,
  readerTheme,
  isBookmarked,
  onChangeFontSize,
  onChangeTheme,
  onSelectPage,
  onToggleBookmark,
  onOpenPdf,
  onNavigate,
  initialActiveReconstruction,
  onClearInitialReconstruction,
  isSplitPane = false,
}) => {
  const [selectedReconstruction, setSelectedReconstruction] = useState<ReconstructionInfo | null>(
    initialActiveReconstruction ?? null
  );

  // Sync external scenario trigger if provided
  React.useEffect(() => {
    if (initialActiveReconstruction) {
      setSelectedReconstruction(initialActiveReconstruction);
      onClearInitialReconstruction?.();
    }
  }, [initialActiveReconstruction, onClearInitialReconstruction]);

  const currentIdx = pages.findIndex((p) => p.printedPage === currentPage.printedPage);
  const prevPage = currentIdx > 0 ? pages[currentIdx - 1] : null;
  const nextPage = currentIdx >= 0 && currentIdx < pages.length - 1 ? pages[currentIdx + 1] : null;

  const progressPct = Math.min(100, Math.round((currentPage.printedPage / totalExpectedPages) * 100));

  const themeClasses =
    readerTheme === 'dark'
      ? 'bg-slate-900 text-slate-100 border-slate-800'
      : readerTheme === 'sepia'
      ? 'bg-[#F8F1E3] text-[#2D2418] border-[#E6DAC2]'
      : 'bg-white text-slate-900 border-slate-200';

  const mutedTextClass =
    readerTheme === 'dark'
      ? 'text-slate-400'
      : readerTheme === 'sepia'
      ? 'text-[#6E5C45]'
      : 'text-slate-500';

  return (
    <div className={isSplitPane ? 'flex flex-col gap-3 px-4 pb-6 pt-3' : 'mx-auto flex max-w-3xl flex-col gap-3 px-4 pb-6 pt-3'}>
      {/* Reader Controls Row (Font Size, Theme, Bookmark, PDF) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center gap-1" role="group" aria-label="Размер шрифта">
          <button
            type="button"
            onClick={() => onChangeFontSize(Math.max(14, fontSizePx - 1))}
            disabled={fontSizePx <= 14}
            aria-label="Уменьшить шрифт"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            A−
          </button>
          <span className="px-1.5 text-xs text-slate-600 font-mono-num">{fontSizePx}px</span>
          <button
            type="button"
            onClick={() => onChangeFontSize(Math.min(22, fontSizePx + 1))}
            disabled={fontSizePx >= 22}
            aria-label="Увеличить шрифт"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            A+
          </button>
        </div>

        {/* Reading Surface Theme */}
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Тема чтения">
          {(
            [
              { id: 'light', label: 'Светлая' },
              { id: 'sepia', label: 'Сепия' },
              { id: 'dark', label: 'Тёмная' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTheme(item.id)}
              className={`min-h-[34px] rounded-md px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                readerTheme === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleBookmark(currentPage)}
            aria-pressed={isBookmarked}
            aria-label={isBookmarked ? 'Удалить закладку' : 'Добавить закладку'}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              isBookmarked
                ? 'border-teal-700 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-teal-800 text-teal-800' : ''}`} aria-hidden="true" />
            <span className="whitespace-nowrap">{isBookmarked ? 'В закладках' : 'Закладка'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPdf(currentPage.pdfPage)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-800 px-3 text-xs font-medium text-white transition-colors hover:bg-teal-900"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">Оригинал PDF</span>
          </button>
        </div>
      </div>

      {/* Progress Header & Page Reliability Notice */}
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
          <span className="truncate font-medium text-slate-800">{currentPage.chapterTitle}</span>
          <span className="shrink-0 font-mono-num">
            стр. {currentPage.printedPage} / {totalExpectedPages} · PDF с. {currentPage.pdfPage}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div
            className="h-full rounded-full bg-teal-700 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {currentPage.pageReliability === 'CONTAINS_RECONSTRUCTIONS' && (
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
            <span>
              На странице есть локально восстановленные фрагменты (нажмите на выделение{' '}
              <span className="inline-block rounded bg-[#DCFCE7] px-1 font-medium text-emerald-950">
                ↺ текст
              </span>{' '}
              для сверки с PDF).
            </span>
            <button
              type="button"
              onClick={() => onNavigate('status')}
              className="shrink-0 font-semibold text-teal-800 underline underline-offset-2"
            >
              Статус книги
            </button>
          </div>
        )}

        {currentPage.pageReliability === 'DAMAGED_OCR' && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              Страница присутствует в <code className="font-mono-num">source.pdf</code>, но
              содержит повреждённый скан (неполное распознавание). Точность не гарантируется.
            </div>
          </div>
        )}
      </div>

      {/* Main Digital Reading Canvas */}
      <article
        className={`rounded-2xl border p-5 transition-colors ${themeClasses}`}
        aria-label={`Страница ${currentPage.printedPage}`}
      >
        <div className={`mb-4 flex items-center justify-between text-xs ${mutedTextClass}`}>
          <span>{currentPage.sectionTitle}</span>
          <span className="font-mono-num">стр. {currentPage.printedPage}</span>
        </div>

        <div className="space-y-4">
          {currentPage.blocks.map((block) => {
            if (block.kind === 'gap_notice') {
              return (
                <div
                  key={block.id}
                  className="rounded-xl border border-rose-300 bg-rose-50/90 p-3.5 text-slate-900"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-rose-950">
                        Разрыв оригинала: {block.gapRange}
                      </p>
                      <p className="leading-relaxed text-rose-900">{block.gapReason}</p>
                      <button
                        type="button"
                        onClick={() => onNavigate('status')}
                        className="mt-1 inline-flex min-h-[36px] items-center font-semibold text-rose-900 underline underline-offset-2"
                      >
                        Смотреть карту пропусков в разделе «Состояние книги»
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            if (block.kind === 'future_extension_notice') {
              return (
                <div
                  key={block.id}
                  className={`rounded-xl border p-3 text-xs ${
                    readerTheme === 'dark'
                      ? 'border-slate-700 bg-slate-800/70 text-slate-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-semibold">
                        {block.spans.map((s) => s.text).join('')}
                      </p>
                      <p className="leading-relaxed opacity-85">{block.futureExtensionCaption}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenPdf(currentPage.pdfPage, block.bbox)}
                      className="min-h-[38px] shrink-0 rounded-lg border border-teal-700/30 bg-teal-50 px-2.5 py-1.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-100"
                    >
                      Сверить в PDF
                    </button>
                  </div>
                </div>
              );
            }

            if (block.kind === 'heading' || block.kind === 'subheading') {
              return (
                <h2
                  key={block.id}
                  className="font-book text-lg leading-snug font-semibold"
                >
                  {block.spans.map((span, i) => (
                    <span key={i}>{span.text}</span>
                  ))}
                </h2>
              );
            }

            return (
              <p
                key={block.id}
                className="font-book leading-[1.72]"
                style={{ fontSize: `${fontSizePx}px` }}
              >
                {block.spans.map((span, idx) => {
                  if (!span.reconstruction) {
                    return <React.Fragment key={idx}>{span.text}</React.Fragment>;
                  }
                  const rec = span.reconstruction;
                  const isUncertain = rec.status === 'UNCERTAIN';
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedReconstruction(rec)}
                      className={`mx-0.5 inline rounded-md px-1.5 py-0.5 text-left font-medium underline decoration-dashed underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${
                        isUncertain
                          ? 'bg-amber-200/80 text-amber-950 decoration-amber-700 hover:bg-amber-300/80'
                          : 'bg-[#DDF5BE] text-[#1A2E05] decoration-[#4D7C0F] hover:bg-[#CFF0A5]'
                      }`}
                      title="Нажмите, чтобы проверить оригинал и причину восстановления"
                    >
                      <span>{span.text}</span>
                      <span
                        className="ml-1 inline-block text-[0.78em] font-semibold opacity-80"
                        aria-hidden="true"
                      >
                        {isUncertain ? '[?]' : '[↺]'}
                      </span>
                    </button>
                  );
                })}
              </p>
            );
          })}
        </div>
      </article>

      {/* Prev / Next Page Navigation */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => prevPage && onSelectPage(prevPage.printedPage, 'Листание назад')}
          disabled={!prevPage}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>{prevPage ? `Пред. (стр. ${prevPage.printedPage})` : 'Начало'}</span>
        </button>
        <button
          type="button"
          onClick={() => nextPage && onSelectPage(nextPage.printedPage, 'Листание вперёд')}
          disabled={!nextPage}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-40"
        >
          <span>{nextPage ? `След. (стр. ${nextPage.printedPage})` : 'Конец выборки'}</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Reconstruction Bottom Sheet / Dialog Modal (G0-01) */}
      {selectedReconstruction && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rec-modal-title"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                {selectedReconstruction.status === 'RECONSTRUCTED' ? (
                  <RotateCcw className="h-4 w-4 text-lime-700" aria-hidden="true" />
                ) : (
                  <Info className="h-4 w-4 text-amber-700" aria-hidden="true" />
                )}
                <h3 id="rec-modal-title" className="text-sm font-semibold text-slate-900">
                  {selectedReconstruction.status === 'RECONSTRUCTED'
                    ? 'Локально восстановленный фрагмент'
                    : 'Повреждённый / неопределённый фрагмент'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReconstruction(null)}
                aria-label="Закрыть пояснение"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scan Crop Simulation Box */}
            <div className="mt-3 rounded-xl border border-stone-300 bg-[#F9F6EE] p-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] text-stone-600">
                <span>Вырезка из оригинального скана</span>
                <span className="font-mono-num">PDF с. {selectedReconstruction.pdfPage}</span>
              </div>
              <div className="rounded-lg border border-stone-300/80 bg-white/80 px-3 py-2.5 font-book text-sm text-stone-800">
                <span>{selectedReconstruction.scanSnippetBefore}</span>
                <span className="mx-0.5 rounded bg-amber-100 px-1 font-mono-num text-xs text-rose-800">
                  {selectedReconstruction.scanSnippetDamaged}
                </span>
                <span>{selectedReconstruction.scanSnippetAfter}</span>
              </div>
            </div>

            {/* Audit Comparison */}
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <dt className="text-slate-500">Исходное состояние в распознавании</dt>
                <dd className="mt-0.5 font-mono-num font-medium text-slate-900">
                  {selectedReconstruction.rawText}
                </dd>
              </div>
              <div className="rounded-xl border border-lime-300 bg-[#F3FBE7] p-3">
                <dt className="text-lime-900">Восстановленное значение в тексте</dt>
                <dd className="mt-0.5 font-book text-sm font-semibold text-lime-950">
                  {selectedReconstruction.effectiveText}
                </dd>
              </div>
              <div className="px-1">
                <dt className="font-semibold text-slate-800">Причина и основание восстановления</dt>
                <dd className="mt-1 leading-relaxed text-slate-600">
                  {selectedReconstruction.rationale}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedReconstruction;
                  setSelectedReconstruction(null);
                  onOpenPdf(target.pdfPage, target.bbox);
                }}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 text-xs font-semibold text-white hover:bg-teal-900"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Открыть это место в PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedReconstruction(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
