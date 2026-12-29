import { DemoBook, SearchHit, SearchMatchSource, TocEntry } from './types';

export function normalizeCyrillic(input: string): string {
  return input
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
    .trim();
}

function findMatchRange(haystack: string, normalizedQuery: string): { start: number; end: number } | null {
  if (!normalizedQuery) return null;
  const normalizedHaystack = haystack.toLowerCase().replace(/ё/g, 'е');
  const idx = normalizedHaystack.indexOf(normalizedQuery);
  if (idx === -1) return null;
  return { start: idx, end: idx + normalizedQuery.length };
}

function makeSnippet(text: string, matchStart: number, matchEnd: number, radius = 48): {
  snippet: string;
  start: number;
  end: number;
} {
  if (text.length <= 145) {
    return { snippet: text, start: matchStart, end: matchEnd };
  }
  const sliceStart = Math.max(0, matchStart - radius);
  const sliceEnd = Math.min(text.length, matchEnd + radius + 24);
  const prefix = sliceStart > 0 ? '…' : '';
  const suffix = sliceEnd < text.length ? '…' : '';
  const raw = text.slice(sliceStart, sliceEnd);
  return {
    snippet: `${prefix}${raw}${suffix}`,
    start: prefix.length + (matchStart - sliceStart),
    end: prefix.length + (matchEnd - sliceStart),
  };
}

function flattenToc(entries: TocEntry[], parentTitle?: string): Array<{ entry: TocEntry; chapterTitle: string }> {
  const out: Array<{ entry: TocEntry; chapterTitle: string }> = [];
  for (const item of entries) {
    const chTitle = item.level === 1 ? item.title : parentTitle ?? item.title;
    out.push({ entry: item, chapterTitle: chTitle });
    if (item.children) {
      out.push(...flattenToc(item.children, chTitle));
    }
  }
  return out;
}

export const SEARCH_SOURCE_LABELS: Record<SearchMatchSource, string> = {
  card: 'Карточка книги',
  toc: 'Оглавление',
  chapter: 'Название главы / раздела',
  heading: 'Заголовок темы',
  body: 'Основной текст',
};

const SOURCE_WEIGHT: Record<SearchMatchSource, number> = {
  card: 1,
  chapter: 2,
  toc: 3,
  heading: 4,
  body: 5,
};

/**
 * Поиск v1 strictly across fundamental book sources:
 * 1) Карточка книги (библиография)
 * 2) Оглавление и названия глав/подразделов
 * 3) Заголовки тем
 * 4) Основной текст (с сохранением статуса RECONSTRUCTED / UNCERTAIN)
 */
export function searchBookSources(
  book: DemoBook,
  rawQuery: string,
  filterSource: SearchMatchSource | 'all' = 'all'
): SearchHit[] {
  const query = normalizeCyrillic(rawQuery);
  if (!query) return [];

  const hits: SearchHit[] = [];

  // 1. Карточка книги и библиографические сведения
  const cardFields = [
    { label: 'Название', text: `${book.passport.title}. ${book.passport.subtitle}` },
    { label: 'Автор', text: book.passport.authors },
    { label: 'Издательство и год', text: `${book.passport.publisher}, ${book.passport.year} г. (${book.passport.city})` },
    { label: 'Классификация', text: `ББК ${book.passport.bbk} · УДК ${book.passport.udk}` },
  ];

  for (let i = 0; i < cardFields.length; i++) {
    const field = cardFields[i];
    const range = findMatchRange(field.text, query);
    if (range) {
      hits.push({
        id: `card-${i}`,
        source: 'card',
        sourceLabel: SEARCH_SOURCE_LABELS.card,
        chapterTitle: `Библиографический паспорт · ${field.label}`,
        printedPage: null,
        pdfPage: null,
        snippet: field.text,
        matchStart: range.start,
        matchEnd: range.end,
        hasReconstruction: false,
      });
    }
  }

  // 2. Оглавление (главы, разделы, подразделы)
  const flatToc = flattenToc(book.toc);
  for (const { entry, chapterTitle } of flatToc) {
    const range = findMatchRange(entry.title, query);
    if (range) {
      const source: SearchMatchSource = entry.level === 1 ? 'chapter' : 'toc';
      hits.push({
        id: `toc-${entry.id}`,
        source,
        sourceLabel: SEARCH_SOURCE_LABELS[source],
        chapterTitle,
        printedPage: entry.printedPage,
        pdfPage: entry.pdfPage,
        snippet: entry.title,
        matchStart: range.start,
        matchEnd: range.end,
        hasReconstruction: false,
      });
    }
  }

  // 3. Заголовки тем и основной текст страниц (исключая future_extension_notice формул/таблиц в v1!)
  for (const page of book.pages) {
    for (const block of page.blocks) {
      if (block.kind === 'future_extension_notice' || block.kind === 'gap_notice') {
        continue;
      }

      const combinedText = block.spans.map((s) => s.text).join('');
      const range = findMatchRange(combinedText, query);
      if (!range) continue;

      const source: SearchMatchSource =
        block.kind === 'heading' || block.kind === 'subheading' ? 'heading' : 'body';

      // Check whether the matched span overlaps with any RECONSTRUCTED / UNCERTAIN fragment
      let cursor = 0;
      let matchedReconstruction: 'RECONSTRUCTED' | 'UNCERTAIN' | undefined;
      for (const span of block.spans) {
        const spanEnd = cursor + span.text.length;
        const overlaps = range.start < spanEnd && range.end > cursor;
        if (overlaps && span.reconstruction) {
          matchedReconstruction = span.reconstruction.status;
          break;
        }
        cursor = spanEnd;
      }

      const { snippet, start, end } = makeSnippet(combinedText, range.start, range.end);
      hits.push({
        id: `block-${block.id}`,
        source,
        sourceLabel: SEARCH_SOURCE_LABELS[source],
        chapterTitle: `${page.chapterTitle} — ${page.sectionTitle}`,
        printedPage: page.printedPage,
        pdfPage: page.pdfPage,
        snippet,
        matchStart: start,
        matchEnd: end,
        hasReconstruction: Boolean(matchedReconstruction),
        reconstructionStatus: matchedReconstruction,
        bbox: block.bbox,
        blockId: block.id,
      });
    }
  }

  const filtered = filterSource === 'all' ? hits : hits.filter((h) => h.source === filterSource);

  return filtered.sort((a, b) => {
    const wa = SOURCE_WEIGHT[a.source];
    const wb = SOURCE_WEIGHT[b.source];
    if (wa !== wb) return wa - wb;
    return (a.printedPage ?? 0) - (b.printedPage ?? 0);
  });
}
