export interface ProjectionReceipt {
  id: string;
  sourceRefs: readonly string[];
  renderedRefs: readonly string[];
  authorityGranted: false;
  canonicalMutation: false;
}

export function projectionFindings(receipt: ProjectionReceipt): string[] {
  if (receipt.authorityGranted !== false || receipt.canonicalMutation !== false) {
    return ['projection crossed canonical boundary'];
  }
  if (!Array.isArray(receipt.sourceRefs) || receipt.sourceRefs.length === 0 ||
    receipt.sourceRefs.some((ref) => typeof ref !== 'string' || ref.trim().length === 0)) {
    return ['projection needs source'];
  }
  return [];
}
