import { evaluateFidelity, type FidelityEvaluation } from './fidelity-contract';
import {
  semanticEngineeringFindings,
  type SemanticTopologyEdge,
} from './engineering-dynamics';
import { encodeHSN } from './hsn';
import type {
  HIRDocument,
  SemanticStanding,
  TemporalAnchor,
} from './types';

export const HOLNAANATA_REALITY_FORMAT_CONTRACT =
  'HolnaanataRealityFormat/v0.1' as const;

export const HOLNAANATA_REALITY_FORMAT =
  'HOLNAANATA-REALITY/0.1' as const;

export type TimelineTemporalStanding = 'anchored' | 'unanchored';
export type TimelineEvidenceStanding = 'witnessed' | 'unwitnessed';

export interface RealityFormatSpec {
  id: string;
  /**
   * Existing HIR provenance receipt that witnesses why this repository form
   * exists. The form never invents its own authority or occurrence.
   */
  formProvenanceRef: string;
}

export interface RealityTimeCoordinate {
  timeRef: string;
  sequence?: number;
  at?: string;
  validFrom?: string;
  validTo?: string;
  clock?: string;
}

export interface RealityProvenanceTimelineEntry {
  eventRef: string;
  eventType: string;
  actorRef?: string;
  subjectRef?: string;
  inputStateRef?: string;
  outputStateRef?: string;
  standing?: SemanticStanding;
  temporalStanding: TimelineTemporalStanding;
  evidenceStanding: TimelineEvidenceStanding;
  time: readonly RealityTimeCoordinate[];
  provenanceRefs: readonly string[];
  observationRefs: readonly string[];
  uncertaintyRefs: readonly string[];
}

export interface RealityTopologyTimelineEntry {
  topologyEdgeRef: string;
  relation: SemanticTopologyEdge['relation'];
  fromRef: string;
  toRef: string;
  standing?: SemanticStanding;
  basisEventRef: string;
  basisTemporalStanding: TimelineTemporalStanding;
  basisTime: readonly RealityTimeCoordinate[];
  provenanceRef: string;
  authorityInherited: false;
  truthInherited: false;
  ownershipInherited: false;
}

export interface RealityAlignmentEntry {
  eventRef: string;
  timeRefs: readonly string[];
  provenanceRefs: readonly string[];
  topologyEdgeRefs: readonly string[];
}

export interface HolnaanataRealityFormat {
  contract: typeof HOLNAANATA_REALITY_FORMAT_CONTRACT;
  format: typeof HOLNAANATA_REALITY_FORMAT;
  id: string;
  formProvenanceRef: string;

  /**
   * The complete retained semantic source. HSN remains the serializer.
   * The lanes below are repository-native projections over this source.
   */
  source: {
    hirDocumentRef: string;
    hsn: string;
    retained: true;
  };

  provenanceTimeline: readonly RealityProvenanceTimelineEntry[];
  topologyTimeline: readonly RealityTopologyTimelineEntry[];
  alignment: readonly RealityAlignmentEntry[];

  unanchoredEventRefs: readonly string[];
  unwitnessedEventRefs: readonly string[];

  fidelity: FidelityEvaluation;

  topologyIsDerivedProjection: true;
  projectionIsTruthStore: false;
  sourceHistoryRewritten: false;
  authorityGranted: false;
  occurrenceInferred: false;
}

const timeCoordinates = (
  anchors: readonly TemporalAnchor[],
): RealityTimeCoordinate[] =>
  [...anchors]
    .sort((a, b) => {
      const aSeq = a.sequence ?? Number.MAX_SAFE_INTEGER;
      const bSeq = b.sequence ?? Number.MAX_SAFE_INTEGER;
      if (aSeq !== bSeq) return aSeq - bSeq;
      const aAt = a.at ?? a.validFrom ?? '';
      const bAt = b.at ?? b.validFrom ?? '';
      if (aAt !== bAt) return aAt.localeCompare(bAt);
      return a.id.localeCompare(b.id);
    })
    .map((anchor) => ({
      timeRef: anchor.id,
      ...(anchor.sequence !== undefined ? { sequence: anchor.sequence } : {}),
      ...(anchor.at !== undefined ? { at: anchor.at } : {}),
      ...(anchor.validFrom !== undefined ? { validFrom: anchor.validFrom } : {}),
      ...(anchor.validTo !== undefined ? { validTo: anchor.validTo } : {}),
      ...(anchor.clock !== undefined ? { clock: anchor.clock } : {}),
    }));

