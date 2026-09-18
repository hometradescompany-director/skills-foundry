import { addRelation } from './hir';
import { semanticAddress } from './symbols';
import type { HIRDocument, SemanticStanding } from './types';

export const HOLNAANATA_SEMANTIC_ENGINEERING_CONTRACT =
  'HolnaanataSemanticEngineering/v0.1' as const;

export type SemanticEngineeringRole =
  | 'context'
  | 'event'
  | 'agency'
  | 'entity'
  | 'identity';

export type SemanticEngineeringVerb =
  | 'conditions'
  | 'enables'
  | 'constrains'
  | 'selects'
  | 'produces'
  | 'transforms'
  | 'recontextualizes'
  | 'embodies'
  | 'persists-as';

export type SemanticTopologyRelation = 'parent' | 'subsidiary' | 'sibling';

export interface SemanticEngineeringEdge {
  id: string;
  fromRef: string;
  fromRole: SemanticEngineeringRole;
  verb: SemanticEngineeringVerb;
  toRef: string;
  toRole: SemanticEngineeringRole;
  /** The attributable event through which this engineering relation is claimed. */
  basisEventRef: string;
  /** HIR provenance-record id supporting this relation. */
  provenanceRef: string;
  standing?: SemanticStanding;
}

export interface SemanticTopologyEdge {
  id: string;
  fromRef: string;
  relation: SemanticTopologyRelation;
  toRef: string;
  basisEventRef: string;
  provenanceRef: string;
  standing?: SemanticStanding;
}

export interface SemanticEngineeringFinding {
  code:
    | 'duplicate-edge-id'
    | 'edge-id-collision'
    | 'unknown-from-ref'
    | 'unknown-to-ref'
    | 'unknown-basis-event'
    | 'unknown-provenance'
    | 'event-role-not-event'
    | 'self-sibling';
  path: string;
  message: string;
}

const allSemanticIds = (doc: HIRDocument): Set<string> =>
  new Set([
    ...doc.identities.map((x) => x.id),
    ...doc.states.map((x) => x.id),
    ...doc.events.map((x) => x.id),
    ...doc.relations.map((x) => x.id),
    ...doc.time.map((x) => x.id),
    ...doc.authority.map((x) => x.id),
    ...doc.observations.map((x) => x.id),
    ...doc.provenance.map((x) => x.id),
    ...doc.uncertainty.map((x) => x.id),
    ...doc.projections.map((x) => x.id),
  ]);

const engineeringRelationType = (
  edge: SemanticEngineeringEdge,
): string =>
  semanticAddress(
    'engineering',
    `${edge.fromRole}-${edge.verb}-${edge.toRole}`,
    '0.1',
  );

const topologyRelationType = (edge: SemanticTopologyEdge): string =>
  semanticAddress('engineering', `topology-${edge.relation}`, '0.1');

