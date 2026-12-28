import React from 'react';
import { BookPassport } from '../prototype/types';

interface BookCoverArtworkProps {
  passport: BookPassport;
  size?: 'compact' | 'large';
  /** Allows reviewing the neutral fallback state when source.pdf has no cover */
  forceNeutralFallback?: boolean;
}

export const BookCoverArtwork: React.FC<BookCoverArtworkProps> = ({
  passport,
  size = 'compact',
  forceNeutralFallback = false,
}) => {
  const showOriginal = passport.cover.hasOriginalPdfCover && !forceNeutralFallback;
  const sizeClasses =
    size === 'large'
      ? 'w-44 sm:w-48 lg:w-52 aspect-[3/4]'
      : 'w-28 sm:w-32 aspect-[3/4]';

  return (
    <div className={`relative shrink-0 ${sizeClasses}`}>
      {/* Subtle delicate warm-teal archival ambient glow behind book cover */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-2 rounded-2xl blur-lg transition-opacity ${
          showOriginal
            ? 'bg-[radial-gradient(circle_at_45%_35%,rgba(245,158,11,0.20),rgba(17,94,89,0.16)_55%,transparent_80%)] opacity-90'
            : 'bg-[radial-gradient(circle_at_50%_40%,rgba(100,116,139,0.14),transparent_75%)] opacity-75'
        }`}
      />

      {showOriginal ? (
        /* Original PDF Cover Artwork Preserved at Authentic 3:4 Proportions */
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-emerald-950/30 bg-[#1B3130] p-3 text-stone-100 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.45),0_0_0_1px_rgba(255,255,255,0.08)_inset]"
          aria-label={`Оригинальная обложка из source.pdf: ${passport.title}`}
        >
          {/* Spine & top paper specular edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/35 via-white/10 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/25"
          />

          {/* Original 1962 Technical Illustration Engraving preserved from scan */}
          <svg
            viewBox="0 0 120 160"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
            aria-hidden="true"
          >
            <rect
              x="12"
              y="10"
              width="98"
              height="140"
              rx="3"
              fill="none"
              stroke="#D1FAE5"
              strokeWidth="0.8"
              strokeOpacity="0.45"
            />
            <circle cx="62" cy="84" r="30" fill="none" stroke="#A7F3D0" strokeWidth="1.4" />
            <circle cx="62" cy="84" r="22" fill="none" stroke="#A7F3D0" strokeWidth="0.7" strokeDasharray="3 2" />
            <path d="M22 84 H40 M84 84 H102 M62 42 V54 M62 114 V128" stroke="#A7F3D0" strokeWidth="1.4" />
            <path d="M44 84 L55 69 L66 96 L79 84" fill="none" stroke="#FDE68A" strokeWidth="1.6" />
          </svg>

          <div className="relative pl-1">
            <div className="truncate text-[9px] font-medium tracking-wider text-emerald-200/90 uppercase">
              {passport.publisher}
            </div>
            <div className="mt-0.5 truncate text-[8.5px] text-emerald-100/75">
              {passport.authors}
            </div>
          </div>

          <div className="relative space-y-1 pl-1 pr-0.5">
            <div
              className={`font-book font-semibold tracking-tight text-white ${
                size === 'large'
                  ? 'text-[15px] leading-[1.22]'
                  : 'text-[9.5px] leading-[1.25] sm:text-[10.5px]'
              }`}
            >
              {passport.title}
            </div>
            <div className="text-[9.5px] leading-snug text-amber-100/90">Том I</div>
          </div>

          <div className="relative flex items-center justify-between border-t border-white/15 pt-1.5 pl-1 text-[9px] text-stone-300 font-mono-num">
            <span>{passport.year}</span>
            <span>{passport.pagesTotal} с.</span>
          </div>
        </div>
      ) : (
        /* Clean Neutral Fallback Cover when source.pdf contains no cover sheet */
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-slate-300 bg-[#ECEEEB] p-3 text-slate-900 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.3)]"
          aria-label={`Нейтральная обложка книги без оригинальной обложки в PDF: ${passport.title}`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-slate-400/35 to-transparent"
          />
          <div className="relative pl-1 text-[8.5px] font-semibold tracking-wider text-slate-500 uppercase">
            Архивный переплёт
          </div>

          <div className="relative space-y-1.5 pl-1">
            <div
              className={`font-book font-semibold text-slate-900 ${
                size === 'large' ? 'text-sm leading-snug' : 'text-[11px] leading-tight'
              }`}
            >
              {passport.title}
            </div>
            <div className="text-[9.5px] text-slate-600">{passport.authors}</div>
          </div>

          <div className="relative flex items-center justify-between border-t border-slate-300/80 pt-1.5 pl-1 text-[9px] text-slate-600 font-mono-num">
            <span>{passport.year}</span>
            <span>без обложки</span>
          </div>
        </div>
      )}
    </div>
  );
};
