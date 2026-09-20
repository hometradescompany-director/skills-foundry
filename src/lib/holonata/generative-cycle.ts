export const PINATA_MECHANIC_CONTRACT = 'PinataGenerativeMechanic/v0' as const;

/**
 * The mechanic deliberately begins at the first distinguishable one.
 * What causes an undifferentiated field / Dao / unknown source to become that
 * first distinguishable one is outside this contract. Holoñata records the
 * transition once it becomes representable rather than inventing an origin.
 */
export const PINATA_ORIGIN_STANDING = 'outside-contract' as const;

export type GenerativeArity = 1 | 2 | 3 | 'many';
export const GENERATIVE_ARITY_LADDER: readonly GenerativeArity[] = [1, 2, 3, 'many'];

export type PinataOperation =
  | 'abstract'
  | 'bound'
  | 'receive'
  | 'incubate'
  | 'differentiate'
  | 'compose'
  | 'transform'
  | 'project'
  | 'recur';

/**
 * These are semantic operators, not a mandatory single execution order.
 * A concrete domain may compose them differently, but the meanings remain
 * addressable and the provenance of each transition must survive composition.
 */
export const PINATA_OPERATIONS: readonly PinataOperation[] = [
  'abstract',
  'bound',
  'receive',
  'incubate',
  'differentiate',
  'compose',
  'transform',
  'project',
  'recur',
];

export type LineageStageId = 'point' | 'circle' | 'differentiated-circle' | 'taiji';

export interface LineageStage {
  id: LineageStageId;
  glyph: string;
  meaning: string;
}

/**
 * Author-declared lineage mnemonic for the generative process.
 *
 * It is recorded as provenance for the notation and mechanic, not asserted as
 * a universal or exhaustive history of Daoist iconography. The differentiated
 * circle stands for an interior distinction / receiving relation; the Taiji
 * rendering stands for dynamic complementary transformation.
 */
export const PINATA_LINEAGE: readonly LineageStage[] = [
  {
    id: 'point',
    glyph: '•',
    meaning: 'A first distinguishable one: a seed, event, observation or selected abstraction.',
  },
  {
    id: 'circle',
    glyph: '○',
    meaning: 'A boundary makes the selected one a holon with an inside, outside and context.',
  },
  {
    id: 'differentiated-circle',
    glyph: '◉',
    meaning: 'An internal distinction appears: self/other, source/receiver, before/after, or another typed relation.',
  },
  {
    id: 'taiji',
    glyph: '☯',
    meaning: 'Dynamic complementary differentiation can transform, exchange, project and recur without either pole becoming permanent sovereign state.',
  },
];

export interface PinataMechanic {
  contract: typeof PINATA_MECHANIC_CONTRACT;
  originStanding: typeof PINATA_ORIGIN_STANDING;
  arity: readonly GenerativeArity[];
  operations: readonly PinataOperation[];
  lineage: readonly LineageStage[];
  sovereigntyGranted: false;
  authorityGranted: false;
}

export const PINATA_MECHANIC: PinataMechanic = Object.freeze({
  contract: PINATA_MECHANIC_CONTRACT,
  originStanding: PINATA_ORIGIN_STANDING,
  arity: GENERATIVE_ARITY_LADDER,
  operations: PINATA_OPERATIONS,
  lineage: PINATA_LINEAGE,
  sovereigntyGranted: false,
  authorityGranted: false,
});

export interface PinataTransition {
  operation: PinataOperation;
  inputId: string;
  outputId: string;
  provenanceRef: string;
}

export interface PinataTransitionFinding {
  code: 'empty-input' | 'empty-output' | 'empty-provenance' | 'self-transition-without-recur';
  message: string;
}

/**
 * Minimal mechanic guard. It does not decide whether a transformation is true;
 * it ensures a declared transformation has attributable input, output and
 * provenance, and that a no-op is explicit recursion rather than silent drift.
 */
export function pinataTransitionFindings(transition: PinataTransition): PinataTransitionFinding[] {
  const findings: PinataTransitionFinding[] = [];
  if (!transition.inputId.trim()) findings.push({ code: 'empty-input', message: 'Piñata transition input must be identified.' });
  if (!transition.outputId.trim()) findings.push({ code: 'empty-output', message: 'Piñata transition output must be identified.' });
  if (!transition.provenanceRef.trim()) findings.push({ code: 'empty-provenance', message: 'Piñata transition must carry provenance.' });
  if (transition.inputId === transition.outputId && transition.operation !== 'recur') {
    findings.push({
      code: 'self-transition-without-recur',
      message: 'A same-identity transition must be declared as recursion rather than disguised as another operator.',
    });
  }
  return findings;
}

export const PINATA_INVARIANTS: readonly string[] = [
  'The mechanic begins at the first distinguishable one and does not invent how the unknown or Dao becomes one.',
  'One may differentiate into two, relational structure may yield three, and repeated composition may yield many without requiring a permanent sovereign state.',
  'Abstracting, bounding, receiving, incubating, differentiating, composing, transforming, projecting and recurring are explicit semantic operations rather than invisible model behavior.',
  'Receiving does not imply accepting as truth; incubation may preserve contradiction and uncertainty.',
  'Projection does not rewrite canonical state and does not grant authority or sovereignty.',
  'Every declared transformation preserves attributable input, output and provenance.',
  'The point -> circle -> differentiated circle -> Taiji sequence is lineage provenance and a mnemonic representation, not a claim that the glyph sequence is a universal historical law.',
];


export type HolonTransformationOperation = 'fusion' | 'fission';

/**
 * Bridge first-class holonic topology transformations back into the generative
 * cycle without collapsing their richer event semantics.
 *
 * Fusion is generative composition: many bounded identities participate in one
 * higher-order boundary. Fission is generative differentiation: one bounded
 * identity produces multiple distinguishable descendants.
 */
export function pinataOperationForHolonTransformation(
  operation: HolonTransformationOperation,
): PinataOperation {
  return operation === 'fusion' ? 'compose' : 'differentiate';
}
