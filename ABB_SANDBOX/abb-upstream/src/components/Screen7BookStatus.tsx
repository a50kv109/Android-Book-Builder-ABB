import React from 'react';
import { ShieldAlert, CheckCircle2, FileWarning, RotateCcw, ArrowRight } from 'lucide-react';
import { BookQualitySummary } from '../prototype/types';

interface Screen7BookStatusProps {
  quality: BookQualitySummary;
  onOpenReaderPage: (printedPage: number, via: string) => void;
  onOpenPdfPage: (pdfPage: number) => void;
}

export const Screen7BookStatus: React.FC<Screen7BookStatusProps> = ({
  quality,
  onOpenReaderPage,
  onOpenPdfPage,
}) => {
  return (
    <div className="space-y-4 px-4 pb-6 pt-3">
      {/* Completeness Overview & G0-03 Non-Calibrated Disclosure */}
      <section className="rounded-2xl border border-amber-300 bg-amber-50/75 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-amber-900">
              Доступная полнота материала (решение G0-03)
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 font-mono-num">
                {quality.assessedCompletenessPct}%
              </span>
              <span className="text-xs text-slate-600 font-mono-num">
                (ориентир {quality.thresholdPct}%)
              </span>
            </div>
          </div>
          <ShieldAlert className="h-6 w-6 shrink-0 text-amber-800" aria-hidden="true" />
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-800">
          {quality.methodCalibrationNote}
        </p>

        {/* Semantic Continuity Warning */}
        <div className="mt-3 rounded-xl border border-rose-300/80 bg-white/90 p-3 text-xs leading-relaxed text-rose-950">
          <strong>Предупреждение о связности:</strong> {quality.semanticWarning}
        </div>
      </section>

      {/* Informed Consent Record (G0-02 / G0-03) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-800" aria-hidden="true" />
          <h2>Зафиксированное согласие заказчика</h2>
        </div>
        <dl className="mt-2.5 space-y-1.5 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Заказчик</dt>
            <dd className="text-right font-medium text-slate-900">
              {quality.customerConsent.approvedBy} ({quality.customerConsent.actorType})
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Дата фиксации</dt>
            <dd className="text-right text-slate-700 font-mono-num">
              {quality.customerConsent.confirmedAt}
            </dd>
          </div>
          {quality.customerConsent.boundPackageVersion && (
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Версия BPKG</dt>
              <dd className="text-right text-slate-700 font-mono-num">
                {quality.customerConsent.boundPackageVersion}
              </dd>
            </div>
          )}
          {quality.customerConsent.diagnosticReportId && (
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Диагностический отчёт</dt>
              <dd className="text-right text-slate-700 font-mono-num">
                {quality.customerConsent.diagnosticReportId}
              </dd>
            </div>
          )}
        </dl>
        <p className="mt-2.5 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600">
          {quality.customerConsent.explicitConsentStatement}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          Допуск к выпуску (уровень 2 — ADMIT_WITH_WARNINGS по ABB-D09 / Input-Std-01b) зафиксирован после явного согласия по результатам проверки категорий A–D (уровень 1).
        </p>
      </section>

      {/* Quantitative Breakdown (Tabular Numerals) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Сводка по страницам и фрагментам</h2>
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-slate-500">Обработано страниц</div>
            <div className="mt-1 text-base font-semibold text-slate-900 font-mono-num">
              {quality.processedPages} / {quality.totalExpectedPages}
            </div>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
            <div className="text-rose-900">Отсутствует в оригинале</div>
            <div className="mt-1 text-base font-semibold text-rose-950 font-mono-num">
              {quality.physicallyMissingPages} стр.
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
            <div className="text-amber-900">Повреждено / не распознано</div>
            <div className="mt-1 text-base font-semibold text-amber-950 font-mono-num">
              {quality.damagedOrUnrecognizedPages} стр.
            </div>
          </div>
          <div className="rounded-xl border border-lime-300 bg-[#F4FCE8] p-3">
            <div className="text-lime-950">Восстановлено / под вопросом</div>
            <div className="mt-1 text-base font-semibold text-lime-950 font-mono-num">
              {quality.reconstructedFragmentsCount} / {quality.uncertainFragmentsCount}
            </div>
          </div>
        </div>
      </section>

      {/* Physically Missing Pages (Strictly separated from OCR errors!) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2.5 text-sm font-semibold text-slate-900">
          Утраченные страницы оригинала
        </h2>
        <ul className="divide-y divide-slate-100 text-xs">
          {quality.missingRanges.map((item) => (
            <li key={item.range} className="space-y-1 py-2.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-rose-900 font-mono-num">{item.range}</span>
                <span className="text-[11px] text-slate-500">{item.classification}</span>
              </div>
              <p className="font-medium text-slate-800">{item.chapter}</p>
              <p className="leading-relaxed text-slate-600">{item.impact}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Damaged / OCR Required Pages */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <FileWarning className="h-4 w-4 text-amber-700" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Повреждённые / нераспознанные страницы
          </h2>
        </div>
        <ul className="divide-y divide-slate-100 text-xs">
          {quality.damagedPages.map((dmg) => (
            <li key={dmg.page} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-amber-900 font-mono-num">стр. {dmg.page}</span>
                <span className="text-[11px] text-slate-500">{dmg.classification}</span>
              </div>
              <p className="text-slate-600">{dmg.note}</p>
              {dmg.page === 68 && (
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenReaderPage(68, 'Проверка проблемной страницы')}
                    className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-teal-800 underline underline-offset-2"
                  >
                    <span>Открыть стр. 68</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPdfPage(66)}
                    className="inline-flex min-h-[36px] items-center gap-1 font-medium text-slate-700 underline underline-offset-2"
                  >
                    <span>Скан PDF с. 66</span>
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Reconstructed Fragments Audit Preview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <RotateCcw className="h-4 w-4 text-lime-700" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Примеры локально восстановленных мест
          </h2>
        </div>
        <ul className="divide-y divide-slate-100 text-xs">
          {quality.reconstructedList.map((rec) => (
            <li key={rec.id} className="space-y-1 py-2.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-slate-500">стр. {rec.page}</span>
                <button
                  type="button"
                  onClick={() => onOpenReaderPage(rec.page, 'Проверка восстановления')}
                  className="font-semibold text-teal-800 underline underline-offset-2"
                >
                  Перейти к месту
                </button>
              </div>
              <p>
                <span className="text-slate-500 font-mono-num">{rec.rawText}</span>
                <span className="mx-1.5 text-slate-400">→</span>
                <span className="rounded bg-[#DDF5BE] px-1.5 py-0.5 font-medium text-[#1A2E05]">
                  {rec.effectiveText}
                </span>
              </p>
              <p className="text-slate-600">{rec.rationale}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
