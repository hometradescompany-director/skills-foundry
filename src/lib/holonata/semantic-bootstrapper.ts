import type { JsonValue } from './types';

export const HOLONATA_SEMANTIC_BOOTSTRAPPER =
  'HolonataSemanticBootstrapper/v0.1' as const;

export type SemanticPrimeStanding =
  | 'composite'
  | 'unresolved'
  | 'candidate-prime';

export interface SemanticPrimeContext {
  id: string;
  compositionRule: string;
  lossPolicy: 'exact' | 'declared';
  protocolVersion: string;
  requiredInvariants: readonly string[];
  permittedLoss?: readonly string[];
}

export interface SemanticBootstrapCandidate {
  id: string;
  value: JsonValue;
  supportCount: number;
  sourceRefs: readonly string[];
  proposedAddress?: string;
}

export interface SemanticFactorizationAttempt {
  id: string;
  candidateId: string;
  proposerRef: string;
  factorRefs: readonly string[];
  reconstructed: JsonValue;
  preservedInvariants: readonly string[];
  declaredLoss?: readonly string[];
}

export interface SemanticFactorizationEvaluation {
  attemptId: string;
  proposerRef: string;
  factorRefs: readonly string[];
  exactReconstruction: boolean;
  requiredInvariantsPreserved: boolean;
  lossPolicySatisfied: boolean;
  accepted: boolean;
}

export interface SemanticPrimeReceipt {
  contract: typeof HOLONATA_SEMANTIC_BOOTSTRAPPER;
  candidateId: string;
  contextId: string;
  compositionRule: string;
  lossPolicy: SemanticPrimeContext['lossPolicy'];
  protocolVersion: string;
  supportCount: number;
  sourceRefs: readonly string[];
  standing: SemanticPrimeStanding;
  evaluations: readonly SemanticFactorizationEvaluation[];
  acceptedFactorizationIds: readonly string[];
  distinctFailedDecompositionCount: number;
  proposedAddress?: string;
  addressRatified: false;
  mathematicalProof: false;
  uniqueFactorizationClaimed: false;
  authorityGranted: false;
  truthClaimed: false;
}

export interface SemanticPrimeEvaluationOptions {
  minDistinctFailedDecompositions?: number;
}

const canonicalize = (value: JsonValue): JsonValue => {
  if (Array.isArray(value)) return value.map(canonicalize);

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, canonicalize(child)]),
    ) as Record<string, JsonValue>;
  }

  return value;
};

const stableJson = (value: JsonValue): string =>
  JSON.stringify(canonicalize(value));

const uniqueStrings = (values: readonly string[]): boolean =>
  new Set(values).size === values.length;

const validateContext = (context: SemanticPrimeContext): void => {
  if (!context.id) throw new Error('semantic prime context id is required');
  if (!context.compositionRule) {
    throw new Error('semantic prime composition rule is required');
  }
  if (!context.protocolVersion) {
    throw new Error('semantic prime protocol version is required');
  }
  if (!uniqueStrings(context.requiredInvariants)) {
    throw new Error('semantic prime required invariants must be unique');
  }
  if (context.permittedLoss && !uniqueStrings(context.permittedLoss)) {
    throw new Error('semantic prime permitted loss entries must be unique');
  }
};

const validateCandidate = (candidate: SemanticBootstrapCandidate): void => {
  if (!candidate.id) throw new Error('semantic candidate id is required');
  if (!Number.isInteger(candidate.supportCount) || candidate.supportCount < 1) {
    throw new Error('semantic candidate supportCount must be a positive integer');
  }
  if (candidate.sourceRefs.length === 0) {
    throw new Error('semantic candidate requires at least one sourceRef');
  }
  if (!uniqueStrings(candidate.sourceRefs)) {
    throw new Error('semantic candidate sourceRefs must be unique');
  }
};

const validateAttempt = (
  attempt: SemanticFactorizationAttempt,
  candidateId: string,
): void => {
  if (!attempt.id) throw new Error('semantic factorization attempt id is required');
  if (attempt.candidateId !== candidateId) {
    throw new Error(
      'semantic factorization attempt candidate mismatch: ' + attempt.id,
    );
  }
  if (!attempt.proposerRef) {
    throw new Error('semantic factorization attempt proposerRef is required');
  }
  if (attempt.factorRefs.length < 2) {
    throw new Error(
      'semantic factorization attempt requires at least two factorRefs',
    );
  }
  if (!uniqueStrings(attempt.preservedInvariants)) {
    throw new Error(
      'semantic factorization preserved invariants must be unique',
    );
  }
  if (attempt.declaredLoss && !uniqueStrings(attempt.declaredLoss)) {
    throw new Error('semantic factorization declared loss entries must be unique');
  }
};

