export const SPOTLIGHT_PROJECTION_CONTRACT = 'SingleFocusDualProjection/v0' as const;

export type ProjectionFaceKind = 'canonical' | 'spotlight';

export interface ProjectionFace {
  projectionId: string;
  canonicalId: string;
  kind: ProjectionFaceKind;
  spotlight: boolean;
}

export interface SpotlightProjectionFrame {
  contract: typeof SPOTLIGHT_PROJECTION_CONTRACT;
  frameId: string;
  canonicalIds: readonly string[];
  spotlightId: string;
  axis: readonly ProjectionFace[];
  authorityGranted: false;
  sovereigntyGranted: false;
}

export interface ProjectedCell {
  row: ProjectionFace;
  column: ProjectionFace;
  canonicalRowId: string;
  canonicalColumnId: string;
}

export interface ProjectionMultiplicity {
  canonicalRowId: string;
  canonicalColumnId: string;
  projectedCount: number;
}

const assertCanonicalSet = (canonicalIds: readonly string[], spotlightId: string): void => {
  if (canonicalIds.length === 0) throw new Error('Spotlight projection requires at least one canonical holon.');
  if (new Set(canonicalIds).size !== canonicalIds.length) {
    throw new Error('Canonical holon ids must be unique before projection.');
  }
  if (!canonicalIds.includes(spotlightId)) {
    throw new Error(`Spotlight holon ${spotlightId} is not present in the canonical set.`);
  }
};

/**
 * Project one canonical holon into two visible purposes for one frame.
 *
 * This is a projection rule, not a sovereignty rule. The duplicated face keeps
 * the same canonical identity and grants no authority. Any canonical holon may
 * hold the spotlight on a later frame, but exactly one does so within a frame.
 */
export function projectSpotlightAxis(
  canonicalIds: readonly string[],
  spotlightId: string,
): ProjectionFace[] {
  assertCanonicalSet(canonicalIds, spotlightId);
  return canonicalIds.flatMap((canonicalId) => {
    const canonicalFace: ProjectionFace = {
      projectionId: canonicalId,
      canonicalId,
      kind: 'canonical',
      spotlight: canonicalId === spotlightId,
    };
    if (canonicalId !== spotlightId) return [canonicalFace];
    return [
      canonicalFace,
      {
        projectionId: `${canonicalId}#spotlight`,
        canonicalId,
        kind: 'spotlight',
        spotlight: true,
      },
    ];
  });
}

export function createSpotlightProjectionFrame(
  frameId: string,
  canonicalIds: readonly string[],
  spotlightId: string,
): SpotlightProjectionFrame {
  if (!frameId.trim()) throw new Error('Spotlight projection frameId must be non-empty.');
  return {
    contract: SPOTLIGHT_PROJECTION_CONTRACT,
    frameId,
    canonicalIds: [...canonicalIds],
    spotlightId,
    axis: projectSpotlightAxis(canonicalIds, spotlightId),
    authorityGranted: false,
    sovereigntyGranted: false,
  };
}

/** Cartesian projection of the visible axis. Seven canonical identities become
 * an eight-by-eight visible matrix when one identity carries the second face. */
export function projectSpotlightMatrix(frame: SpotlightProjectionFrame): ProjectedCell[] {
  return frame.axis.flatMap((row) =>
    frame.axis.map((column) => ({
      row,
      column,
      canonicalRowId: row.canonicalId,
      canonicalColumnId: column.canonicalId,
    })),
  );
}

/** Collapse any visible matrix cell back to its canonical identity pair. */
export function collapseProjectedCell(cell: ProjectedCell): readonly [string, string] {
  return [cell.canonicalRowId, cell.canonicalColumnId] as const;
}

/**
 * Count how many visible cells map to each canonical pair. For the 7 -> 8 case:
 * - 36 pairs untouched by the spotlight have multiplicity 1;
 * - 12 pairs touching the spotlight on one axis have multiplicity 2;
 * - the spotlight/self pair has multiplicity 4;
 * giving 36 + 24 + 4 = 64 visible cells over 49 canonical pairs.
 */
export function projectionMultiplicities(frame: SpotlightProjectionFrame): ProjectionMultiplicity[] {
  const counts = new Map<string, ProjectionMultiplicity>();
  for (const cell of projectSpotlightMatrix(frame)) {
    const key = `${cell.canonicalRowId}\u0000${cell.canonicalColumnId}`;
    const current = counts.get(key);
    if (current) {
      current.projectedCount += 1;
    } else {
      counts.set(key, {
        canonicalRowId: cell.canonicalRowId,
        canonicalColumnId: cell.canonicalColumnId,
        projectedCount: 1,
      });
    }
  }
  return [...counts.values()];
}

/**
 * Structural findings for a frame. This is deliberately small and strict:
 * exactly one canonical identity has two faces; everyone else has one.
 */
export function spotlightProjectionFindings(frame: SpotlightProjectionFrame): string[] {
  const findings: string[] = [];
  const faceCounts = new Map<string, number>();
  for (const face of frame.axis) {
    faceCounts.set(face.canonicalId, (faceCounts.get(face.canonicalId) ?? 0) + 1);
  }

  for (const canonicalId of frame.canonicalIds) {
    const expected = canonicalId === frame.spotlightId ? 2 : 1;
    const observed = faceCounts.get(canonicalId) ?? 0;
    if (observed !== expected) {
      findings.push(`${canonicalId}: expected ${expected} projected face(s), observed ${observed}.`);
    }
  }
  if (frame.authorityGranted !== false) findings.push('Projection must not grant authority.');
  if (frame.sovereigntyGranted !== false) findings.push('Projection must not grant sovereignty.');
  return findings;
}

export const SPOTLIGHT_PROJECTION_INVARIANTS: readonly string[] = [
  'Canonical identity count does not increase when a spotlight face is projected.',
  'Exactly one canonical holon projects as two visible faces within one frame.',
  'Any canonical holon may hold the spotlight in a later frame.',
  'The spotlight is a projection role, not authority, rank, ownership or sovereignty.',
  'Collapsing either spotlight face returns the same canonical identity.',
  'For seven canonical holons, one spotlight projection produces eight visible axis positions and an eight-by-eight visible matrix over the same seven-by-seven canonical relation space.',
];
