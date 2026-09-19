import {
  addEvent,
  addIdentity,
  addProvenance,
  addRelation,
  addTime,
  validateHIR,
} from './hir';
import { semanticAddress } from './symbols';
import type {
  EventRecord,
  HIRDocument,
  IdentityRef,
  RelationRecord,
  SemanticStanding,
} from './types';

export const HOLNAANATA_HOLON_TRANSFORMATION_CONTRACT =
  'HolnaanataHolonTransformation/v1.0' as const;

export const HOLNAANATA_FUSION_EVENT_TYPE = 'holon.fused' as const;
export const HOLNAANATA_FISSION_EVENT_TYPE = 'holon.fissioned' as const;

export type HolonIdentityTargetMode = 'create' | 'reuse';

export interface HolonIdentityTarget {
  identity: IdentityRef;
  mode: HolonIdentityTargetMode;
}

interface TransformationBaseSpec {
  id: string;
  actorRef?: string;
  at: string;
  standing: SemanticStanding;
  provenanceId: string;
  provenanceSource: string;
  declaredLoss: readonly string[];
  reversesEventRef?: string;
}

export interface HolonFusionSpec extends TransformationBaseSpec {
  sourceRefs: readonly string[];
  output: HolonIdentityTarget;
}

export interface HolonFissionSpec extends TransformationBaseSpec {
  sourceRef: string;
  outputs: readonly HolonIdentityTarget[];
}

export interface HolonFusionReceipt {
  contract: typeof HOLNAANATA_HOLON_TRANSFORMATION_CONTRACT;
  operation: 'fusion';
  document: HIRDocument;
  event: EventRecord;
  sourceRefs: readonly string[];
  outputRef: string;
  outputCreated: boolean;
  lineageRelationRefs: readonly string[];
  reverseRelationRef: string | null;
  declaredLoss: readonly string[];
  sourceIdentitiesPreserved: true;
  stateSynthesized: false;
  capabilityInherited: false;
  authorityInherited: false;
  ownershipInherited: false;
  truthInherited: false;
  authorityGranted: false;
  externalExecutionClaimed: false;
}

export interface HolonFissionReceipt {
  contract: typeof HOLNAANATA_HOLON_TRANSFORMATION_CONTRACT;
  operation: 'fission';
  document: HIRDocument;
  event: EventRecord;
  sourceRef: string;
  outputRefs: readonly string[];
  createdOutputRefs: readonly string[];
  reusedOutputRefs: readonly string[];
  lineageRelationRefs: readonly string[];
  reverseRelationRef: string | null;
  declaredLoss: readonly string[];
  sourceIdentityPreserved: true;
  statePartitioned: false;
  capabilityInherited: false;
  authorityInherited: false;
  ownershipInherited: false;
  truthInherited: false;
  authorityGranted: false;
  externalExecutionClaimed: false;
}

const semanticIds = (doc: HIRDocument): Set<string> =>
  new Set([
    ...doc.identities.map((item) => item.id),
    ...doc.states.map((item) => item.id),
    ...doc.events.map((item) => item.id),
    ...doc.relations.map((item) => item.id),
    ...doc.time.map((item) => item.id),
    ...doc.authority.map((item) => item.id),
    ...doc.observations.map((item) => item.id),
    ...doc.provenance.map((item) => item.id),
    ...doc.uncertainty.map((item) => item.id),
    ...doc.projections.map((item) => item.id),
  ]);

const identityById = (doc: HIRDocument): Map<string, IdentityRef> =>
  new Map(doc.identities.map((identity) => [identity.id, identity]));

const canonicalStrings = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

const fusionRelationId = (eventId: string, index: number): string =>
  `${eventId}:fusion-source:${index + 1}`;

const fissionRelationId = (eventId: string, index: number): string =>
  `${eventId}:fission-output:${index + 1}`;

const reverseRelationId = (eventId: string): string =>
  `${eventId}:reverses`;