const requiredInvariantsPreserved = (
  context: SemanticPrimeContext,
  attempt: SemanticFactorizationAttempt,
): boolean => {
  const preserved = new Set(attempt.preservedInvariants);
  return context.requiredInvariants.every((invariant) => preserved.has(invariant));
};

const lossPolicySatisfied = (
  context: SemanticPrimeContext,
  attempt: SemanticFactorizationAttempt,
): boolean => {
  const declaredLoss = attempt.declaredLoss ?? [];

  if (context.lossPolicy === 'exact') return declaredLoss.length === 0;

  const permitted = new Set(context.permittedLoss ?? []);
  return declaredLoss.every((loss) => permitted.has(loss));
};

const decompositionSignature = (
  attempt: SemanticFactorizationAttempt,
): string =>
  JSON.stringify({
    factorRefs: attempt.factorRefs,
    reconstructed: canonicalize(attempt.reconstructed),
    declaredLoss: [...(attempt.declaredLoss ?? [])].sort(),
  });

export function evaluateSemanticPrimeCandidate(
  candidate: SemanticBootstrapCandidate,
  context: SemanticPrimeContext,
  attempts: readonly SemanticFactorizationAttempt[],
  options: SemanticPrimeEvaluationOptions = {},
): SemanticPrimeReceipt {
  validateCandidate(candidate);
  validateContext(context);

  const minDistinctFailedDecompositions =
    options.minDistinctFailedDecompositions ?? 3;

  if (
    !Number.isInteger(minDistinctFailedDecompositions) ||
    minDistinctFailedDecompositions < 1
  ) {
    throw new Error(
      'semantic prime minDistinctFailedDecompositions must be a positive integer',
    );
  }

  const attemptIds = new Set<string>();
  const evaluations: SemanticFactorizationEvaluation[] = [];

  for (const attempt of attempts) {
    validateAttempt(attempt, candidate.id);

    if (attemptIds.has(attempt.id)) {
      throw new Error('duplicate semantic factorization attempt id: ' + attempt.id);
    }
    attemptIds.add(attempt.id);

    const exactReconstruction =
      stableJson(attempt.reconstructed) === stableJson(candidate.value);
    const invariantsPreserved = requiredInvariantsPreserved(context, attempt);
    const lossSatisfied = lossPolicySatisfied(context, attempt);

    evaluations.push({
      attemptId: attempt.id,
      proposerRef: attempt.proposerRef,
      factorRefs: [...attempt.factorRefs],
      exactReconstruction,
      requiredInvariantsPreserved: invariantsPreserved,
      lossPolicySatisfied: lossSatisfied,
      accepted: exactReconstruction && invariantsPreserved && lossSatisfied,
    });
  }

  const acceptedFactorizationIds = evaluations
    .filter((evaluation) => evaluation.accepted)
    .map((evaluation) => evaluation.attemptId);

  const failedSignatures = new Set(
    attempts
      .filter((_, index) => !evaluations[index]!.accepted)
      .map(decompositionSignature),
  );

  const standing: SemanticPrimeStanding =
    acceptedFactorizationIds.length > 0
      ? 'composite'
      : failedSignatures.size >= minDistinctFailedDecompositions
        ? 'candidate-prime'
        : 'unresolved';

  return {
    contract: HOLONATA_SEMANTIC_BOOTSTRAPPER,
    candidateId: candidate.id,
    contextId: context.id,
    compositionRule: context.compositionRule,
    lossPolicy: context.lossPolicy,
    protocolVersion: context.protocolVersion,
    supportCount: candidate.supportCount,
    sourceRefs: [...candidate.sourceRefs],
    standing,
    evaluations,
    acceptedFactorizationIds,
    distinctFailedDecompositionCount: failedSignatures.size,
    ...(candidate.proposedAddress
      ? { proposedAddress: candidate.proposedAddress }
      : {}),
    addressRatified: false,
    mathematicalProof: false,
    uniqueFactorizationClaimed: false,
    authorityGranted: false,
    truthClaimed: false,
  };
}
