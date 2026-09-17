export interface SemanticRelationship { id: string; from: string; type: string; to: string; effectiveFrom: string; effectiveTo?: string; evidenceRef: string; supersedesId?: string; }

export function relationshipFindings(edges: readonly SemanticRelationship[]): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();
  for (const edge of edges) {
    if (ids.has(edge.id)) findings.push(`duplicate relationship id: ${edge.id}`);
    if (!edge.from || !edge.to || !edge.type || !edge.evidenceRef) findings.push(`${edge.id}: relationship is incomplete`);
    if (edge.effectiveTo && edge.effectiveTo < edge.effectiveFrom) findings.push(`${edge.id}: invalid effective interval`);
    if (edge.supersedesId && !ids.has(edge.supersedesId)) findings.push(`${edge.id}: superseded relationship must precede successor`);
    ids.add(edge.id);
  }
  return findings;
}

export function activeRelationships(edges: readonly SemanticRelationship[], at: string): SemanticRelationship[] {
  return edges.filter((edge) => edge.effectiveFrom <= at && (!edge.effectiveTo || at < edge.effectiveTo));
}