const temporalSortKey = (
  time: readonly RealityTimeCoordinate[],
  fallbackRef: string,
): readonly [number, string, string] => {
  if (time.length === 0) {
    return [Number.MAX_SAFE_INTEGER, '', fallbackRef];
  }

  const sequence = Math.min(
    ...time
      .map((coordinate) => coordinate.sequence)
      .filter((value): value is number => value !== undefined),
    Number.MAX_SAFE_INTEGER,
  );
  const dates = time
    .flatMap((coordinate) => [coordinate.at, coordinate.validFrom])
    .filter((value): value is string => value !== undefined)
    .sort();

  return [sequence, dates[0] ?? '', fallbackRef];
};

const compareTemporal = (
  a: { ref: string; time: readonly RealityTimeCoordinate[] },
  b: { ref: string; time: readonly RealityTimeCoordinate[] },
): number => {
  const ak = temporalSortKey(a.time, a.ref);
  const bk = temporalSortKey(b.time, b.ref);

  if (ak[0] !== bk[0]) return ak[0] - bk[0];
  if (ak[1] !== bk[1]) return ak[1].localeCompare(bk[1]);
  return ak[2].localeCompare(bk[2]);
};

export function realityFormatFindings(
  doc: HIRDocument,
  topology: readonly SemanticTopologyEdge[],
  spec: RealityFormatSpec,
): string[] {
  const findings: string[] = [];

  if (!spec.id.trim()) findings.push('reality format id is required');
  if (!spec.formProvenanceRef.trim()) {
    findings.push('formProvenanceRef is required');
  }

  const provenanceIds = new Set(doc.provenance.map((receipt) => receipt.id));
  if (
    spec.formProvenanceRef &&
    !provenanceIds.has(spec.formProvenanceRef)
  ) {
    findings.push(
      `unknown form provenance receipt: ${spec.formProvenanceRef}`,
    );
  }

  const engineeringFindings = semanticEngineeringFindings(doc, [], topology);
  findings.push(
    ...engineeringFindings.map(
      (finding) => `${finding.path}:${finding.code}`,
    ),
  );

  return findings;
}

/**
 * Build a repository-native reality form over one retained HIR event field.
 *
 * HSN remains the complete semantic serialization. The provenance and topology
 * timelines are aligned, downstream projections for repository inspection and
 * tooling. They do not become a second truth store and topology inherits no
 * authority, truth standing, or ownership.
 */