const timeAnchorId = (eventId: string): string => `${eventId}:time`;

const fusionRelationType = (): string =>
  semanticAddress('transformation', 'fusion-source', '1.0');

const fissionRelationType = (): string =>
  semanticAddress('transformation', 'fission-output', '1.0');

const reverseRelationType = (): string =>
  semanticAddress('transformation', 'reverses-event', '1.0');

const declaredLossFindings = (declaredLoss: readonly string[]): string[] => {
  const findings: string[] = [];
  const seen = new Set<string>();

  for (const item of declaredLoss) {
    if (!item.trim()) findings.push('declaredLoss entries must be non-empty');
    if (seen.has(item)) findings.push(`duplicate declaredLoss entry: ${item}`);
    seen.add(item);
  }

  return findings;
};

const targetFindings = (
  doc: HIRDocument,
  target: HolonIdentityTarget,
  owner: string,
): string[] => {
  const findings: string[] = [];
  const identities = identityById(doc);
  const existing = identities.get(target.identity.id);

  if (!target.identity.id.trim()) {
    findings.push(`${owner}: identity id is required`);
    return findings;
  }

  if (target.mode !== 'create' && target.mode !== 'reuse') {
    findings.push(`${owner}: unknown target mode ${String(target.mode)}`);
    return findings;
  }

  if (target.mode === 'create' && semanticIds(doc).has(target.identity.id)) {
    findings.push(
      `${owner}: create target id already exists: ${target.identity.id}`,
    );
  }

  if (target.mode === 'reuse' && !existing) {
    findings.push(
      `${owner}: reuse target must reference an existing identity: ${target.identity.id}`,
    );
  }

  if (target.mode === 'reuse' && existing) {
    if (
      target.identity.kind !== undefined &&
      target.identity.kind !== existing.kind
    ) {
      findings.push(
        `${owner}: reuse target kind conflicts with existing identity ${target.identity.id}`,
      );
    }
    if (
      target.identity.label !== undefined &&
      target.identity.label !== existing.label
    ) {
      findings.push(
        `${owner}: reuse target label conflicts with existing identity ${target.identity.id}`,
      );
    }
  }

  return findings;
};

const newIdFindings = (
  doc: HIRDocument,
  entries: readonly { owner: string; id: string }[],
): string[] => {
  const findings: string[] = [];
  const existing = semanticIds(doc);
  const seen = new Map<string, string>();

  for (const entry of entries) {
    if (!entry.id.trim()) {
      findings.push(`${entry.owner}: semantic id is required`);
      continue;
    }
    if (existing.has(entry.id)) {
      findings.push(`${entry.owner}: semantic id already exists: ${entry.id}`);
    }
    const previous = seen.get(entry.id);
    if (previous) {
      findings.push(
        `${entry.owner}: semantic id collides with ${previous}: ${entry.id}`,
      );
    } else {
      seen.set(entry.id, entry.owner);
    }
  }

  return findings;
};

const baseFindings = (
  doc: HIRDocument,
  spec: TransformationBaseSpec,
  expectedReverseType: string,
): string[] => {
  const findings: string[] = [];

  if (!spec.id.trim()) findings.push('transformation event id is required');
  if (!spec.provenanceId.trim()) findings.push('provenanceId is required');
  if (!spec.provenanceSource.trim()) findings.push('provenanceSource is required');
  if (!spec.at || !Number.isFinite(Date.parse(spec.at))) {
    findings.push('transformation at must be a valid timestamp');
  }

  if (
    spec.actorRef &&
    !doc.identities.some((identity) => identity.id === spec.actorRef)
  ) {
    findings.push(`unknown actor identity: ${spec.actorRef}`);
  }

  findings.push(...declaredLossFindings(spec.declaredLoss));

  if (spec.reversesEventRef) {
    const reverse = doc.events.find(
      (event) => event.id === spec.reversesEventRef,
    );
    if (!reverse) {
      findings.push(
        `reversesEventRef does not reference an existing event: ${spec.reversesEventRef}`,
      );
    } else if (reverse.type !== expectedReverseType) {
      findings.push(
        `reversesEventRef must reference ${expectedReverseType}, found ${reverse.type}`,
      );
    }
  }

  return findings;
};

