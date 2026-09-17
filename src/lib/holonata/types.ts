export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type SemanticStanding =
  | 'observed'
  | 'declared'
  | 'derived'
  | 'hypothesis'
  | 'unknown'
  | 'contradicted'
  | 'absent'
  | 'forbidden';

export interface IdentityRef {
  id: string;
  kind?: string;
  label?: string;
}

export interface StateRecord {
  id: string;
  subject: string;
  phase: 'before' | 'after' | 'snapshot';
  values: Record<string, JsonValue>;
  standing?: SemanticStanding;
}

export interface EventRecord {
  id: string;
  type: string;
  actor?: string;
  subject?: string;
  inputState?: string;
  outputState?: string;
  payload?: Record<string, JsonValue>;
  standing?: SemanticStanding;
}

export interface RelationRecord {
  id: string;
  from: string;
  type: string;
  to: string;
  standing?: SemanticStanding;
}

export interface TemporalAnchor {
  id: string;
  event?: string;
  sequence?: number;
  at?: string;
  validFrom?: string;
  validTo?: string;
  clock?: string;
}

export interface AuthorityEnvelope {
  id: string;
  actor: string;
  capability: string;
  scope?: string;
  effect: 'allow' | 'deny' | 'require';
  source?: string;
  expiresAt?: string;
}

export interface ObservationRecord {
  id: string;
  observer: string;
  target: string;
  channel: string;
  value?: JsonValue;
  standing?: SemanticStanding;
}

export interface ProvenanceReceipt {
  id: string;
  target: string;
  source: string;
  digest?: string;
  locator?: string;
  standing?: SemanticStanding;
}

export interface UncertaintyRecord {
  id: string;
  target: string;
  kind: 'unknown' | 'missing' | 'contradicted' | 'absent' | 'forbidden' | 'estimated';
  note?: string;
  confidence?: number;
}

export interface ProjectionAffordance {
  id: string;
  target: string;
  renderer?: string;
  tone?: string;
  genre?: string;
  audience?: string;
  medium?: string;
}

export interface HIRDocument {
  hir: '0.1';
  id: string;
  identities: IdentityRef[];
  states: StateRecord[];
  events: EventRecord[];
  relations: RelationRecord[];
  time: TemporalAnchor[];
  authority: AuthorityEnvelope[];
  observations: ObservationRecord[];
  provenance: ProvenanceReceipt[];
  uncertainty: UncertaintyRecord[];
  projections: ProjectionAffordance[];
  metadata?: Record<string, JsonValue>;
}

export interface HSNEnvelope {
  hsn: '0.1';
  document: HIRDocument;
}

export interface ValidationIssue {
  code: string;
  path: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  issues: ValidationIssue[];
}