export function buildHolnaanataRealityFormat(
  doc: HIRDocument,
  topology: readonly SemanticTopologyEdge[],
  spec: RealityFormatSpec,
): HolnaanataRealityFormat {
  // encodeHSN performs the full HIR validation before anything is projected.
  const hsn = encodeHSN(doc);

  const findings = realityFormatFindings(doc, topology, spec);
  if (findings.length > 0) {
    throw new Error(`Invalid HOLNAANATA reality format: ${findings.join(', ')}`);
  }

  const anchorsByEvent = new Map<string, TemporalAnchor[]>();
  for (const anchor of doc.time) {
    if (!anchor.event) continue;
    const bucket = anchorsByEvent.get(anchor.event) ?? [];
    bucket.push(anchor);
    anchorsByEvent.set(anchor.event, bucket);
  }

  const provenanceByTarget = new Map<string, string[]>();
  for (const receipt of doc.provenance) {
    const bucket = provenanceByTarget.get(receipt.target) ?? [];
    bucket.push(receipt.id);
    provenanceByTarget.set(receipt.target, bucket);
  }

  const observationsByTarget = new Map<string, string[]>();
  for (const observation of doc.observations) {
    const bucket = observationsByTarget.get(observation.target) ?? [];
    bucket.push(observation.id);
    observationsByTarget.set(observation.target, bucket);
  }

  const uncertaintyByTarget = new Map<string, string[]>();
  for (const uncertainty of doc.uncertainty) {
    const bucket = uncertaintyByTarget.get(uncertainty.target) ?? [];
    bucket.push(uncertainty.id);
    uncertaintyByTarget.set(uncertainty.target, bucket);
  }

  const provenanceTimeline = doc.events
    .map((event): RealityProvenanceTimelineEntry => {
      const time = timeCoordinates(anchorsByEvent.get(event.id) ?? []);
      const provenanceRefs = [
        ...(provenanceByTarget.get(event.id) ?? []),
      ].sort();

      return {
        eventRef: event.id,
        eventType: event.type,
        ...(event.actor ? { actorRef: event.actor } : {}),
        ...(event.subject ? { subjectRef: event.subject } : {}),
        ...(event.inputState ? { inputStateRef: event.inputState } : {}),
        ...(event.outputState ? { outputStateRef: event.outputState } : {}),
        ...(event.standing ? { standing: event.standing } : {}),
        temporalStanding: time.length > 0 ? 'anchored' : 'unanchored',
        evidenceStanding:
          provenanceRefs.length > 0 ? 'witnessed' : 'unwitnessed',
        time,
        provenanceRefs,
        observationRefs: [
          ...(observationsByTarget.get(event.id) ?? []),
        ].sort(),
        uncertaintyRefs: [
          ...(uncertaintyByTarget.get(event.id) ?? []),
        ].sort(),
      };
    })
    .sort((a, b) =>
      compareTemporal(
        { ref: a.eventRef, time: a.time },
        { ref: b.eventRef, time: b.time },
      ),
    );

  const eventTime = new Map(
    provenanceTimeline.map((entry) => [entry.eventRef, entry.time]),
  );

  const topologyTimeline = topology
    .map((edge): RealityTopologyTimelineEntry => {
      const basisTime = eventTime.get(edge.basisEventRef) ?? [];
      return {
        topologyEdgeRef: edge.id,
        relation: edge.relation,
        fromRef: edge.fromRef,
        toRef: edge.toRef,
        ...(edge.standing ? { standing: edge.standing } : {}),
        basisEventRef: edge.basisEventRef,
        basisTemporalStanding:
          basisTime.length > 0 ? 'anchored' : 'unanchored',
        basisTime,
        provenanceRef: edge.provenanceRef,
        authorityInherited: false,
        truthInherited: false,
        ownershipInherited: false,
      };
    })
    .sort((a, b) =>
      compareTemporal(
        { ref: a.topologyEdgeRef, time: a.basisTime },
        { ref: b.topologyEdgeRef, time: b.basisTime },
      ),
    );

  const topologyByEvent = new Map<string, string[]>();
  for (const edge of topologyTimeline) {
    const bucket = topologyByEvent.get(edge.basisEventRef) ?? [];
    bucket.push(edge.topologyEdgeRef);
    topologyByEvent.set(edge.basisEventRef, bucket);
  }

  const alignment = provenanceTimeline.map(
    (entry): RealityAlignmentEntry => ({
      eventRef: entry.eventRef,
      timeRefs: entry.time.map((coordinate) => coordinate.timeRef),
      provenanceRefs: entry.provenanceRefs,
      topologyEdgeRefs: [
        ...(topologyByEvent.get(entry.eventRef) ?? []),
      ].sort(),
    }),
  );

  const fidelity = evaluateFidelity(
    {
      id: `${spec.id}:fidelity`,
      sourceRefs: [doc.id],
      projectionRef: spec.id,
      requiredInvariants: [
        'source-hsn-retained',
        'event-identity',
        'temporal-standing-visible',
        'provenance-standing-visible',
        'topology-basis-event-visible',
        'topology-provenance-visible',
        'projection-boundary-explicit',
      ],
      permittedLoss: ['timeline-lanes-omit-non-timeline-record-detail'],
      forbiddenLoss: [
        'source-hsn-retained',
        'event-identity',
        'topology-basis-event-visible',
        'topology-provenance-visible',
        'authority-boundary',
      ],
      provenanceRef: spec.formProvenanceRef,
    },
    [
      'source-hsn-retained',
      'event-identity',
      'temporal-standing-visible',
      'provenance-standing-visible',
      'topology-basis-event-visible',
      'topology-provenance-visible',
      'projection-boundary-explicit',
      'authority-boundary',
    ],
    ['timeline-lanes-omit-non-timeline-record-detail'],
  );

  return {
    contract: HOLNAANATA_REALITY_FORMAT_CONTRACT,
    format: HOLNAANATA_REALITY_FORMAT,
    id: spec.id,
    formProvenanceRef: spec.formProvenanceRef,
    source: {
      hirDocumentRef: doc.id,
      hsn,
      retained: true,
    },
    provenanceTimeline,
    topologyTimeline,
    alignment,
    unanchoredEventRefs: provenanceTimeline
      .filter((entry) => entry.temporalStanding === 'unanchored')
      .map((entry) => entry.eventRef),
    unwitnessedEventRefs: provenanceTimeline
      .filter((entry) => entry.evidenceStanding === 'unwitnessed')
      .map((entry) => entry.eventRef),
    fidelity,
    topologyIsDerivedProjection: true,
    projectionIsTruthStore: false,
    sourceHistoryRewritten: false,
    authorityGranted: false,
    occurrenceInferred: false,
  };
}

/**
 * Human/tool friendly repository rendering.
 *
 * This is an envelope rendering, not a replacement for HSN serialization.
 */
export function renderHolnaanataRealityFormat(
  form: HolnaanataRealityFormat,
): string {
  return `${JSON.stringify(form, null, 2)}\n`;
}
