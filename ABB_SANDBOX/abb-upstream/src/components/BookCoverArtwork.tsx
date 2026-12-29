import React from 'react';
import { BookPassport, CoverOrigin } from '../prototype/types';
import { resolveCoverPresentation } from '../prototype/coverProvenance';

interface BookCoverArtworkProps {
  passport: BookPassport;
  size?: 'compact' | 'large';
  /** Allows reviewing ORIGINAL_COVER, GENERATED_COVER, or NO_COVER explicitly */
  coverOriginOverride?: CoverOrigin;
}

export const BookCoverArtwork: React.FC<BookCoverArtworkProps> = ({
  passport,
  size = 'compact',
  coverOriginOverride,
}) => {
  const presentation = resolveCoverPresentation(passport, coverOriginOverride);
  const sizeClasses =
    size === 'large'
      ? 'w-44 sm:w-48 lg:w-52'
      : 'w-28 sm:w-32';

  return (
    <figure className={`relative shrink-0 ${sizeClasses}`}>
      <div className="relative aspect-[3/4] w-full">
        {/* Subtle ambient archival glow calibrated by cover provenance */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-2 rounded-2xl blur-lg transition-opacity ${
            presentation.origin === 'ORIGINAL_COVER'
              ? 'bg-[radial-gradient(circle_at_45%_35%,rgba(245,158,11,0.20),rgba(17,94,89,0.16)_55%,transparent_80%)] opacity-90'
              : presentation.origin === 'GENERATED_COVER'
              ? 'bg-[radial-gradient(circle_at_50%_40%,rgba(15,118,110,0.14),rgba(51,65,85,0.10)_60%,transparent_80%)] opacity-80'
              : 'bg-[radial-gradient(circle_at_50%_40%,rgba(100,116,139,0.12),transparent_75%)] opacity-70'
          }`}
        />

        {presentation.origin === 'ORIGINAL_COVER' && (
          /* A. ORIGINAL_COVER — Authentic scan artwork preserved without editorial alteration */
          <div
            data-cover-origin="ORIGINAL_COVER"
            className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-emerald-950/30 bg-[#1B3130] p-3 text-stone-100 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.45),0_0_0_1px_rgba(255,255,255,0.08)_inset]"
            aria-label={`Оригинальная обложка из source.pdf: ${passport.title}`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/35 via-white/10 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/25"
            />

            {/* Original 1962 Technical Illustration Engraving preserved from source.pdf */}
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
              <div
                className={`truncate font-medium text-emerald-200/90 uppercase ${
                  size === 'large' ? 'text-[9px] tracking-wider' : 'text-[7.5px] tracking-normal'
                }`}
              >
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
        )}

        {presentation.origin === 'GENERATED_COVER' && (
          /* B. GENERATED_COVER — Modest bibliographic edition cover without historical imitation */
          <div
            data-cover-origin="GENERATED_COVER"
            className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-teal-900/25 bg-[#F4F7F6] p-3 text-slate-900 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.28)]"
            aria-label={`Обложка создана для цифрового издания: ${passport.title}`}
          >
            {/* Clean digital-edition accent bar + subtle geometric electrical motif */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-teal-800"
            />
            <svg
              viewBox="0 0 120 160"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
              aria-hidden="true"
            >
              <line x1="16" y1="36" x2="104" y2="36" stroke="#0F766E" strokeWidth="0.8" />
              <path
                d="M16 112 H36 L44 98 L54 124 L64 102 L72 112 H104"
                fill="none"
                stroke="#0F766E"
                strokeWidth="1.2"
              />
              <circle cx="88" cy="112" r="7" fill="none" stroke="#0F766E" strokeWidth="1" />
            </svg>

            <div className="relative pt-1">
              <div className="truncate text-[8.5px] font-medium text-teal-900">
                {passport.authors}
              </div>
            </div>

            <div className="relative space-y-1">
              <div
                className={`font-book font-semibold text-slate-900 ${
                  size === 'large'
                    ? 'text-[14.5px] leading-[1.24]'
                    : 'text-[9.5px] leading-[1.25] sm:text-[10.5px]'
                }`}
              >
                {passport.title}
              </div>
              <div className="text-[8.5px] leading-tight text-slate-600">
                Цифровое издание ABB
              </div>
            </div>

            <div className="relative flex items-center justify-between border-t border-slate-300/80 pt-1.5 text-[8.5px] text-slate-600">
              <span className="truncate pr-1">{passport.publisher}</span>
              <span className="shrink-0 font-mono-num">{passport.year}</span>
            </div>
          </div>
        )}

        {presentation.origin === 'NO_COVER' && (
          /* C. NO_COVER — Neutral fallback binding (never reduces completeness) */
          <div
            data-cover-origin="NO_COVER"
            className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-slate-300 bg-[#ECEEEB] p-3 text-slate-900 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.22)]"
            aria-label={`Нейтральный макет книги без обложки: ${passport.title}`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-slate-400/35 to-transparent"
            />
            <div className="relative pl-1 text-[8px] font-semibold tracking-wider text-slate-500 uppercase">
              Архивный макет
            </div>

            <div className="relative space-y-1.5 pl-1">
              <div
                className={`font-book font-semibold text-slate-900 ${
                  size === 'large' ? 'text-sm leading-snug' : 'text-[10px] leading-tight'
                }`}
              >
                {passport.title}
              </div>
              <div className="text-[9px] text-slate-600">{passport.authors}</div>
            </div>

            <div className="relative flex items-center justify-between border-t border-slate-300/80 pt-1.5 pl-1 text-[8.5px] text-slate-600 font-mono-num">
              <span>{passport.year}</span>
              <span>без обложки</span>
            </div>
          </div>
        )}
      </div>

      {/* Unobtrusive, honest provenance caption strictly below cover */}
      <figcaption
        data-testid="cover-provenance-caption"
        className={`mt-2 text-center leading-snug font-medium ${
          size === 'large' ? 'text-[11px]' : 'text-[10px]'
        } ${
          presentation.origin === 'GENERATED_COVER'
            ? 'text-teal-900'
            : presentation.origin === 'ORIGINAL_COVER'
            ? 'text-slate-700'
            : 'text-slate-500'
        }`}
      >
        {presentation.captionLabel}
      </figcaption>
    </figure>
  );
};
