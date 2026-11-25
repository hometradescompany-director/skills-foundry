export interface ImportEnvelope<T> {
  id: string;
  sourceSystem: string;
  sourceRef: string;
  observedAt: string;
  payload: T;
  authorityImported: false;
}

export function importFindings<T>(envelope: ImportEnvelope<T>): string[] {
  if (![envelope.id, envelope.sourceSystem, envelope.sourceRef].every(
    (ref) => typeof ref === 'string' && ref.trim().length > 0,
  )) return ['import source incomplete'];
  if (envelope.authorityImported !== false) return ['imports cannot carry authority'];
  if (!Number.isFinite(Date.parse(envelope.observedAt))) {
    return ['import observation time is invalid'];
  }
  return [];
}
