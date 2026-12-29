import React from 'react';
import { Bookmark, Clock, Trash2, ArrowRight } from 'lucide-react';
import { BookmarkEntry, ReadingHistoryEntry } from '../prototype/types';

interface Screen6BookmarksProps {
  lastPosition: {
    printedPage: number;
    chapterTitle: string;
    sectionTitle: string;
    updatedAt: string;
  };
  bookmarks: BookmarkEntry[];
  history: ReadingHistoryEntry[];
  onOpenPage: (printedPage: number, via: string) => void;
  onRemoveBookmark: (id: string) => void;
}

export const Screen6Bookmarks: React.FC<Screen6BookmarksProps> = ({
  lastPosition,
  bookmarks,
  history,
  onOpenPage,
  onRemoveBookmark,
}) => {
  return (
    <div className="space-y-4 px-4 pb-6 pt-3">
      {/* Last Reading Position Card */}
      <section className="rounded-2xl border border-teal-700/30 bg-teal-50/60 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-semibold text-teal-900">Последняя позиция чтения</p>
            <h2 className="text-sm font-semibold text-slate-900">{lastPosition.chapterTitle}</h2>
            <p className="text-xs text-slate-600">{lastPosition.sectionTitle}</p>
            <p className="text-[11px] text-slate-500 font-mono-num">
              стр. {lastPosition.printedPage} · {lastPosition.updatedAt}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenPage(lastPosition.printedPage, 'Возврат к последней позиции')}
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-800 px-3.5 text-xs font-semibold text-white hover:bg-teal-900"
          >
            <span>Открыть</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Saved Bookmarks */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-slate-900">
            Сохранённые закладки ({bookmarks.length})
          </h2>
        </div>

        {bookmarks.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-xs text-slate-600">
            Закладок пока нет. Нажмите «Закладка» на экране чтения, чтобы сохранить страницу.
          </div>
        ) : (
          <ul className="space-y-2">
            {bookmarks.map((bm) => (
              <li
                key={bm.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPage(bm.printedPage, 'Закладка')}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <Bookmark className="h-3.5 w-3.5 shrink-0 fill-teal-800 text-teal-800" aria-hidden="true" />
                      <span className="truncate">{bm.sectionTitle}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{bm.chapterTitle}</p>
                    <p className="mt-1.5 line-clamp-2 font-book text-xs text-slate-700">
                      «{bm.excerpt}»
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-500 font-mono-num">
                      стр. {bm.printedPage} (PDF с. {bm.pdfPage}) · {bm.savedAt}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.id)}
                    aria-label={`Удалить закладку со страницы ${bm.printedPage}`}
                    className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Reading History */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-sm font-semibold text-slate-900">История чтения</h2>
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {history.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onOpenPage(item.printedPage, 'История чтения')}
                className="flex min-h-[52px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-slate-800">
                      {item.chapterTitle}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {item.via} · {item.visitedAt}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-medium text-teal-800 font-mono-num">
                  стр. {item.printedPage}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
