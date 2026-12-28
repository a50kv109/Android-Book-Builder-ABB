import React, { useState } from 'react';
import { BookOpen, Search, ListTree, ArrowRight, Eye } from 'lucide-react';
import { DemoBook, LayoutMode, ScreenId } from '../prototype/types';
import { BookCoverArtwork } from './BookCoverArtwork';
import { CompletenessNoticeBanner } from './CompletenessNoticeBanner';

interface Screen1BookCardProps {
  book: DemoBook;
  lastPrintedPage: number;
  layoutMode: LayoutMode;
  bookOpenCount: number;
  isWarningExpanded: boolean;
  onToggleWarningExpanded: () => void;
  onContinueReading: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const Screen1BookCard: React.FC<Screen1BookCardProps> = ({
  book,
  lastPrintedPage,
  layoutMode,
  bookOpenCount,
  isWarningExpanded,
  onToggleWarningExpanded,
  onContinueReading,
  onNavigate,
}) => {
  const { passport, quality } = book;
  const [previewFallbackCover, setPreviewFallbackCover] = useState(false);

  const isExpandedCard = layoutMode !== 'smartphone';

  return (
    <div className={isExpandedCard ? 'mx-auto max-w-4xl space-y-5 px-5 pb-8 pt-5' : 'space-y-4 px-4 pb-6 pt-3'}>
      {/* Book Cover + Identity Card (Adapts cleanly from compact vertical to 2-column Tablet/Medium) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className={isExpandedCard ? 'flex flex-row items-start gap-6 lg:gap-8' : 'space-y-4'}>
          <div className={isExpandedCard ? 'flex flex-col items-center gap-2.5' : 'flex items-start gap-4'}>
            <BookCoverArtwork
              passport={passport}
              size={isExpandedCard ? 'large' : 'compact'}
              forceNeutralFallback={previewFallbackCover}
            />

            {!isExpandedCard && (
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs text-slate-500">
                  {passport.authors} · {passport.year} г.
                </p>
                <h1 className="font-book text-lg leading-snug font-semibold text-slate-900">
                  {passport.title}
                </h1>
                <p className="text-xs leading-relaxed text-slate-600">{passport.subtitle}</p>
                <p className="pt-1 text-xs text-slate-500">
                  {passport.publisher} · {passport.edition}
                </p>
              </div>
            )}

            {/* Cover Provenance + Optional Neutral Fallback Verification Toggle */}
            {isExpandedCard && (
              <button
                type="button"
                onClick={() => setPreviewFallbackCover((v) => !v)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                title="Переключить вид обложки: оригинал из source.pdf или нейтральный переплёт"
              >
                <Eye className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <span>{previewFallbackCover ? 'Показать обложку PDF' : 'Без обложки в PDF'}</span>
              </button>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-4">
            {isExpandedCard && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-teal-800">
                  {passport.authors} · {passport.year} г. · {passport.cover.aspectRatioLabel}
                </p>
                <h1 className="font-book text-2xl leading-snug font-semibold text-slate-900">
                  {passport.title}
                </h1>
                <p className="text-sm leading-relaxed text-slate-600">{passport.subtitle}</p>
                <p className="text-xs text-slate-500">
                  {passport.publisher} ({passport.city}) · {passport.edition}
                </p>
              </div>
            )}

            {!isExpandedCard && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                <span>
                  {previewFallbackCover
                    ? passport.cover.fallbackSubtitle
                    : `Обложка из source.pdf · ${passport.cover.aspectRatioLabel}`}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewFallbackCover((v) => !v)}
                  className="shrink-0 font-medium text-teal-800 underline underline-offset-2"
                >
                  {previewFallbackCover ? 'Из PDF' : 'Без обложки'}
                </button>
              </div>
            )}

            {/* Primary CTA */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onContinueReading}
                className="flex min-h-[48px] w-full items-center justify-between rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Продолжить чтение</span>
                </span>
                <span className="flex items-center gap-1 text-xs font-normal text-teal-100 font-mono-num">
                  <span>стр. {lastPrintedPage}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('toc')}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100"
                >
                  <ListTree className="h-4 w-4 text-teal-800" aria-hidden="true" />
                  <span className="whitespace-nowrap">Оглавление</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('search')}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100"
                >
                  <Search className="h-4 w-4 text-teal-800" aria-hidden="true" />
                  <span className="whitespace-nowrap">Поиск по книге</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Material Completeness & G0-03 Disclosure (Auto-expanded opens 1..3 -> Compact Bar from open 4+) */}
      <CompletenessNoticeBanner
        quality={quality}
        bookOpenCount={bookOpenCount}
        isExpanded={isWarningExpanded}
        onToggleExpand={onToggleWarningExpanded}
        onOpenStatus={() => onNavigate('status')}
      />

      {/* Concise Bibliographic Passport */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Библиографический паспорт</h2>
        <dl
          className={
            isExpandedCard
              ? 'grid grid-cols-1 gap-x-6 text-xs sm:grid-cols-2'
              : 'text-xs'
          }
        >
          <div className="flex justify-between gap-4 border-b border-slate-100 py-2">
            <dt className="text-slate-500">Автор</dt>
            <dd className="text-right font-medium text-slate-900">{passport.authors}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-slate-100 py-2">
            <dt className="text-slate-500">Издание</dt>
            <dd className="text-right text-slate-800">{passport.edition}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-slate-100 py-2">
            <dt className="text-slate-500">Издательство и год</dt>
            <dd className="text-right text-slate-800">
              {passport.publisher}, {passport.city}, {passport.year}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-slate-100 py-2">
            <dt className="text-slate-500">Классификация (ББК / УДК)</dt>
            <dd className="text-right text-slate-800 font-mono-num">
              {passport.bbk} / {passport.udk}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-2 sm:col-span-2">
            <dt className="text-slate-500">Первоисточник</dt>
            <dd className="text-right text-slate-700 font-mono-num">{passport.sourcePdfName}</dd>
          </div>
        </dl>
        <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-500">
          {passport.demoDisclaimer}
        </p>
      </section>
    </div>
  );
};
