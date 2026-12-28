import React from 'react';
import { ArrowRight, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { BookQualitySummary } from '../prototype/types';

interface CompletenessNoticeBannerProps {
  quality: BookQualitySummary;
  bookOpenCount: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onOpenStatus: () => void;
}

export const CompletenessNoticeBanner: React.FC<CompletenessNoticeBannerProps> = ({
  quality,
  bookOpenCount,
  isExpanded,
  onToggleExpand,
  onOpenStatus,
}) => {
  if (!isExpanded) {
    /* Collapsed Compact Colored Horizontal Bar (4th+ opening or manually collapsed) */
    return (
      <section
        aria-label="Свёрнутое предупреждение о полноте книги"
        data-warning-mode="collapsed"
        className="flex min-h-[46px] items-center justify-between gap-2 rounded-2xl border border-amber-300/90 bg-amber-50/90 px-3.5 py-2 shadow-xs"
      >
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={false}
          className="flex min-h-[36px] min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
          <span className="truncate text-xs font-semibold text-amber-950">
            Книга неполная ·{' '}
            <span className="font-mono-num">{quality.assessedCompletenessPct}%</span>
          </span>
          <span className="hidden truncate text-[11px] text-amber-900/80 sm:inline font-mono-num">
            ({quality.processedPages} / {quality.totalExpectedPages} стр.)
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onOpenStatus}
            className="min-h-[36px] rounded-lg px-2 text-[11px] font-semibold text-teal-900 underline decoration-teal-700/40 underline-offset-2 hover:bg-amber-100/70"
          >
            Отчёт
          </button>
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={false}
            aria-label="Раскрыть предупреждение о полноте книги"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-amber-900 hover:bg-amber-100"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  /* Auto-Expanded Completeness Notice (Openings 1..3 or manually expanded / material changed) */
  return (
    <section
      aria-label="Предупреждение о состоянии и полноте книги"
      data-warning-mode="expanded"
      className="rounded-2xl border border-amber-300/80 bg-amber-50/75 p-4"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Состояние материала
              </h2>
              <span className="text-sm font-semibold text-amber-900 font-mono-num">
                {quality.assessedCompletenessPct}%
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleExpand}
              aria-expanded={true}
              aria-label="Свернуть предупреждение о полноте"
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-amber-300/80 bg-white/75 px-2.5 text-[11px] font-medium text-amber-950 transition-colors hover:bg-white"
            >
              <span>Свернуть</span>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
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

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={onOpenStatus}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-teal-900 underline decoration-teal-700/40 underline-offset-4 hover:text-teal-700"
            >
              <span>Подробный отчёт о полноте и согласии</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <span className="text-[11px] text-amber-900/80 font-mono-num">
              {bookOpenCount <= 3
                ? `Открытие № ${bookOpenCount} из 3 (далее сворачивается)`
                : `Открытие № ${bookOpenCount} (раскрыто вручную)`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
