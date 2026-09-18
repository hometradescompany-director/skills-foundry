export const HOLNAANATA_CAUSAL_HYPOTHESIS_CONTRACT =
  'HolnaanataCausalHypothesis/v1.6' as const;

export type CausalStanding =
  | 'candidate'
  | 'supported'
  | 'contradicted'
  | 'rejected'
  | 'unknown';

export type CausalEvidenceKind =
  | 'temporal-order'
  | 'observational-association'
  | 'intervention'
  | 'mechanism'
  | 'replication'
  | 'counterexample'
  | 'negative-control'
  | 'other';

export type CausalEvidenceDirection =
  | 'supports'
  | 'contradicts'
  | 'neutral';

export interface CausalHypothesis {
  id: string;
  causeRef: string;
  effectRef: string;
  mechanismRef?: string;
  recursionModelRef?: string;
  proposedAt: string;
  proposedBy: string;
  provenanceRef: string;
}

export interface CausalEvidenceReceipt {
  id: string;
  hypothesisRef: string;
  evidenceRef: string;
  kind: CausalEvidenceKind;
  direction: CausalEvidenceDirection;
  observedAt: string;
  provenanceRef: string;
  note?: string;
}

export interface CausalAssessment {
  id: string;
  hypothesisRef: string;
  standing: CausalStanding;
  assessedAt: string;
  assessedBy: string;
  evidenceReceiptRefs: readonly string[];
  provenanceRef: string;
  note?: string;
}

export interface CausalHypothesisProjection {
  contract: typeof HOLNAANATA_CAUSAL_HYPOTHESIS_CONTRACT;
  hypothesis: CausalHypothesis;
  standing: CausalStanding;
  latestAssessment: CausalAssessment | null;
  supportingEvidenceRefs: readonly string[];
  contradictingEvidenceRefs: readonly string[];
  neutralEvidenceRefs: readonly string[];
  evidenceReceiptRefs: readonly string[];
  hypothesisPreserved: true;
  causalProofClaimed: false;
  authorityGranted: false;
}

const iso = (value: string, field: string): string => {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error(`${field} must be a valid timestamp`);
  return new Date(parsed).toISOString();
};

export function causalHypothesisFindings(
  hypotheses: readonly CausalHypothesis[],
  evidence: readonly CausalEvidenceReceipt[] = [],
  assessments: readonly CausalAssessment[] = [],
): string[] {
  const findings: string[] = [];
  const hypothesisIds = new Set<string>();
  const evidenceIds = new Set<string>();
  const assessmentIds = new Set<string>();

  for (const hypothesis of hypotheses) {
    if (!hypothesis.id) findings.push('hypothesis id is required');
    if (hypothesisIds.has(hypothesis.id)) {
      findings.push(`duplicate hypothesis id: ${hypothesis.id}`);
    }
    hypothesisIds.add(hypothesis.id);

    if (!hypothesis.causeRef) findings.push(`${hypothesis.id}: causeRef is required`);
    if (!hypothesis.effectRef) findings.push(`${hypothesis.id}: effectRef is required`);
    if (!hypothesis.proposedBy) findings.push(`${hypothesis.id}: proposedBy is required`);
    if (!hypothesis.provenanceRef) findings.push(`${hypothesis.id}: provenanceRef is required`);
    if (!hypothesis.proposedAt || !Number.isFinite(Date.parse(hypothesis.proposedAt))) {
      findings.push(`${hypothesis.id}: proposedAt must be a valid timestamp`);
    }

    if (
      hypothesis.causeRef === hypothesis.effectRef &&
      !hypothesis.recursionModelRef
    ) {
      findings.push(
        `${hypothesis.id}: self-cause requires recursionModelRef`,
      );
    }
  }

  for (const receipt of evidence) {
    if (!receipt.id) findings.push('evidence receipt id is required');
    if (evidenceIds.has(receipt.id)) {
      findings.push(`duplicate evidence receipt id: ${receipt.id}`);
    }
    evidenceIds.add(receipt.id);

    if (!hypothesisIds.has(receipt.hypothesisRef)) {
      findings.push(
        `${receipt.id}: unknown hypothesisRef ${receipt.hypothesisRef}`,
      );
    }
    if (!receipt.evidenceRef) {
      findings.push(`${receipt.id}: evidenceRef is required`);
    }
    if (!receipt.provenanceRef) {
      findings.push(`${receipt.id}: provenanceRef is required`);
    }
    if (!receipt.observedAt || !Number.isFinite(Date.parse(receipt.observedAt))) {
      findings.push(`${receipt.id}: observedAt must be a valid timestamp`);
    }
  }

  for (const assessment of assessments) {
    if (!assessment.id) findings.push('assessment id is required');
    if (assessmentIds.has(assessment.id)) {
      findings.push(`duplicate assessment id: ${assessment.id}`);
    }
    assessmentIds.add(assessment.id);

    if (!hypothesisIds.has(assessment.hypothesisRef)) {
      findings.push(
        `${assessment.id}: unknown hypothesisRef ${assessment.hypothesisRef}`,
      );
    }
    if (!assessment.assessedBy) {
      findings.push(`${assessment.id}: assessedBy is required`);
    }
    if (!assessment.provenanceRef) {
      findings.push(`${assessment.id}: provenanceRef is required`);
    }
    if (!assessment.assessedAt || !Number.isFinite(Date.parse(assessment.assessedAt))) {
      findings.push(`${assessment.id}: assessedAt must be a valid timestamp`);
    }

    for (const ref of assessment.evidenceReceiptRefs) {
      if (!evidenceIds.has(ref)) {
        findings.push(`${assessment.id}: unknown evidence receipt ${ref}`);
      }
    }

    if (
      assessment.standing === 'supported' &&
      assessment.evidenceReceiptRefs.length === 0
    ) {
      findings.push(
        `${assessment.id}: supported standing requires evidence receipts`,
      );
    }
  }

  return findings;
}

