import { BookPassport, BookQualitySummary, CoverOrigin } from './types';

export interface CoverPresentation {
  origin: CoverOrigin;
  captionLabel: string;
  passportOriginLabel: string;
  provenanceNote: string;
  imitationProhibited: boolean;
  affectsBookCompleteness: false;
}

/**
 * Resolves cover provenance presentation for internal reader model (`ABB-D11` proposal).
 * Strictly separates original edition artwork from covers created for digital editions
 * and neutral no-cover bindings. Never reduces book completeness.
 */
export function resolveCoverPresentation(
  passport: BookPassport,
  overrideOrigin?: CoverOrigin
): CoverPresentation {
  const origin: CoverOrigin = overrideOrigin ?? passport.cover.origin;

  if (origin === 'ORIGINAL_COVER' && passport.cover.hasOriginalPdfCover) {
    return {
      origin: 'ORIGINAL_COVER',
      captionLabel: 'Оригинальная обложка',
      passportOriginLabel: 'Оригинальная обложка (из source.pdf)',
      provenanceNote: passport.cover.provenanceSummary,
      imitationProhibited: true,
      affectsBookCompleteness: false,
    };
  }

  if (origin === 'GENERATED_COVER') {
    return {
      origin: 'GENERATED_COVER',
      captionLabel: 'Обложка создана для цифрового издания',
      passportOriginLabel: 'Создана для цифрового издания по библиографии',
      provenanceNote:
        'Скромное оформление строго по реальным выходным сведениям (название, автор, год, издательство, тематический мотив) без имитации исторического переплёта.',
      imitationProhibited: true,
      affectsBookCompleteness: false,
    };
  }

  return {
    origin: 'NO_COVER',
    captionLabel: 'Нейтральный макет (без обложки)',
    passportOriginLabel: 'Обложка отсутствует (нейтральный макет)',
    provenanceNote: passport.cover.fallbackSubtitle,
    imitationProhibited: true,
    affectsBookCompleteness: false,
  };
}

/**
 * Explicit invariant helper confirming cover provenance changes never mutate
 * book content completeness metrics (`ABB-D11` proposal / `G0-03`).
 */
export function getCompletenessUnchangedByCover(
  quality: BookQualitySummary,
  _coverOrigin: CoverOrigin
): number {
  return quality.assessedCompletenessPct;
}