export function semanticEngineeringFindings(
  doc: HIRDocument,
  edges: readonly SemanticEngineeringEdge[],
  topology: readonly SemanticTopologyEdge[] = [],
): SemanticEngineeringFinding[] {
  const findings: SemanticEngineeringFinding[] = [];
  const ids = allSemanticIds(doc);
  const eventIds = new Set(doc.events.map((x) => x.id));
  const provenanceIds = new Set(doc.provenance.map((x) => x.id));
  const edgeIds = new Set<string>();

  const inspectCommon = (
    id: string,
    fromRef: string,
    toRef: string,
    basisEventRef: string,
    provenanceRef: string,
    path: string,
  ): void => {
    if (edgeIds.has(id)) {
      findings.push({
        code: 'duplicate-edge-id',
        path,
        message: `Engineering edge id is duplicated: ${id}`,
      });
    }
    edgeIds.add(id);

    if (ids.has(id)) {
      findings.push({
        code: 'edge-id-collision',
        path,
        message: `Engineering edge id collides with an existing HIR semantic id: ${id}`,
      });
    }
    if (!ids.has(fromRef)) {
      findings.push({
        code: 'unknown-from-ref',
        path,
        message: `Unknown engineering source reference: ${fromRef}`,
      });
    }
    if (!ids.has(toRef)) {
      findings.push({
        code: 'unknown-to-ref',
        path,
        message: `Unknown engineering target reference: ${toRef}`,
      });
    }
    if (!eventIds.has(basisEventRef)) {
      findings.push({
        code: 'unknown-basis-event',
        path,
        message: `Engineering relation requires an existing basis event: ${basisEventRef}`,
      });
    }
    if (!provenanceIds.has(provenanceRef)) {
      findings.push({
        code: 'unknown-provenance',
        path,
        message: `Engineering relation requires an existing HIR provenance receipt: ${provenanceRef}`,
      });
    }
  };

  for (const edge of edges) {
    const path = `engineering.${edge.id}`;
    inspectCommon(
      edge.id,
      edge.fromRef,
      edge.toRef,
      edge.basisEventRef,
      edge.provenanceRef,
      path,
    );

    if (edge.fromRole === 'event' && !eventIds.has(edge.fromRef)) {
      findings.push({
        code: 'event-role-not-event',
        path,
        message: `Source role "event" must reference an HIR event: ${edge.fromRef}`,
      });
    }
    if (edge.toRole === 'event' && !eventIds.has(edge.toRef)) {
      findings.push({
        code: 'event-role-not-event',
        path,
        message: `Target role "event" must reference an HIR event: ${edge.toRef}`,
      });
    }
  }

  for (const edge of topology) {
    const path = `topology.${edge.id}`;
    inspectCommon(
      edge.id,
      edge.fromRef,
      edge.toRef,
      edge.basisEventRef,
      edge.provenanceRef,
      path,
    );

    if (edge.relation === 'sibling' && edge.fromRef === edge.toRef) {
      findings.push({
        code: 'self-sibling',
        path,
        message: 'A semantic form cannot be its own sibling.',
      });
    }
  }

  return findings;
}

/**
 * Project semantic-engineering relations into ordinary HIR relation records.
 *
 * This deliberately adds no new HIR record kind and no new HSN tag. HSN already
 * knows how to carry typed relations. The engineering layer is therefore a
 * semantic vocabulary over the existing event/relationship substrate rather
 * than a parallel truth store.
 */
export function appendSemanticEngineering(
  doc: HIRDocument,
  edges: readonly SemanticEngineeringEdge[],
  topology: readonly SemanticTopologyEdge[] = [],
): HIRDocument {
  const findings = semanticEngineeringFindings(doc, edges, topology);
  if (findings.length > 0) {
    throw new Error(
      `Invalid semantic engineering projection: ${findings
        .map((x) => `${x.path}:${x.code}`)
        .join(', ')}`,
    );
  }

  let next = doc;
  for (const edge of edges) {
    next = addRelation(next, {
      id: edge.id,
      from: edge.fromRef,
      type: engineeringRelationType(edge),
      to: edge.toRef,
      standing: edge.standing ?? 'declared',
    });
  }
  for (const edge of topology) {
    next = addRelation(next, {
      id: edge.id,
      from: edge.fromRef,
      type: topologyRelationType(edge),
      to: edge.toRef,
      standing: edge.standing ?? 'declared',
    });
  }
  return next;
}

export interface EventPossibility {
  id: string;
  actorRef: string;
  eventType: string;
  subjectRef?: string;
  tags?: readonly string[];
}

export interface ContextConstraintMatch {
  actorRef?: string;
  eventType?: string;
  subjectRef?: string;
  tag?: string;
}

export interface ContextConstraint {
  id: string;
  contextRef: string;
  /**
   * Feasibility only. "include" / "exclude" never means authority allow/deny.
   * Authority remains a separate HIR/Stewardship concern.
   */
  effect: 'include' | 'exclude';
  match: ContextConstraintMatch;
  basisEventRef: string;
  provenanceRef: string;
}

