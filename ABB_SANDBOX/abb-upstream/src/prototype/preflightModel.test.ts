import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePreflightDecision } from './preflightModel';

test('REJECT_TECHNICAL always forces Level 2 REJECT regardless of consent', () => {
  const result = evaluatePreflightDecision({
    packageVersion: '1.0.0-book-1',
    diagnosticReportId: 'rep-01',
    findings: [
      { category: 'A', outcome: 'REJECT_TECHNICAL', code: 'ERR_MISSING_PDF', message: 'No source.pdf' },
      { category: 'D', outcome: 'CONSENT_REQUIRED', code: 'G0_03_LOW', message: '74%' },
    ],
    consent: {
      approvedBy: 'Editor',
      actorType: 'human_customer',
      confirmedAt: '2026-12-28T16:00:00Z',
      boundPackageVersion: '1.0.0-book-1',
      diagnosticReportId: 'rep-01',
      explicitConsentStatement: 'Confirmed',
    },
  });

  assert.equal(result.productionDecision, 'REJECT');
  assert.equal(result.awaitingCustomerConsent, false);
});

test('CONSENT_REQUIRED pauses production until explicit human or agent consent bound to version and report', () => {
  const pending = evaluatePreflightDecision({
    packageVersion: '1.0.0-book-1',
    diagnosticReportId: 'rep-01',
    findings: [
      { category: 'C', outcome: 'LIMITATION', code: 'LIMIT_PDF_FALLBACK', message: 'Formulas via PDF' },
      { category: 'D', outcome: 'CONSENT_REQUIRED', code: 'G0_03_LOW', message: '74% <= 80%' },
    ],
  });

  assert.equal(pending.productionDecision, null);
  assert.equal(pending.awaitingCustomerConsent, true);

  // Stale consent for old version must NOT be accepted
  const staleConsent = evaluatePreflightDecision({
    packageVersion: '1.0.0-book-2',
    diagnosticReportId: 'rep-02',
    findings: [
      { category: 'D', outcome: 'CONSENT_REQUIRED', code: 'G0_03_LOW', message: '74% <= 80%' },
    ],
    consent: {
      approvedBy: 'Agent-Orchestrator',
      actorType: 'software_agent',
      confirmedAt: '2026-12-28T16:00:00Z',
      boundPackageVersion: '1.0.0-book-1',
      diagnosticReportId: 'rep-01',
      explicitConsentStatement: 'Approved stale package',
    },
  });
  assert.equal(staleConsent.productionDecision, null);
  assert.equal(staleConsent.awaitingCustomerConsent, true);

  // Matching consent for software agent produces ADMIT_WITH_WARNINGS
  const admitted = evaluatePreflightDecision({
    packageVersion: '1.0.0-book-2',
    diagnosticReportId: 'rep-02',
    findings: [
      { category: 'C', outcome: 'LIMITATION', code: 'LIMIT_PDF_FALLBACK', message: 'Formulas via PDF' },
      { category: 'D', outcome: 'CONSENT_REQUIRED', code: 'G0_03_LOW', message: '74% <= 80%' },
    ],
    consent: {
      approvedBy: 'Agent-Orchestrator',
      actorType: 'software_agent',
      confirmedAt: '2026-12-28T16:05:00Z',
      boundPackageVersion: '1.0.0-book-2',
      diagnosticReportId: 'rep-02',
      explicitConsentStatement: 'Explicit agent consent bound to rev 2',
    },
  });
  assert.equal(admitted.productionDecision, 'ADMIT_WITH_WARNINGS');
  assert.equal(admitted.awaitingCustomerConsent, false);
  assert.equal(admitted.consentValid, true);
});

test('clean package with no warnings or consent requirements evaluates to ADMIT', () => {
  const clean = evaluatePreflightDecision({
    packageVersion: '1.0.0-clean',
    diagnosticReportId: 'rep-03',
    findings: [],
  });
  assert.equal(clean.productionDecision, 'ADMIT');
});
