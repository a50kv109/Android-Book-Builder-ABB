import React, { useMemo } from 'react';
import { Search, FileText, BookOpen, RotateCcw, X } from 'lucide-react';
import { DemoBook, BboxRect, SearchHit, SearchMatchSource, ScreenId } from '../prototype/types';
import { SEARCH_SOURCE_LABELS, searchBookSources } from '../prototype/bookSearch';

interface Screen4SearchProps {
  book: DemoBook;
  query: string;
  sourceFilter: SearchMatchSource | 'all';
  onQueryChange: (q: string) => void;
  onFilterChange: (source: SearchMatchSource | 'all') => void;
  onOpenReaderPage: (printedPage: number, via: string) => void;
  onOpenPdfPage: (pdfPage: number, highlightBbox?: BboxRect) => void;
  onOpenCard: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const SUGGESTED_TOPICS = ['Кирхгоф', 'Закон Ома', 'Резонанс', 'Госэнергоиздат', 'Алгебраическая'];

export const Screen4Search: React.FC<Screen4SearchProps> = ({
  book,
  query,
  sourceFilter,
  onQueryChange,
  onFilterChange,
  onOpenReaderPage,
  onOpenPdfPage,
  onOpenCard,
}) => {
  const hits: SearchHit[] = useMemo(
    () => searchBookSources(book, query, sourceFilter),
    [book, query, sourceFilter]
  );

  const filterOptions: Array<{ id: SearchMatchSource | 'all'; label: string }> = [
    { id: 'all', label: 'Все' },
    { id: 'card', label: 'Карточка' },
    { id: 'chapter', label: 'Главы' },
    { id: 'toc', label: 'Оглавление' },
    { id: 'heading', label: 'Заголовки' },
    { id: 'body', label: 'Текст' },
  ];

  const renderHighlightedSnippet = (hit: SearchHit) => {
    const before = hit.snippet.slice(0, hit.matchStart);
    const matched = hit.snippet.slice(hit.matchStart, hit.matchEnd);
    const after = hit.snippet.slice(hit.matchEnd);
    return (
      <span>
        {before}
        <strong className="font-semibold text-teal-800">{matched}</strong>
        {after}
      </span>
    );
  };

  return (
    <div className="space-y-3 px-4 pb-6 pt-3">
      {/* Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <label htmlFor="book-search-input" className="sr-only">
          Поиск по книге
        </label>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-teal-700 focus-within:bg-white">
          <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <input
            id="book-search-input"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Введите тему, главу или термин…"
            className="min-h-[44px] w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Очистить поиск"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Quick Topics */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] text-slate-500">Темы:</span>
          {SUGGESTED_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => onQueryChange(topic)}
              className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                query.toLowerCase() === topic.toLowerCase()
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>

        {/* Filter Tabs (Interactive Filter Control) */}
        <div
          className="mt-2.5 flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1"
          role="group"
          aria-label="Фильтр источника поиска"
        >
          {filterOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onFilterChange(opt.id)}
              className={`min-h-[34px] flex-1 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
                sourceFilter === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Honest v1 Scope & Future Extensions Note */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">Поиск v1:</strong> ищет по карточке
        книги, оглавлению, названиям глав/подразделов, заголовкам тем и основному тексту.{' '}
        <span className="text-slate-500">
          Формулы, таблицы, рисунки и семантический поиск — запланированные будущие расширения.
        </span>
      </div>

      {/* Results Header */}
      {query.trim() && (
        <div className="flex items-center justify-between px-1 text-xs text-slate-600">
          <span>
            Найдено совпадений: <strong className="font-mono-num text-slate-900">{hits.length}</strong>
          </span>
          {sourceFilter !== 'all' && (
            <span className="text-slate-500">Фильтр: {SEARCH_SOURCE_LABELS[sourceFilter]}</span>
          )}
        </div>
      )}

      {/* Empty Query or No Matches */}
      {!query.trim() ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-600">
          Выберите одну из предложенных тем выше или введите запрос (например,{' '}
          <button
            type="button"
            onClick={() => onQueryChange('Кирхгоф')}
            className="font-semibold text-teal-800 underline underline-offset-2"
          >
            Кирхгоф
          </button>
          ), чтобы увидеть совпадения в оглавлении, заголовках и тексте.
        </div>
      ) : hits.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-600">
          По запросу «{query}» совпадений в источниках v1 не найдено. Проверьте написание или
          сбросьте фильтр источника.
        </div>
      ) : (
        /* Results List styled cleanly like Reference 2 (left PAGE column + snippet + actions) */
        <ul className="space-y-2.5">
          {hits.map((hit) => (
            <li
              key={hit.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
            >
              <div className="flex items-stretch">
                {/* Left PAGE column inspired by Reference 2 */}
                <div className="flex w-16 shrink-0 flex-col items-center justify-center border-r border-slate-100 bg-slate-50/80 px-1.5 py-3 text-center">
                  <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                    {hit.printedPage !== null ? 'Стр.' : 'Паспорт'}
                  </span>
                  <span className="mt-0.5 text-sm font-semibold text-teal-900 font-mono-num">
                    {hit.printedPage !== null ? hit.printedPage : '—'}
                  </span>
                </div>

                {/* Result Content */}
                <div className="min-w-0 flex-1 space-y-1.5 p-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">{hit.sourceLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{hit.chapterTitle}</span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-900">
                    {renderHighlightedSnippet(hit)}
                  </p>

                  {hit.hasReconstruction && (
                    <div className="flex items-center gap-1.5 text-[11px] text-lime-900">
                      <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>
                        Совпадение затрагивает восстановленный фрагмент ({hit.reconstructionStatus})
                      </span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {hit.printedPage !== null ? (
                      <button
                        type="button"
                        onClick={() => onOpenReaderPage(hit.printedPage!, `Поиск: «${query}»`)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-800 px-3 text-xs font-medium text-white hover:bg-teal-900"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Открыть в тексте</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenCard}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-800 px-3 text-xs font-medium text-white hover:bg-teal-900"
                      >
                        <span>Открыть карточку</span>
                      </button>
                    )}

                    {hit.pdfPage !== null && (
                      <button
                        type="button"
                        onClick={() => onOpenPdfPage(hit.pdfPage!, hit.bbox)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50"
                      >
                        <FileText className="h-3.5 w-3.5 text-teal-800" aria-hidden="true" />
                        <span>В PDF (с. {hit.pdfPage})</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
