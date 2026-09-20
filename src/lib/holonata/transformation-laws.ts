import { evaluateFidelity, type FidelityEvaluation } from './fidelity-contract';
import { hysteresisReceipt, type HysteresisReceipt } from './path-dependence';
import {
  HOLNAANATA_FISSION_EVENT_TYPE,
  HOLNAANATA_FUSION_EVENT_TYPE,
} from './holon-transformation';
import type { HIRDocument } from './types';

export const HOLNAANATA_TRANSFORMATION_LAWS_CONTRACT =
  'HolnaanataTransformationLaws/v0.1' as const;

export type TransformationKind = 'fusion' | 'fission';

export interface HolonTransformationShape {
  eventRef: string;
  kind: TransformationKind;
  inputs: readonly string[];
  outputs: readonly string[];
  declaredLoss: readonly string[];
}

export interface TransformationRestorationReceipt {
  contract: typeof HOLNAANATA_TRANSFORMATION_LAWS_CONTRACT;
  forward: HolonTransformationShape;
  reverse: HolonTransformationShape;
  oppositeKinds: boolean;
  boundaryClosed: boolean;
  topologyRestoredExactly: boolean;
  historyEquivalent: false;
  lossless: boolean;
  restorationExact: boolean;
  persistentTopologyLossRefs: readonly string[];
  persistentTopologyGainRefs: readonly string[];
  declaredLoss: readonly string[];
  fidelity: FidelityEvaluation;
  hysteresis: HysteresisReceipt;
  authorityGranted: false;
  occurrenceClaimed: false;
}

const uniqueSorted = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

const stringArray = (value: unknown): string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')
    ? uniqueSorted(value)
    : [];

const stringValue = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value : null;

export function transformationShape(
  doc: HIRDocument,
  eventRef: string,
): HolonTransformationShape {
  const event = doc.events.find((item) => item.id === eventRef);
  if (!event) throw new Error(`unknown transformation event: ${eventRef}`);

  const payload = event.payload ?? {};

  if (event.type === HOLNAANATA_FUSION_EVENT_TYPE) {
    const output = stringValue(payload['outputRef']);
    const inputs = stringArray(payload['sourceRefs']);
    if (!output || inputs.length < 2) {
      throw new Error(`malformed fusion event payload: ${eventRef}`);
    }
    return {
      eventRef,
      kind: 'fusion',
      inputs,
      outputs: [output],
      declaredLoss: stringArray(payload['declaredLoss']),
    };
  }

  if (event.type === HOLNAANATA_FISSION_EVENT_TYPE) {
    const input = stringValue(payload['sourceRef']);
    const outputs = stringArray(payload['outputRef']s);
    if (!input || outputs.length < 2) {
      throw new Error(`malformed fission event payload: ${eventRef}`);
    }
    return {
      eventRef,
      kind: 'fission',
      inputs: [input],
      outputs,
      declaredLoss: stringArray(payload['declaredLoss']),
    };
  }

  throw new Error(
    `event is not a Holoñata fusion/fission transformation: ${eventRef}`,
  );
}

export function transformationLawFindings(
  doc: HIRDocument,
  forwardEventRef: string,
  reverseEventRef: string,
): string[] {
  const findings: string[] = [];
  let forward: HolonTransformationShape;
  let reverse: HolonTransformationShape;

  try {
    forward = transformationShape(doc, forwardEventRef);
  } catch (error) {
    findings.push(error instanceof Error ? error.message : String(error));
    return findings;
  }

  try {
    reverse = transformationShape(doc, reverseEventRef);
  } catch (error) {
    findings.push(error instanceof Error ? error.message : String(error));
    return findings;
  }

  if (forward.kind === reverse.kind) {
    findings.push('reverse transformation must use the opposite transformation kind');
  }

  const reverseEvent = doc.events.find((event) => event.id === reverseEventRef)!;
  const reverseLink = doc.relations.find(
    (relation) =>
      relation.from === reverseEventRef &&
      relation.to === forwardEventRef &&
      relation.type === 'hsl://transformation/reverses-event@1.0',
  );
  if (!reverseLink) {
    findings.push(
      `reverse event ${reverseEvent.id} has no explicit reverses-event relation to ${forwardEventRef}`,
    );
  }

  return findings;
}

/**
 * Evaluate whether an explicit opposite-kind transformation actually restores
 * the original holonic boundary.
 *
 * Same visible topology is weaker than same history. Even exact boundary
 * closure leaves two recorded events in the timeline, so historyEquivalent is
 * always false. Exact restoration additionally requires no declared loss across
 * either transformation.
 */
export function transformationRestorationReceipt(
  doc: HIRDocument,
  forwardEventRef: string,
  reverseEventRef: string,
): TransformationRestorationReceipt {
  const findings = transformationLawFindings(
    doc,
    forwardEventRef,
    reverseEventRef,
  );
  if (findings.length > 0) {
    throw new Error(`Invalid transformation pair: ${findings.join(', ')}`);
  }

  const forward = transformationShape(doc, forwardEventRef);
  const reverse = transformationShape(doc, reverseEventRef);

  const boundaryClosed =
    forward.kind === 'fusion'
      ? reverse.inputs.length === 1 &&
        reverse.inputs[0] === forward.outputs[0]
      : reverse.outputs.length === 1 &&
        reverse.outputs[0] === forward.inputs[0];

  const baseline = uniqueSorted(forward.inputs);
  const restored = uniqueSorted(reverse.outputs);
  const hysteresis = hysteresisReceipt(
    baseline,
    uniqueSorted(forward.outputs),
    restored,
  );

  const topologyRestoredExactly = boundaryClosed && hysteresis.restoredExactly;
  const declaredLoss = uniqueSorted([
    ...forward.declaredLoss,
    ...reverse.declaredLoss,
  ]);
  const lossless = declaredLoss.length === 0;

  const forbiddenInvariants = ['holon-boundary', 'source-identity-set'] as const;
  const permittedLoss = declaredLoss.filter(
    (item) => !forbiddenInvariants.includes(item as (typeof forbiddenInvariants)[number]),
  );

  const fidelity = evaluateFidelity(
    {
      id: `fidelity:${forwardEventRef}:${reverseEventRef}`,
      sourceRefs: [forwardEventRef],
      projectionRef: reverseEventRef,
      requiredInvariants: [...forbiddenInvariants],
      permittedLoss,
      forbiddenLoss: [...forbiddenInvariants],
      provenanceRef: reverseEventRef,
    },
    topologyRestoredExactly
      ? ['holon-boundary', 'source-identity-set']
      : [],
    topologyRestoredExactly
      ? declaredLoss
      : uniqueSorted([
          ...declaredLoss,
          'holon-boundary',
          'source-identity-set',
        ]),
  );

  return {
    contract: HOLNAANATA_TRANSFORMATION_LAWS_CONTRACT,
    forward,
    reverse,
    oppositeKinds: forward.kind !== reverse.kind,
    boundaryClosed,
    topologyRestoredExactly,
    historyEquivalent: false,
    lossless,
    restorationExact:
      topologyRestoredExactly && lossless && fidelity.satisfied,
    persistentTopologyLossRefs: hysteresis.persistentLossIds,
    persistentTopologyGainRefs: hysteresis.persistentGainIds,
    declaredLoss,
    fidelity,
    hysteresis,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