const appendCommonRecords = (
  doc: HIRDocument,
  event: EventRecord,
  at: string,
  provenanceId: string,
  provenanceSource: string,
  standing: SemanticStanding,
  reverseEventRef: string | undefined,
): {
  document: HIRDocument;
  reverseRelationRef: string | null;
} => {
  let next = addEvent(doc, event);

  next = addTime(next, {
    id: timeAnchorId(event.id),
    event: event.id,
    at: new Date(Date.parse(at)).toISOString(),
  });

  next = addProvenance(next, {
    id: provenanceId,
    target: event.id,
    source: provenanceSource,
    standing,
  });

  let reverseRelationRef: string | null = null;
  if (reverseEventRef) {
    reverseRelationRef = reverseRelationId(event.id);
    next = addRelation(next, {
      id: reverseRelationRef,
      from: event.id,
      type: reverseRelationType(),
      to: reverseEventRef,
      standing,
    });
  }

  return { document: next, reverseRelationRef };
};

const materializeTarget = (
  doc: HIRDocument,
  target: HolonIdentityTarget,
): HIRDocument =>
  target.mode === 'create' ? addIdentity(doc, target.identity) : doc;

const resolvedIdentity = (
  doc: HIRDocument,
  target: HolonIdentityTarget,
): IdentityRef =>
  target.mode === 'create'
    ? target.identity
    : doc.identities.find((identity) => identity.id === target.identity.id)!;

/**
 * Record a many -> one holonic topology transformation.
 *
 * Fusion is deliberately distinct from identity merge. The source identities
 * remain distinct and addressable; the output is a composite identity related
 * to them by attributable lineage edges. State, capability, authority,
 * ownership and truth standing do not transfer implicitly.
 */
export function holonFusionFindings(
  doc: HIRDocument,
  spec: HolonFusionSpec,
): string[] {
  const findings = baseFindings(
    doc,
    spec,
    HOLNAANATA_FISSION_EVENT_TYPE,
  );
  const identities = identityById(doc);

  if (spec.sourceRefs.length < 2) {
    findings.push('fusion requires at least two source identities');
  }

  const sourceSet = new Set<string>();
  for (const sourceRef of spec.sourceRefs) {
    if (!sourceRef.trim()) findings.push('fusion source identity cannot be empty');
    if (sourceSet.has(sourceRef)) {
      findings.push(`duplicate fusion source identity: ${sourceRef}`);
    }
    sourceSet.add(sourceRef);
    if (!identities.has(sourceRef)) {
      findings.push(`unknown fusion source identity: ${sourceRef}`);
    }
  }

  findings.push(...targetFindings(doc, spec.output, 'fusion output'));

  if (sourceSet.has(spec.output.identity.id)) {
    findings.push(
      'fusion output must be distinct from every source identity; use identity merge for canonicalisation',
    );
  }

  const relationIds = spec.sourceRefs.map((_, index) =>
    fusionRelationId(spec.id, index),
  );
  const newIds = [
    { owner: 'fusion event', id: spec.id },
    { owner: 'fusion time anchor', id: timeAnchorId(spec.id) },
    { owner: 'fusion provenance', id: spec.provenanceId },
    ...relationIds.map((id, index) => ({
      owner: `fusion lineage relation ${index + 1}`,
      id,
    })),
    ...(spec.reversesEventRef
      ? [{ owner: 'fusion reverse relation', id: reverseRelationId(spec.id) }]
      : []),
    ...(spec.output.mode === 'create'
      ? [{ owner: 'fusion output identity', id: spec.output.identity.id }]
      : []),
  ];

  findings.push(...newIdFindings(doc, newIds));
  return findings;
}

