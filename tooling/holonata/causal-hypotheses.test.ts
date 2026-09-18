import { describe, expect, test } from 'bun:test';
import {
  appendCausalAssessment,
  causalHypothesisFindings,
  projectCausalHypothesis,
  summarizeCausalEvidence,
  type CausalAssessment,
  type CausalEvidenceReceipt,
  type CausalHypothesis,
} from '../../src/lib/holonata/causal-hypotheses';

const hypothesis = (): CausalHypothesis => ({
  id: 'hypothesis:rain-growth',
  causeRef: 'event:rain',
  effectRef: 'event:growth',
  proposedAt: '2026-09-19T00:00:00Z',
  proposedBy: 'researcher:a',
  provenanceRef: 'prov:hypothesis',
});

const evidence = (): CausalEvidenceReceipt[] => [
  {
    id: 'evidence:temporal',
    hypothesisRef: 'hypothesis:rain-growth',
    evidenceRef: 'dataset:temporal',
    kind: 'temporal-order',
    direction: 'supports',
    observedAt: '2026-09-19T00:10:00Z',
    provenanceRef: 'prov:temporal',
  },
  {
    id: 'evidence:intervention',
    hypothesisRef: 'hypothesis:rain-growth',
    evidenceRef: 'experiment:irrigation',
    kind: 'intervention',
    direction: 'supports',
    observedAt: '2026-09-19T00:20:00Z',
    provenanceRef: 'prov:intervention',
  },
  {
    id: 'evidence:counterexample',
    hypothesisRef: 'hypothesis:rain-growth',
    evidenceRef: 'dataset:counterexample',
    kind: 'counterexample',
    direction: 'contradicts',
    observedAt: '2026-09-19T00:30:00Z',
    provenanceRef: 'prov:counterexample',
  },
];

describe('HOLNAANATA causal hypothesis ledger', () => {
  test('hypothesis remains candidate until an attributable assessment changes standing', () => {
    const projected = projectCausalHypothesis(
      hypothesis(),
      evidence(),
      [],
    );

    expect(projected.standing).toBe('candidate');
    expect(projected.hypothesisPreserved).toBe(true);
    expect(projected.causalProofClaimed).toBe(false);
    expect(projected.authorityGranted).toBe(false);
  });

  test('evidence directions remain visible instead of collapsing into one score', () => {
    const projected = projectCausalHypothesis(
      hypothesis(),
      evidence(),
      [],
    );

    expect(projected.supportingEvidenceRefs).toEqual([
      'evidence:intervention',
      'evidence:temporal',
    ]);
    expect(projected.contradictingEvidenceRefs).toEqual([
      'evidence:counterexample',
    ]);
    expect(projected.neutralEvidenceRefs).toEqual([]);
  });

  test('supported standing requires named evidence receipts', () => {
    const bad: CausalAssessment = {
      id: 'assessment:bad',
      hypothesisRef: 'hypothesis:rain-growth',
      standing: 'supported',
      assessedAt: '2026-09-19T01:00:00Z',
      assessedBy: 'researcher:a',
      evidenceReceiptRefs: [],
      provenanceRef: 'prov:assessment-bad',
    };

    expect(
      causalHypothesisFindings(
        [hypothesis()],
        evidence(),
        [bad],
      ),
    ).toContain(
      'assessment:bad: supported standing requires evidence receipts',
    );
  });

  test('append-only assessment can support a hypothesis without deleting contradictory evidence', () => {
    const assessment: CausalAssessment = {
      id: 'assessment:supported',
      hypothesisRef: 'hypothesis:rain-growth',
      standing: 'supported',
      assessedAt: '2026-09-19T01:00:00Z',
      assessedBy: 'researcher:a',
      evidenceReceiptRefs: [
        'evidence:temporal',
        'evidence:intervention',
        'evidence:counterexample',
      ],
      provenanceRef: 'prov:assessment-supported',
    };

    const assessments = appendCausalAssessment(
      [hypothesis()],
      evidence(),
      [],
      assessment,
    );

    const projected = projectCausalHypothesis(
      hypothesis(),
      evidence(),
      assessments,
    );

    expect(projected.standing).toBe('supported');
    expect(projected.contradictingEvidenceRefs).toEqual([
      'evidence:counterexample',
    ]);
    expect(projected.causalProofClaimed).toBe(false);
  });

  test('later contradiction can supersede current standing without rewriting earlier assessment', () => {
    const supported: CausalAssessment = {
      id: 'assessment:supported',
      hypothesisRef: 'hypothesis:rain-growth',
      standing: 'supported',
      assessedAt: '2026-09-19T01:00:00Z',
      assessedBy: 'researcher:a',
      evidenceReceiptRefs: ['evidence:intervention'],
      provenanceRef: 'prov:supported',
    };
    const contradicted: CausalAssessment = {
      id: 'assessment:contradicted',
      hypothesisRef: 'hypothesis:rain-growth',
      standing: 'contradicted',
      assessedAt: '2026-09-19T02:00:00Z',
      assessedBy: 'researcher:b',
      evidenceReceiptRefs: ['evidence:counterexample'],
      provenanceRef: 'prov:contradicted',
    };

    const one = appendCausalAssessment(
      [hypothesis()],
      evidence(),
      [],
      supported,
    );
    const two = appendCausalAssessment(
      [hypothesis()],
      evidence(),
      one,
      contradicted,
    );

    const projected = projectCausalHypothesis(
      hypothesis(),
      evidence(),
      two,
    );

    expect(projected.standing).toBe('contradicted');
    expect(two).toHaveLength(2);
    expect(two[0]?.standing).toBe('supported');
  });

  test('self-cause requires an explicit recursion model', () => {
    const recursive: CausalHypothesis = {
      ...hypothesis(),
      id: 'hypothesis:self',
      causeRef: 'event:x',
      effectRef: 'event:x',
    };

    expect(
      causalHypothesisFindings([recursive]),
    ).toContain(
      'hypothesis:self: self-cause requires recursionModelRef',
    );
  });

  test('descriptive evidence summary refuses to become proof', () => {
    expect(
      summarizeCausalEvidence(
        'hypothesis:rain-growth',
        evidence(),
      ),
    ).toEqual({
      hypothesisRef: 'hypothesis:rain-growth',
      supportCount: 2,
      contradictionCount: 1,
      neutralCount: 0,
      interventionCount: 1,
      replicationCount: 0,
      counterexampleCount: 1,
      proofClaimed: false,
    });
  });

  test('assessment chronology fails closed', () => {
    const latest: CausalAssessment = {
      id: 'assessment:latest',
      hypothesisRef: 'hypothesis:rain-growth',
      standing: 'supported',
      assessedAt: '2026-09-19T02:00:00Z',
      assessedBy: 'researcher:a',
      evidenceReceiptRefs: ['evidence:intervention'],
      provenanceRef: 'prov:latest',
    };
    const older: CausalAssessment = {
      id: 'assessment:older',
      hypothesisRef: 'hypothesis:rain-growth',
      standing: 'rejected',
      assessedAt: '2026-09-19T01:00:00Z',
      assessedBy: 'researcher:a',
      evidenceReceiptRefs: ['evidence:counterexample'],
      provenanceRef: 'prov:older',
    };

    expect(() =>
      appendCausalAssessment(
        [hypothesis()],
        evidence(),
        [latest],
        older,
      ),
    ).toThrow('precedes latest assessment');
  });
});
