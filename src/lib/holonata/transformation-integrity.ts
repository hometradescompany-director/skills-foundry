import {
  HOLNAANATA_FISSION_EVENT_TYPE,
  HOLNAANATA_FUSION_EVENT_TYPE,
} from './holon-transformation';
import {
  transformationShape,
  type HolonTransformationShape,
} from './transformation-laws';
import type { HIRDocument, JsonValue } from './types';

export const HOLNAANATA_TRANSFORMATION_INTEGRITY_CONTRACT =
  'HolnaanataTransformationIntegrity/v0.1' as const;

export interface TransformationIntegrityReceipt {
  contract: typeof HOLNAANATA_TRANSFORMATION_INTEGRITY_CONTRACT;
  eventRef: string;
  kind: HolonTransformationShape['kind'];
  identityRefsKnown: boolean;
  missingIdentityRefs: readonly string[];
  provenancePresent: boolean;
  timeAnchorCount: number;
  timeAnchoredExactlyOnce: boolean;
  expectedLineageEdgeCount: number;
  actualLineageEdgeCount: number;
  lineageComplete: boolean;
  nonInheritanceDeclared: boolean;
  stateBoundaryDeclared: boolean;
  valid: boolean;
}

export interface TransformationFieldIntegrityReceipt {
  contract: typeof HOLNAANATA_TRANSFORMATION_INTEGRITY_CONTRACT;
  eventRefs: readonly string[];
  transformations: readonly TransformationIntegrityReceipt[];
  validCount: number;
  invalidEventRefs: readonly string[];
  allValid: boolean;
  authorityGranted: false;
  occurrenceClaimed: false;
}

const boolFalse = (
  payload: Readonly<Record<string, JsonValue>>,
  key: string,
): boolean => payload[key] === false;

const lineageType = (kind: HolonTransformationShape['kind']): string =>
  kind === 'fusion'
    ? 'hsl://transformation/fusion-source@1.0'
    : 'hsl://transformation/fission-output@1.0';

export function transformationIntegrityReceipt(
  doc: HIRDocument,
  eventRef: string,
): TransformationIntegrityReceipt {
  const shape = transformationShape(doc, eventRef);
  const event = doc.events.find((item) => item.id === eventRef)!;
  const payload = event.payload ?? {};
  const identityIds = new Set(doc.identities.map((identity) => identity.id));
  const identityRefs = [...shape.inputs, ...shape.outputs];
  const missingIdentityRefs = [...new Set(
    identityRefs.filter((ref) => !identityIds.has(ref)),
  )].sort();

  const provenancePresent = doc.provenance.some(
    (receipt) => receipt.target === eventRef,
  );
  const timeAnchorCount = doc.time.filter(
    (anchor) => anchor.event === eventRef && Boolean(anchor.at),
  ).length;

  const expectedLineageEdgeCount =
    shape.kind === 'fusion' ? shape.inputs.length : shape.outputs.length;
  const type = lineageType(shape.kind);
  const actualLineageEdgeCount = doc.relations.filter((relation) => {
    if (relation.type !== type) return false;
    if (shape.kind === 'fusion') {
      return shape.inputs.includes(relation.from) &&
        shape.outputs.includes(relation.to);
    }
    return shape.inputs.includes(relation.from) &&
      shape.outputs.includes(relation.to);
  }).length;

  const nonInheritanceDeclared =
    boolFalse(payload, 'capabilityInherited') &&
    boolFalse(payload, 'authorityInherited') &&
    boolFalse(payload, 'ownershipInherited') &&
    boolFalse(payload, 'truthInherited');

  const stateBoundaryDeclared =
    event.type === HOLNAANATA_FUSION_EVENT_TYPE
      ? boolFalse(payload, 'stateSynthesized')
      : event.type === HOLNAANATA_FISSION_EVENT_TYPE
        ? boolFalse(payload, 'statePartitioned')
        : false;

  const identityRefsKnown = missingIdentityRefs.length === 0;
  const timeAnchoredExactlyOnce = timeAnchorCount === 1;
  const lineageComplete = actualLineageEdgeCount === expectedLineageEdgeCount;
  const valid =
    identityRefsKnown &&
    provenancePresent &&
    timeAnchoredExactlyOnce &&
    lineageComplete &&
    nonInheritanceDeclared &&
    stateBoundaryDeclared;

  return {
    contract: HOLNAANATA_TRANSFORMATION_INTEGRITY_CONTRACT,
    eventRef,
    kind: shape.kind,
    identityRefsKnown,
    missingIdentityRefs,
    provenancePresent,
    timeAnchorCount,
    timeAnchoredExactlyOnce,
    expectedLineageEdgeCount,
    actualLineageEdgeCount,
    lineageComplete,
    nonInheritanceDeclared,
    stateBoundaryDeclared,
    valid,
  };
}

export function transformationFieldIntegrityReceipt(
  doc: HIRDocument,
  eventRefs: readonly string[],
): TransformationFieldIntegrityReceipt {
  const transformations = eventRefs.map((eventRef) =>
    transformationIntegrityReceipt(doc, eventRef),
  );
  const invalidEventRefs = transformations
    .filter((receipt) => !receipt.valid)
    .map((receipt) => receipt.eventRef)
    .sort();

  return {
    contract: HOLNAANATA_TRANSFORMATION_INTEGRITY_CONTRACT,
    eventRefs: [...eventRefs],
    transformations,
    validCount: transformations.length - invalidEventRefs.length,
    invalidEventRefs,
    allValid: invalidEventRefs.length === 0,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
