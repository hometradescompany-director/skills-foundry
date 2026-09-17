import { createHIR, validateHIR } from './hir';
import type { HIRDocument, HSNEnvelope, JsonValue } from './types';

const TAGS = ['I', 'S', 'E', 'R', 'T', 'A', 'O', 'P', 'U', 'X', 'M'] as const;
type Tag = (typeof TAGS)[number];

const canonicalize = (value: JsonValue): JsonValue => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, canonicalize(child)]),
    );
  }
  return value;
};

const stableJson = (value: JsonValue): string => JSON.stringify(canonicalize(value));
const parseJson = <T>(value: string): T => JSON.parse(value) as T;
const sorted = <T extends { id: string }>(items: T[]): T[] => [...items].sort((a, b) => a.id.localeCompare(b.id));

/**
 * HSN v0.1 is deliberately boring underneath the sigil: one tagged record per line,
 * deterministic field ordering, no implicit authority, and complete round-trip back to HIR.
 * Compression experiments may later add aliases/dictionaries without changing HIR semantics.
 */
export const encodeHSN = (doc: HIRDocument): string => {
  const checked = validateHIR(doc);
  if (!checked.ok) throw new Error(`Cannot encode invalid HIR: ${checked.issues.map((x) => `${x.path}:${x.code}`).join(', ')}`);

  const lines: string[] = [`🪅HSN/0.1|${JSON.stringify(doc.id)}`];
  for (const item of sorted(doc.identities)) lines.push(`I|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.states)) lines.push(`S|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.events)) lines.push(`E|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.relations)) lines.push(`R|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.time)) lines.push(`T|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.authority)) lines.push(`A|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.observations)) lines.push(`O|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.provenance)) lines.push(`P|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.uncertainty)) lines.push(`U|${stableJson(item as unknown as JsonValue)}`);
  for (const item of sorted(doc.projections)) lines.push(`X|${stableJson(item as unknown as JsonValue)}`);
  if (doc.metadata) lines.push(`M|${stableJson(doc.metadata as JsonValue)}`);
  return lines.join('\n');
};

export const decodeHSN = (source: string): HSNEnvelope => {
  const lines = source.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const header = lines.shift();
  if (!header?.startsWith('🪅HSN/0.1|')) throw new Error('Unsupported or missing HSN header.');

  const id = parseJson<string>(header.slice('🪅HSN/0.1|'.length));
  let document = createHIR(id);

  for (const line of lines) {
    const separator = line.indexOf('|');
    if (separator < 1) throw new Error(`Malformed HSN record: ${line}`);
    const tag = line.slice(0, separator) as Tag;
    if (!TAGS.includes(tag)) throw new Error(`Unknown HSN tag: ${tag}`);
    const payload = line.slice(separator + 1);

    switch (tag) {
      case 'I': document = { ...document, identities: [...document.identities, parseJson(payload)] }; break;
      case 'S': document = { ...document, states: [...document.states, parseJson(payload)] }; break;
      case 'E': document = { ...document, events: [...document.events, parseJson(payload)] }; break;
      case 'R': document = { ...document, relations: [...document.relations, parseJson(payload)] }; break;
      case 'T': document = { ...document, time: [...document.time, parseJson(payload)] }; break;
      case 'A': document = { ...document, authority: [...document.authority, parseJson(payload)] }; break;
      case 'O': document = { ...document, observations: [...document.observations, parseJson(payload)] }; break;
      case 'P': document = { ...document, provenance: [...document.provenance, parseJson(payload)] }; break;
      case 'U': document = { ...document, uncertainty: [...document.uncertainty, parseJson(payload)] }; break;
      case 'X': document = { ...document, projections: [...document.projections, parseJson(payload)] }; break;
      case 'M': document = { ...document, metadata: parseJson(payload) }; break;
    }
  }

  const checked = validateHIR(document);
  if (!checked.ok) throw new Error(`Decoded HSN violates HIR: ${checked.issues.map((x) => `${x.path}:${x.code}`).join(', ')}`);
  return { hsn: '0.1', document };
};

export const canonicalHSN = (source: string): string => encodeHSN(decodeHSN(source).document);
