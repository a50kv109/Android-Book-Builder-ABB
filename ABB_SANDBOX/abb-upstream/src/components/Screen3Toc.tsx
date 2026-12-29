import React, { useState } from 'react';
import { ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react';
import { ScreenId, TocEntry } from '../prototype/types';

interface Screen3TocProps {
  toc: TocEntry[];
  currentPrintedPage: number;
  onOpenPage: (printedPage: number, via: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const Screen3Toc: React.FC<Screen3TocProps> = ({
  toc,
  currentPrintedPage,
  onOpenPage,
  onNavigate,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'toc-ch1': true,
    'toc-ch2': true,
    'toc-ch3': true,
  });

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-2.5 px-4 pb-6 pt-3">
      <div className="flex items-center justify-between px-1 pb-1">
        <p className="text-xs text-slate-600">
          Структура издания (выберите главу или подраздел для перехода)
        </p>
      </div>

      <ul className="space-y-2">
        {toc.map((chapter) => {
          const hasChildren = Boolean(chapter.children && chapter.children.length > 0);
          const isExpanded = Boolean(expandedIds[chapter.id]);
          const isActive = currentPrintedPage === chapter.printedPage;

          return (
            <li key={chapter.id} className="space-y-1.5">
              {/* Chapter Row styled cleanly like Reference 1 */}
              <div
                className={`flex min-h-[52px] items-stretch overflow-hidden rounded-xl border bg-white transition-colors ${
                  isActive ? 'border-teal-700 bg-teal-50/40' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={() => toggleExpand(chapter.id)}
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? `Свернуть ${chapter.title}` : `Раскрыть ${chapter.title}`}
                    className="flex w-11 shrink-0 items-center justify-center border-r border-slate-100 text-teal-800 hover:bg-slate-50"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  <div className="flex w-11 shrink-0 items-center justify-center border-r border-slate-100" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-teal-800" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onOpenPage(chapter.printedPage, 'Оглавление')}
                  className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="text-sm leading-snug font-medium text-slate-900">
                      {chapter.title}
                    </div>
                    {chapter.hasMissingGapAfter && chapter.gapNote && (
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-amber-800">
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{chapter.gapNote}</span>
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 text-sm font-medium text-slate-600 font-mono-num">
                    {chapter.printedPage}
                  </span>
                </button>
              </div>

              {/* Subsections */}
              {hasChildren && isExpanded && chapter.children && (
                <ul className="space-y-1.5 pl-5">
                  {chapter.children.map((sub) => {
                    const isSubActive = currentPrintedPage === sub.printedPage;
                    return (
                      <li key={sub.id}>
                        <button
                          type="button"
                          onClick={() => onOpenPage(sub.printedPage, 'Оглавление')}
                          className={`flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                            isSubActive
                              ? 'border-teal-700 bg-teal-50/60'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs leading-snug font-medium text-slate-800">
                              {sub.title}
                            </div>
                            {sub.hasMissingGapAfter && sub.gapNote && (
                              <div className="mt-0.5 text-[11px] text-rose-700">{sub.gapNote}</div>
                            )}
                          </div>
                          <span className="shrink-0 text-xs font-medium text-slate-500 font-mono-num">
                            {sub.printedPage}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => onNavigate('status')}
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Проверить отсутствующие главы и страницы в разделе «Состояние книги»
        </button>
      </div>
    </div>
  );
};