export function recordHolonFusion(
  doc: HIRDocument,
  spec: HolonFusionSpec,
): HolonFusionReceipt {
  const findings = holonFusionFindings(doc, spec);
  if (findings.length > 0) {
    throw new Error(`Invalid holon fusion: ${findings.join(', ')}`);
  }

  const sourceRefs = canonicalStrings(spec.sourceRefs);
  const declaredLoss = canonicalStrings(spec.declaredLoss);
  let next = materializeTarget(doc, spec.output);
  const output = resolvedIdentity(next, spec.output);

  const event: EventRecord = {
    id: spec.id,
    type: HOLNAANATA_FUSION_EVENT_TYPE,
    ...(spec.actorRef ? { actor: spec.actorRef } : {}),
    subject: output.id,
    payload: {
      operation: 'fusion',
      sourceRefs,
      outputRef: output.id,
      outputMode: spec.output.mode,
      declaredLoss,
      sourceIdentitiesPreserved: true,
      stateSynthesized: false,
      capabilityInherited: false,
      authorityInherited: false,
      ownershipInherited: false,
      truthInherited: false,
    },
    standing: spec.standing,
  };

  const common = appendCommonRecords(
    next,
    event,
    spec.at,
    spec.provenanceId,
    spec.provenanceSource,
    spec.standing,
    spec.reversesEventRef,
  );
  next = common.document;

  const lineageRelationRefs: string[] = [];
  sourceRefs.forEach((sourceRef, index) => {
    const id = fusionRelationId(spec.id, index);
    const relation: RelationRecord = {
      id,
      from: sourceRef,
      type: fusionRelationType(),
      to: output.id,
      standing: spec.standing,
    };
    next = addRelation(next, relation);
    lineageRelationRefs.push(id);
  });

  const validation = validateHIR(next);
  if (!validation.ok) {
    throw new Error(
      `Holon fusion produced invalid HIR: ${validation.issues
        .map((issue) => `${issue.path}:${issue.code}`)
        .join(', ')}`,
    );
  }

  return {
    contract: HOLNAANATA_HOLON_TRANSFORMATION_CONTRACT,
    operation: 'fusion',
    document: next,
    event,
    sourceRefs,
    outputRef: output.id,
    outputCreated: spec.output.mode === 'create',
    lineageRelationRefs,
    reverseRelationRef: common.reverseRelationRef,
    declaredLoss,
    sourceIdentitiesPreserved: true,
    stateSynthesized: false,
    capabilityInherited: false,
    authorityInherited: false,
    ownershipInherited: false,
    truthInherited: false,
    authorityGranted: false,
    externalExecutionClaimed: false,
  };
}

/**
 * Record a one -> many holonic topology transformation.
 *
 * Fission preserves the source identity as lineage and creates or explicitly
 * reuses distinct output identities. It never partitions state or propagates
 * authority/capability/ownership by implication. Reusing earlier identities is
 * what makes a declared reverse path possible without deleting history.
 */
export function holonFissionFindings(
  doc: HIRDocument,
  spec: HolonFissionSpec,
): string[] {
  const findings = baseFindings(
    doc,
    spec,
    HOLNAANATA_FUSION_EVENT_TYPE,
  );
  const identities = identityById(doc);

  if (!identities.has(spec.sourceRef)) {
    findings.push(`unknown fission source identity: ${spec.sourceRef}`);
  }

  if (spec.outputs.length < 2) {
    findings.push('fission requires at least two output identities');
  }

  const outputIds = new Set<string>();
  spec.outputs.forEach((target, index) => {
    findings.push(
      ...targetFindings(doc, target, `fission output ${index + 1}`),
    );
    if (outputIds.has(target.identity.id)) {
      findings.push(`duplicate fission output identity: ${target.identity.id}`);
    }
    outputIds.add(target.identity.id);
  });

  if (outputIds.has(spec.sourceRef)) {
    findings.push('fission source cannot also be one of its output identities');
  }

  const relationIds = spec.outputs.map((_, index) =>
    fissionRelationId(spec.id, index),
  );
  const createdTargets = spec.outputs.filter((target) => target.mode === 'create');
  const newIds = [
    { owner: 'fission event', id: spec.id },
    { owner: 'fission time anchor', id: timeAnchorId(spec.id) },
    { owner: 'fission provenance', id: spec.provenanceId },
    ...relationIds.map((id, index) => ({
      owner: `fission lineage relation ${index + 1}`,
      id,
    })),
    ...(spec.reversesEventRef
      ? [{ owner: 'fission reverse relation', id: reverseRelationId(spec.id) }]
      : []),
    ...createdTargets.map((target, index) => ({
      owner: `fission created output identity ${index + 1}`,
      id: target.identity.id,
    })),
  ];

  findings.push(...newIdFindings(doc, newIds));
  return findings;
}

