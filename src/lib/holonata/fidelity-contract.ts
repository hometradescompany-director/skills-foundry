export const HOLNAANATA_FIDELITY_CONTRACT =
  'HolnaanataFidelityContract/v1' as const;

export interface FidelityContract {
  id: string;
  sourceRefs: readonly string[];
  projectionRef: string;
  requiredInvariants: readonly string[];
  permittedLoss: readonly string[];
  forbiddenLoss: readonly string[];
  provenanceRef: string;
}

export interface FidelityEvaluation {
  contract: typeof HOLNAANATA_FIDELITY_CONTRACT;
  fidelityContractId: string;
  projectionRef: string;
  preserved: readonly string[];
  lost: readonly string[];
  missingRequired: readonly string[];
  undeclaredLoss: readonly string[];
  forbiddenLossObserved: readonly string[];
  satisfied: boolean;
  authorityGranted: false;
  truthClaimed: false;
}

const uniqueSorted = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

export function fidelityContractFindings(
  contract: FidelityContract,
): string[] {
  const findings: string[] = [];

  if (!contract.id) findings.push('contract id is required');
  if (contract.sourceRefs.length === 0) findings.push('at least one sourceRef is required');
  if (!contract.projectionRef) findings.push('projectionRef is required');
  if (!contract.provenanceRef) findings.push('provenanceRef is required');

  const required = new Set(contract.requiredInvariants);
  const permitted = new Set(contract.permittedLoss);
  const forbidden = new Set(contract.forbiddenLoss);

  for (const invariant of required) {
    if (permitted.has(invariant)) {
      findings.push(`${invariant}: invariant cannot be both required and permitted loss`);
    }
  }

  for (const invariant of forbidden) {
    if (permitted.has(invariant)) {
      findings.push(`${invariant}: invariant cannot be both forbidden and permitted loss`);
    }
  }

  return findings;
}

/**
 * Evaluate a projection/compression against an explicit fidelity contract.
 *
 * Nothing is inferred from output size. A smaller representation only passes
 * when required invariants survive and every observed loss is either explicitly
 * permitted or rejected.
 */
export function evaluateFidelity(
  contract: FidelityContract,
  preserved: readonly string[],
  lost: readonly string[],
): FidelityEvaluation {
  const findings = fidelityContractFindings(contract);
  if (findings.length > 0) {
    throw new Error(`Invalid fidelity contract: ${findings.join(', ')}`);
  }

  const preservedSet = new Set(preserved);
  const lostSet = new Set(lost);
  const permitted = new Set(contract.permittedLoss);
  const forbidden = new Set(contract.forbiddenLoss);

  const missingRequired = uniqueSorted(
    contract.requiredInvariants.filter((x) => !preservedSet.has(x)),
  );
  const undeclaredLoss = uniqueSorted(
    [...lostSet].filter(
      (x) => !permitted.has(x) && !forbidden.has(x),
    ),
  );
  const forbiddenLossObserved = uniqueSorted(
    [...lostSet].filter((x) => forbidden.has(x)),
  );

  return {
    contract: HOLNAANATA_FIDELITY_CONTRACT,
    fidelityContractId: contract.id,
    projectionRef: contract.projectionRef,
    preserved: uniqueSorted(preserved),
    lost: uniqueSorted(lost),
    missingRequired,
    undeclaredLoss,
    forbiddenLossObserved,
    satisfied:
      missingRequired.length === 0 &&
      undeclaredLoss.length === 0 &&
      forbiddenLossObserved.length === 0,
    authorityGranted: false,
    truthClaimed: false,
  };
}

export interface LossyProjectionReceipt<T> {
  contract: typeof HOLNAANATA_FIDELITY_CONTRACT;
  fidelity: FidelityEvaluation;
  value: T;
}

/**
 * Attach a fidelity receipt to a projected value without mutating the source.
 */
export function projectWithFidelity<T>(
  contract: FidelityContract,
  value: T,
  preserved: readonly string[],
  lost: readonly string[],
): LossyProjectionReceipt<T> {
  return {
    contract: HOLNAANATA_FIDELITY_CONTRACT,
    fidelity: evaluateFidelity(contract, preserved, lost),
    value,
  };
}
