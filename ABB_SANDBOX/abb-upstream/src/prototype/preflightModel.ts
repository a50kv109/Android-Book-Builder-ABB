import { PreflightCheckOutcome, PreflightProductionDecision } from './types';

export interface PreflightFinding {
  category: 'A' | 'B' | 'C' | 'D';
  outcome: PreflightCheckOutcome;
  code: string;
  message: string;
}

export interface CustomerConsentGrant {
  approvedBy: string;
  actorType: 'human_customer' | 'software_agent';
  confirmedAt: string;
  boundPackageVersion: string;
  diagnosticReportId: string;
  explicitConsentStatement: string;
}

export interface PreflightEvaluationInput {
  packageVersion: string;
  diagnosticReportId: string;
  findings: PreflightFinding[];
  consent?: CustomerConsentGrant | null;
}

export interface PreflightEvaluationResult {
  findingOutcomesPresent: PreflightCheckOutcome[];
  productionDecision: PreflightProductionDecision | null;
  awaitingCustomerConsent: boolean;
  consentValid: boolean;
}

export function isConsentValidForTarget(
  consent: CustomerConsentGrant | null | undefined,
  packageVersion: string,
  diagnosticReportId: string
): boolean {
  if (!consent) return false;
  return (
    Boolean(consent.approvedBy.trim()) &&
    Boolean(consent.confirmedAt.trim()) &&
    Boolean(consent.explicitConsentStatement.trim()) &&
    (consent.actorType === 'human_customer' || consent.actorType === 'software_agent') &&
    consent.boundPackageVersion === packageVersion &&
    consent.diagnosticReportId === diagnosticReportId
  );
}

/**
 * Implements two-level separation aligned with ABB-D09:
 * - Level 1: individual check outcomes (`REJECT_TECHNICAL`, `WARNING`, `LIMITATION`, `CONSENT_REQUIRED`)
 * - Level 2: final ABB production decision (`REJECT`, `ADMIT`, `ADMIT_WITH_WARNINGS`)
 */
export function evaluatePreflightDecision(
  input: PreflightEvaluationInput
): PreflightEvaluationResult {
  const outcomes = Array.from(new Set(input.findings.map((f) => f.outcome)));
  const hasTechnicalReject = outcomes.includes('REJECT_TECHNICAL');
  const requiresConsent = outcomes.includes('CONSENT_REQUIRED');
  const hasWarningsOrLimits =
    outcomes.includes('WARNING') || outcomes.includes('LIMITATION');

  if (hasTechnicalReject) {
    return {
      findingOutcomesPresent: outcomes,
      productionDecision: 'REJECT',
      awaitingCustomerConsent: false,
      consentValid: false,
    };
  }

  const consentValid = isConsentValidForTarget(
    input.consent,
    input.packageVersion,
    input.diagnosticReportId
  );

  if (requiresConsent && !consentValid) {
    return {
      findingOutcomesPresent: outcomes,
      productionDecision: null,
      awaitingCustomerConsent: true,
      consentValid: false,
    };
  }

  if (requiresConsent || hasWarningsOrLimits) {
    return {
      findingOutcomesPresent: outcomes,
      productionDecision: 'ADMIT_WITH_WARNINGS',
      awaitingCustomerConsent: false,
      consentValid: requiresConsent ? consentValid : true,
    };
  }

  return {
    findingOutcomesPresent: outcomes,
    productionDecision: 'ADMIT',
    awaitingCustomerConsent: false,
    consentValid: true,
  };
}