export function recordHolonFission(
  doc: HIRDocument,
  spec: HolonFissionSpec,
): HolonFissionReceipt {
  const findings = holonFissionFindings(doc, spec);
  if (findings.length > 0) {
    throw new Error(`Invalid holon fission: ${findings.join(', ')}`);
  }

  const orderedTargets = [...spec.outputs].sort((left, right) =>
    left.identity.id.localeCompare(right.identity.id),
  );
  const declaredLoss = canonicalStrings(spec.declaredLoss);
  let next = doc;

  for (const target of orderedTargets) {
    next = materializeTarget(next, target);
  }

  const outputs = orderedTargets.map((target) =>
    resolvedIdentity(next, target),
  );
  const outputRefs = outputs.map((identity) => identity.id);

  const event: EventRecord = {
    id: spec.id,
    type: HOLNAANATA_FISSION_EVENT_TYPE,
    ...(spec.actorRef ? { actor: spec.actorRef } : {}),
    subject: spec.sourceRef,
    payload: {
      operation: 'fission',
      sourceRef: spec.sourceRef,
      outputRefs,
      outputModes: orderedTargets.map((target) => target.mode),
      declaredLoss,
      sourceIdentityPreserved: true,
      statePartitioned: false,
      capabilityInherited: false,
      authorityInherited: false,
      ownershipInherited: false,
      truthInherited: false,
    },
    standing: spec.standing,
  };

  const common = appendCommonRecords(
    next,
    event,
    spec.at,
    spec.provenanceId,
    spec.provenanceSource,
    spec.standing,
    spec.reversesEventRef,
  );
  next = common.document;

  const lineageRelationRefs: string[] = [];
  outputs.forEach((output, index) => {
    const id = fissionRelationId(spec.id, index);
    next = addRelation(next, {
      id,
      from: spec.sourceRef,
      type: fissionRelationType(),
      to: output.id,
      standing: spec.standing,
    });
    lineageRelationRefs.push(id);
  });

  const validation = validateHIR(next);
  if (!validation.ok) {
    throw new Error(
      `Holon fission produced invalid HIR: ${validation.issues
        .map((issue) => `${issue.path}:${issue.code}`)
        .join(', ')}`,
    );
  }

  const createdOutputRefs = orderedTargets
    .filter((target) => target.mode === 'create')
    .map((target) => target.identity.id);
  const reusedOutputRefs = orderedTargets
    .filter((target) => target.mode === 'reuse')
    .map((target) => target.identity.id);

  return {
    contract: HOLNAANATA_HOLON_TRANSFORMATION_CONTRACT,
    operation: 'fission',
    document: next,
    event,
    sourceRef: spec.sourceRef,
    outputRefs,
    createdOutputRefs,
    reusedOutputRefs,
    lineageRelationRefs,
    reverseRelationRef: common.reverseRelationRef,
    declaredLoss,
    sourceIdentityPreserved: true,
    statePartitioned: false,
    capabilityInherited: false,
    authorityInherited: false,
    ownershipInherited: false,
    truthInherited: false,
    authorityGranted: false,
    externalExecutionClaimed: false,
  };
}
