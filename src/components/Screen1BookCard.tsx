import React from 'react';
import { BookOpen, Search, ListTree, ArrowRight } from 'lucide-react';
import { CoverOrigin, DemoBook, LayoutMode, ScreenId } from '../prototype/types';
import { resolveCoverPresentation } from '../prototype/coverProvenance';
import { BookCoverArtwork } from './BookCoverArtwork';
import { CompletenessNoticeBanner } from './CompletenessNoticeBanner';

interface Screen1BookCardProps {
  book: DemoBook;
  lastPrintedPage: number;
  layoutMode: LayoutMode;
  bookOpenCount: number;
  isWarningExpanded: boolean;
  coverOrigin: CoverOrigin;
  onChangeCoverOrigin: (next: CoverOrigin) => void;
  onToggleWarningExpanded: () => void;
  onContinueReading: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const COVER_MODES: Array<{ id: CoverOrigin; label: string }> = [
  { id: 'ORIGINAL_COVER', label: 'Оригинал' },
  { id: 'GENERATED_COVER', label: 'Созданная' },
  { id: 'NO_COVER', label: 'Без обложки' },
];

export const Screen1BookCard: React.FC<Screen1BookCardProps> = ({
  book,
  lastPrintedPage,
  layoutMode,
  bookOpenCount,
  isWarningExpanded,
  coverOrigin,
  onChangeCoverOrigin,
  onToggleWarningExpanded,
  onContinueReading,
  onNavigate,
}) => {
  const { passport, quality } = book;
  const isExpandedCard = layoutMode !== 'smartphone';
  const coverPresentation = resolveCoverPresentation(passport, coverOrigin);

  return (
    <div className={isExpandedCard ? 'mx-auto max-w-4xl space-y-5 px-5 pb-8 pt-5' : 'space-y-4 px-4 pb-6 pt-3'}>
      {/* Book Cover + Identity Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div
          className={
            isExpandedCard
              ? 'flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:gap-6 lg:gap-8'
              : 'space-y-4'
          }
        >
          <div className={isExpandedCard ? 'flex flex-col items-center gap-2.5' : 'flex items-start gap-4'}>
            <BookCoverArtwork
              passport={passport}
              size={isExpandedCard ? 'large' : 'compact'}
              coverOriginOverride={coverOrigin}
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

            {/* 3-State Cover Provenance Demo Selector on Expanded Layouts */}
            {isExpandedCard && (
              <div
                role="group"
                aria-label="Демонстрация типа обложки"
                className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
              >
                {COVER_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeCoverOrigin(mode.id)}
                    aria-pressed={coverOrigin === mode.id}
                    className={`min-h-[30px] whitespace-nowrap rounded-md px-2 text-[11px] font-medium transition-colors ${
                      coverOrigin === mode.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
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
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                <span className="text-slate-500">Вид обложки:</span>
                <div
                  role="group"
                  aria-label="Демонстрация типа обложки"
                  className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
                >
                  {COVER_MODES.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onChangeCoverOrigin(mode.id)}
                      aria-pressed={coverOrigin === mode.id}
                      className={`min-h-[30px] whitespace-nowrap rounded-md px-2 text-[11px] font-medium transition-colors ${
                        coverOrigin === mode.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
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

      {/* Material Completeness & G0-03 Disclosure (Invariant to Cover Origin!) */}
      <CompletenessNoticeBanner
        quality={quality}
        bookOpenCount={bookOpenCount}
        isExpanded={isWarningExpanded}
        onToggleExpand={onToggleWarningExpanded}
        onOpenStatus={() => onNavigate('status')}
      />

      {/* Concise Bibliographic Passport (including Cover Provenance row) */}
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
          <div className="flex justify-between gap-4 border-b border-slate-100 py-2 sm:col-span-2">
            <dt className="text-slate-500">Происхождение обложки</dt>
            <dd className="text-right font-medium text-slate-800">
              {coverPresentation.passportOriginLabel}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-2 sm:col-span-2">
            <dt className="text-slate-500">Первоисточник</dt>
            <dd className="text-right text-slate-700 font-mono-num">{passport.sourcePdfName}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          {coverPresentation.provenanceNote.replace(/\.$/, '')}. Отсутствие оригинальной обложки не считается дефектом содержания и не снижает полноту книги ({quality.assessedCompletenessPct}%).
        </p>
        <p className="mt-2 border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-500">
          {passport.demoDisclaimer}
        </p>
      </section>
    </div>
  );
};