export function appendCausalAssessment(
  hypotheses: readonly CausalHypothesis[],
  evidence: readonly CausalEvidenceReceipt[],
  assessments: readonly CausalAssessment[],
  assessment: CausalAssessment,
): CausalAssessment[] {
  const all = [...assessments, assessment];
  const findings = causalHypothesisFindings(
    hypotheses,
    evidence,
    all,
  );
  if (findings.length > 0) {
    throw new Error(`Invalid causal assessment: ${findings.join(', ')}`);
  }

  const prior = assessments
    .filter((item) => item.hypothesisRef === assessment.hypothesisRef)
    .sort((a, b) => Date.parse(a.assessedAt) - Date.parse(b.assessedAt));
  const latest = prior.at(-1);

  if (
    latest &&
    Date.parse(assessment.assessedAt) < Date.parse(latest.assessedAt)
  ) {
    throw new Error(
      `${assessment.id}: assessment time precedes latest assessment ${latest.id}`,
    );
  }

  return [
    ...assessments,
    {
      ...assessment,
      assessedAt: iso(assessment.assessedAt, 'assessedAt'),
      evidenceReceiptRefs: [...new Set(assessment.evidenceReceiptRefs)].sort(),
    },
  ];
}

export function projectCausalHypothesis(
  hypothesis: CausalHypothesis,
  evidence: readonly CausalEvidenceReceipt[],
  assessments: readonly CausalAssessment[],
): CausalHypothesisProjection {
  const findings = causalHypothesisFindings(
    [hypothesis],
    evidence,
    assessments,
  );
  if (findings.length > 0) {
    throw new Error(`Invalid causal hypothesis projection: ${findings.join(', ')}`);
  }

  const receipts = evidence
    .filter((receipt) => receipt.hypothesisRef === hypothesis.id)
    .sort((a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt));

  const relevantAssessments = assessments
    .filter((assessment) => assessment.hypothesisRef === hypothesis.id)
    .sort((a, b) => Date.parse(a.assessedAt) - Date.parse(b.assessedAt));
  const latestAssessment = relevantAssessments.at(-1) ?? null;

  return {
    contract: HOLNAANATA_CAUSAL_HYPOTHESIS_CONTRACT,
    hypothesis: {
      ...hypothesis,
      proposedAt: iso(hypothesis.proposedAt, 'proposedAt'),
    },
    standing: latestAssessment?.standing ?? 'candidate',
    latestAssessment,
    supportingEvidenceRefs: receipts
      .filter((receipt) => receipt.direction === 'supports')
      .map((receipt) => receipt.id)
      .sort(),
    contradictingEvidenceRefs: receipts
      .filter((receipt) => receipt.direction === 'contradicts')
      .map((receipt) => receipt.id)
      .sort(),
    neutralEvidenceRefs: receipts
      .filter((receipt) => receipt.direction === 'neutral')
      .map((receipt) => receipt.id)
      .sort(),
    evidenceReceiptRefs: receipts.map((receipt) => receipt.id).sort(),
    hypothesisPreserved: true,
    causalProofClaimed: false,
    authorityGranted: false,
  };
}

export interface CausalEvidenceSummary {
  hypothesisRef: string;
  supportCount: number;
  contradictionCount: number;
  neutralCount: number;
  interventionCount: number;
  replicationCount: number;
  counterexampleCount: number;
  proofClaimed: false;
}

/**
 * Descriptive evidence accounting only.
 *
 * Counts do not become causal scores, probabilities or proof. Different
 * evidence kinds remain distinguishable so later methodology can weight them
 * under an explicit research protocol rather than hidden arithmetic.
 */
export function summarizeCausalEvidence(
  hypothesisRef: string,
  evidence: readonly CausalEvidenceReceipt[],
): CausalEvidenceSummary {
  const relevant = evidence.filter(
    (receipt) => receipt.hypothesisRef === hypothesisRef,
  );

  return {
    hypothesisRef,
    supportCount: relevant.filter((x) => x.direction === 'supports').length,
    contradictionCount: relevant.filter((x) => x.direction === 'contradicts').length,
    neutralCount: relevant.filter((x) => x.direction === 'neutral').length,
    interventionCount: relevant.filter((x) => x.kind === 'intervention').length,
    replicationCount: relevant.filter((x) => x.kind === 'replication').length,
    counterexampleCount: relevant.filter((x) => x.kind === 'counterexample').length,
    proofClaimed: false,
  };
}
