import type { AbbReliabilityStatus } from './types.ts';

export interface MappedBlockStatus {
  reliabilityStatus: AbbReliabilityStatus;
  includeInDefaultReading: boolean;
  labelRu: string;
}

/**
 * Exact 6-status mapping per BPKG_V1_0_0_FIELD_MAPPING.md §2 (AUD-10).
 * Priority order (top to bottom):
 *   confirmed -> rejected -> confirmed_lost -> reconstructed -> uncertain / incomplete processing -> not_reviewed
 * CRITICAL: `rejected` MUST remain distinct as `REJECTED` and NEVER collapse into `UNCERTAIN`.
 * CRITICAL: auto-processed blocks are NEVER promoted to `CONFIRMED`.
 */
export function mapHumanVerificationToReliability(
  processingState: string,
  humanVerification: {
    status?: string;
    reviewer?: string | null;
    reviewed_at?: string | null;
  }
): MappedBlockStatus {
  const hvStatus = humanVerification.status ?? 'not_reviewed';
  const hasReviewer =
    typeof humanVerification.reviewer === 'string' && humanVerification.reviewer.trim().length > 0;
  const hasReviewedAt =
    typeof humanVerification.reviewed_at === 'string' &&
    humanVerification.reviewed_at.trim().length > 0;

  if (hvStatus === 'confirmed' && processingState === 'processed' && hasReviewer && hasReviewedAt) {
    return {
      reliabilityStatus: 'CONFIRMED',
      includeInDefaultReading: true,
      labelRu: 'Подтверждено человеком',
    };
  }

  if (hvStatus === 'rejected') {
    return {
      reliabilityStatus: 'REJECTED',
      includeInDefaultReading: false,
      labelRu: 'Отклонено',
    };
  }

  if (hvStatus === 'confirmed_lost' && hasReviewer && hasReviewedAt) {
    return {
      reliabilityStatus: 'LOST',
      includeInDefaultReading: true,
      labelRu: 'Утрачено в оригинале',
    };
  }

  if (hvStatus === 'reconstructed') {
    return {
      reliabilityStatus: 'RECONSTRUCTED',
      includeInDefaultReading: true,
      labelRu: 'Восстановлено',
    };
  }

  if (
    hvStatus === 'uncertain' ||
    processingState === 'ocr_required' ||
    processingState === 'partial' ||
    processingState === 'failed' ||
    processingState === 'not_processed'
  ) {
    return {
      reliabilityStatus: 'UNCERTAIN',
      includeInDefaultReading: true,
      labelRu: 'Неопределённо',
    };
  }

  return {
    reliabilityStatus: 'NOT_REVIEWED',
    includeInDefaultReading: true,
    labelRu: 'Не проверялось человеком',
  };
}
