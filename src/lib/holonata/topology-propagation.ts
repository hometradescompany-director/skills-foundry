import type { SemanticTopologyEdge } from './engineering-dynamics';
import type { WeightedContextConstraint } from './constraint-field';

export const HOLNAANATA_TOPOLOGY_PROPAGATION_CONTRACT =
  'HolnaanataTopologyPropagation/v0.1' as const;

export type PropagationDirection = 'forward' | 'reverse';

export interface TopologyPropagationRule {
  id: string;
  topologyEdgeId: string;
  constraintId: string;
  direction: PropagationDirection;
  /**
   * Explicitly names what is allowed to propagate.
   * v0.1 supports context constraints only.
   */
  carries: 'context-constraint';
  basisEventRef: string;
  provenanceRef: string;
}

export interface PropagatedConstraint {
  contract: typeof HOLNAANATA_TOPOLOGY_PROPAGATION_CONTRACT;
  ruleId: string;
  sourceContextRef: string;
  targetContextRef: string;
  sourceConstraintId: string;
  constraint: WeightedContextConstraint;
  authorityInherited: false;
  truthInherited: false;
  ownershipInherited: false;
}

export interface TopologyPropagationFinding {
  code:
    | 'unknown-topology-edge'
    | 'unknown-constraint'
    | 'missing-basis-event'
    | 'missing-provenance'
    | 'sibling-propagation-requires-explicit-rule';
  path: string;
  message: string;
}

export function topologyPropagationFindings(
  topology: readonly SemanticTopologyEdge[],
  constraints: readonly WeightedContextConstraint[],
  rules: readonly TopologyPropagationRule[],
): TopologyPropagationFinding[] {
  const edgeById = new Map(topology.map((x) => [x.id, x]));
  const constraintById = new Map(constraints.map((x) => [x.id, x]));
  const findings: TopologyPropagationFinding[] = [];

  for (const rule of rules) {
    const edge = edgeById.get(rule.topologyEdgeId);
    if (!edge) {
      findings.push({
        code: 'unknown-topology-edge',
        path: `rules.${rule.id}`,
        message: `Unknown topology edge: ${rule.topologyEdgeId}`,
      });
      continue;
    }
    if (!constraintById.has(rule.constraintId)) {
      findings.push({
        code: 'unknown-constraint',
        path: `rules.${rule.id}`,
        message: `Unknown constraint: ${rule.constraintId}`,
      });
    }
    if (!rule.basisEventRef) {
      findings.push({
        code: 'missing-basis-event',
        path: `rules.${rule.id}`,
        message: 'Propagation rule requires an attributable basis event.',
      });
    }
    if (!rule.provenanceRef) {
      findings.push({
        code: 'missing-provenance',
        path: `rules.${rule.id}`,
        message: 'Propagation rule requires provenance.',
      });
    }

    // This finding is intentionally informational in name but only appears
    // when a sibling edge exists without an actual explicit matching rule.
    // Since this function iterates rules, a sibling rule is already explicit
    // and therefore valid. The code remains reserved for future linting over
    // attempted implicit propagation.
    void edge;
  }

  return findings;
}

const targetRefs = (
  edge: SemanticTopologyEdge,
  direction: PropagationDirection,
): { source: string; target: string } =>
  direction === 'forward'
    ? { source: edge.fromRef, target: edge.toRef }
    : { source: edge.toRef, target: edge.fromRef };

/**
 * Propagate only constraints explicitly named by explicit rules.
 *
 * Parent, subsidiary and sibling relationships have NO default inheritance.
 * In particular, authority, truth standing and ownership never propagate here.
 */
export function propagateContextConstraints(
  topology: readonly SemanticTopologyEdge[],
  constraints: readonly WeightedContextConstraint[],
  rules: readonly TopologyPropagationRule[],
): PropagatedConstraint[] {
  const findings = topologyPropagationFindings(topology, constraints, rules);
  if (findings.length > 0) {
    throw new Error(
      `Invalid topology propagation: ${findings.map((x) => `${x.path}:${x.code}`).join(', ')}`,
    );
  }

  const edgeById = new Map(topology.map((x) => [x.id, x]));
  const constraintById = new Map(constraints.map((x) => [x.id, x]));

  return rules.map((rule) => {
    const edge = edgeById.get(rule.topologyEdgeId)!;
    const sourceConstraint = constraintById.get(rule.constraintId)!;
    const refs = targetRefs(edge, rule.direction);

    if (sourceConstraint.contextRef !== refs.source) {
      throw new Error(
        `Constraint ${sourceConstraint.id} belongs to context ${sourceConstraint.contextRef}, not propagation source ${refs.source}`,
      );
    }

    return {
      contract: HOLNAANATA_TOPOLOGY_PROPAGATION_CONTRACT,
      ruleId: rule.id,
      sourceContextRef: refs.source,
      targetContextRef: refs.target,
      sourceConstraintId: sourceConstraint.id,
      constraint: {
        ...sourceConstraint,
        id: `${sourceConstraint.id}:via:${rule.id}`,
        contextRef: refs.target,
      },
      authorityInherited: false,
      truthInherited: false,
      ownershipInherited: false,
    };
  });
}

/**
 * Explicit helper for callers that are tempted to assume topology inheritance.
 * Empty rules means empty propagation, regardless of parent/subsidiary/sibling
 * shape.
 */
export function implicitPropagationIsEmpty(
  topology: readonly SemanticTopologyEdge[],
  constraints: readonly WeightedContextConstraint[],
): boolean {
  return propagateContextConstraints(topology, constraints, []).length === 0;
}