export interface EliminatedEventPossibility {
  candidateId: string;
  reasons: readonly string[];
}

export interface ReachableEventProjection {
  contract: typeof HOLNAANATA_SEMANTIC_ENGINEERING_CONTRACT;
  contextRefs: readonly string[];
  candidates: readonly EventPossibility[];
  reachable: readonly EventPossibility[];
  eliminated: readonly EliminatedEventPossibility[];
  convergence: 'none-reachable' | 'single-reachable' | 'multiple-reachable';
  authorityGranted: false;
  truthGranted: false;
}

const constraintMatches = (
  candidate: EventPossibility,
  match: ContextConstraintMatch,
): boolean => {
  if (match.actorRef !== undefined && candidate.actorRef !== match.actorRef) return false;
  if (match.eventType !== undefined && candidate.eventType !== match.eventType) return false;
  if (match.subjectRef !== undefined && candidate.subjectRef !== match.subjectRef) return false;
  if (match.tag !== undefined && !(candidate.tags ?? []).includes(match.tag)) return false;
  return true;
};

/**
 * Project the event possibilities still reachable under an explicit context.
 *
 * This is the operational core of context-engineering in v0.1:
 * context changes the modeled event possibility-space. It does not select an
 * event, prove an event will occur, or grant permission to perform one.
 */
export function projectReachableEvents(
  candidates: readonly EventPossibility[],
  constraints: readonly ContextConstraint[],
): ReachableEventProjection {
  const include = constraints.filter((x) => x.effect === 'include');
  const exclude = constraints.filter((x) => x.effect === 'exclude');
  const reachable: EventPossibility[] = [];
  const eliminated: EliminatedEventPossibility[] = [];

  for (const candidate of candidates) {
    const reasons: string[] = [];
    if (include.length > 0 && !include.some((x) => constraintMatches(candidate, x.match))) {
      reasons.push('not-included-by-context');
    }
    const excluding = exclude.filter((x) => constraintMatches(candidate, x.match));
    reasons.push(...excluding.map((x) => `excluded-by:${x.id}`));

    if (reasons.length === 0) reachable.push(candidate);
    else eliminated.push({ candidateId: candidate.id, reasons });
  }

  const convergence =
    reachable.length === 0
      ? 'none-reachable'
      : reachable.length === 1
        ? 'single-reachable'
        : 'multiple-reachable';

  return {
    contract: HOLNAANATA_SEMANTIC_ENGINEERING_CONTRACT,
    contextRefs: [...new Set(constraints.map((x) => x.contextRef))].sort(),
    candidates: [...candidates],
    reachable,
    eliminated,
    convergence,
    authorityGranted: false,
    truthGranted: false,
  };
}

export interface AgencySelectionReceipt {
  contract: typeof HOLNAANATA_SEMANTIC_ENGINEERING_CONTRACT;
  agencyRef: string;
  selectedCandidateId: string;
  contextRefs: readonly string[];
  authorityGranted: false;
  occurrenceClaimed: false;
}

/**
 * Agency selects among currently reachable modeled events.
 *
 * Selection is not authority and is not occurrence. A later attributable event
 * is still required to claim that the selected transition actually happened.
 */
export function selectReachableEvent(
  projection: ReachableEventProjection,
  agencyRef: string,
  candidateId: string,
): AgencySelectionReceipt {
  const selected = projection.reachable.find((x) => x.id === candidateId);
  if (!selected) {
    throw new Error(`Agency cannot select unreachable event possibility: ${candidateId}`);
  }
  if (selected.actorRef !== agencyRef) {
    throw new Error(
      `Agency ${agencyRef} cannot select candidate ${candidateId} owned by actor ${selected.actorRef}`,
    );
  }

  return {
    contract: HOLNAANATA_SEMANTIC_ENGINEERING_CONTRACT,
    agencyRef,
    selectedCandidateId: candidateId,
    contextRefs: projection.contextRefs,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
