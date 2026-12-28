import React from 'react';
import { BookOpen, Search, ListTree, ShieldAlert, ArrowRight } from 'lucide-react';
import { DemoBook, ScreenId } from '../prototype/types';

interface Screen1BookCardProps {
  book: DemoBook;
  lastPrintedPage: number;
  onContinueReading: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const Screen1BookCard: React.FC<Screen1BookCardProps> = ({
  book,
  lastPrintedPage,
  onContinueReading,
  onNavigate,
}) => {
  const { passport, quality } = book;

  return (
    <div className="space-y-4 px-4 pb-6 pt-3">
      {/* Book Cover + Identity Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-start gap-4">
          {/* Custom Technical Book Cover SVG */}
          <div
            className="relative flex h-36 w-28 shrink-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-300 bg-[#1B3130] p-2.5 text-stone-100 shadow-xs"
            aria-label={`Обложка книги ${passport.title}`}
          >
            <svg
              viewBox="0 0 100 130"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
              aria-hidden="true"
            >
              <circle cx="50" cy="64" r="26" fill="none" stroke="#A7F3D0" strokeWidth="1.5" />
              <path d="M14 64 H32 M68 64 H86 M50 26 V38 M50 90 V106" stroke="#A7F3D0" strokeWidth="1.5" />
              <path d="M36 64 L48 52 L56 74 L66 64" fill="none" stroke="#FDE68A" strokeWidth="1.5" />
            </svg>
            <div className="relative truncate text-[8.5px] font-medium tracking-wider text-emerald-200/90 uppercase">
              {passport.publisher}
            </div>
            <div className="relative space-y-1">
              <div className="font-book text-[10px] leading-[1.25] font-semibold tracking-tight text-white">
                {passport.title}
              </div>
              <div className="text-[9px] leading-snug text-stone-300">Том I</div>
            </div>
            <div className="relative flex items-center justify-between border-t border-white/15 pt-1 text-[9px] text-stone-300 font-mono-num">
              <span>{passport.year}</span>
              <span>{passport.pagesTotal} с.</span>
            </div>
          </div>

          {/* Primary Title & Metadata */}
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
        </div>

        {/* Primary CTA */}
        <div className="mt-4 flex flex-col gap-2">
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
      </section>

      {/* Material Completeness & G0-03 Disclosure Card */}
      <section className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Состояние исходного материала
              </h2>
              <span className="text-sm font-semibold text-amber-900 font-mono-num">
                {quality.assessedCompletenessPct}%
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-700">
              Доступная полнота оценивается в{' '}
              <strong className="font-mono-num">{quality.assessedCompletenessPct}%</strong> (≤ 80% по
              решению G0-03). Обработано {quality.processedPages} из {quality.totalExpectedPages}{' '}
              страниц; {quality.physicallyMissingPages} стр. отсутствуют в оригинале,{' '}
              {quality.damagedOrUnrecognizedPages} стр. повреждены,{' '}
              {quality.reconstructedFragmentsCount} фрагментов восстановлены локально.
            </p>
            <p className="text-xs leading-relaxed text-slate-600">
              Приложение выпущено по явному информированному согласию заказчика. Метод оценки не
              откалиброван и не гарантирует непрерывную семантическую связность.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('status')}
              className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-teal-900 underline decoration-teal-700/40 underline-offset-4 hover:text-teal-700"
            >
              <span>Подробный отчёт о полноте и согласии</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Concise Bibliographic Passport */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Библиографический паспорт</h2>
        <dl className="divide-y divide-slate-100 text-xs">
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-slate-500">Автор</dt>
            <dd className="text-right font-medium text-slate-900">{passport.authors}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-slate-500">Издание</dt>
            <dd className="text-right text-slate-800">{passport.edition}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-slate-500">Издательство и год</dt>
            <dd className="text-right text-slate-800">
              {passport.publisher}, {passport.city}, {passport.year}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-slate-500">Классификация (ББК / УДК)</dt>
            <dd className="text-right text-slate-800 font-mono-num">
              {passport.bbk} / {passport.udk}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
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
