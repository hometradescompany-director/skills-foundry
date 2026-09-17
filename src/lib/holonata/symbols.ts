export const HSL_ADDRESS_SCHEME = 'hsl' as const;
export const HSL_CORE_NAMESPACE = 'core' as const;
export const HSL_CORE_VERSION = '0.1' as const;

export type SemanticAddress = `hsl://${string}/${string}@${string}`;
export type SemanticSymbolClass = 'record' | 'standing' | 'operator' | 'projection';

export interface SemanticSymbolDefinition {
  address: SemanticAddress;
  namespace: string;
  name: string;
  version: string;
  class: SemanticSymbolClass;
  definition: string;
  aliases: readonly string[];
}

const SEGMENT = /^[a-z][a-z0-9-]*$/;
const VERSION = /^\d+\.\d+(?:\.\d+)?$/;

export const semanticAddress = (namespace: string, name: string, version: string): SemanticAddress => {
  if (!SEGMENT.test(namespace)) throw new Error(`Invalid HSL namespace: ${namespace}`);
  if (!SEGMENT.test(name)) throw new Error(`Invalid HSL symbol name: ${name}`);
  if (!VERSION.test(version)) throw new Error(`Invalid HSL symbol version: ${version}`);
  return `hsl://${namespace}/${name}@${version}`;
};

const core = (
  name: string,
  symbolClass: SemanticSymbolClass,
  definition: string,
  aliases: readonly string[] = [],
): SemanticSymbolDefinition => ({
  address: semanticAddress(HSL_CORE_NAMESPACE, name, HSL_CORE_VERSION),
  namespace: HSL_CORE_NAMESPACE,
  name,
  version: HSL_CORE_VERSION,
  class: symbolClass,
  definition,
  aliases,
});

/**
 * Stable semantic addresses are HSL's answer to the code-point problem: names
 * refer to meaning independently of a glyph, programming language, database,
 * model provider, or transport. They are not Unicode code points and do not
 * claim to replace Unicode. They provide a versioned semantic address space.
 */
export const HSL_CORE_SYMBOLS: readonly SemanticSymbolDefinition[] = Object.freeze([
  core('identity', 'record', 'A stable semantic identity reference.', ['I']),
  core('state', 'record', 'A semantic state snapshot associated with a subject.', ['S']),
  core('event', 'record', 'A transition or occurrence that may connect before and after state.', ['E']),
  core('relation', 'record', 'A typed edge between semantic records.', ['R']),
  core('time', 'record', 'A temporal anchor or sequence constraint.', ['T']),
  core('authority', 'record', 'An explicit allow, deny, or require envelope.', ['A']),
  core('observation', 'record', 'An observer-attributed observation of a semantic target.', ['O']),
  core('provenance', 'record', 'A receipt that identifies evidence or lineage for a semantic target.', ['P']),
  core('uncertainty', 'record', 'Explicit uncertainty or typed absence attached to a semantic target.', ['U']),
  core('projection', 'projection', 'Presentation affordance kept separate from canonical state.', ['X']),
  core('metadata', 'record', 'Document-level non-semantic metadata.', ['M']),
  core('unknown', 'standing', 'The value is not known.', []),
  core('missing', 'standing', 'A value was expected but is missing.', []),
  core('contradicted', 'standing', 'Available evidence contains an unresolved contradiction.', []),
  core('absent', 'standing', 'The represented thing is explicitly absent.', []),
  core('forbidden', 'standing', 'The represented value or action is explicitly prohibited.', []),
  core('estimated', 'standing', 'The represented value is an estimate rather than an observation.', []),
]);

export interface SemanticSymbolRegistryViolation {
  code: 'duplicate-address' | 'duplicate-alias' | 'address-fields-disagree';
  address: string;
  message: string;
}

export const semanticSymbolRegistryViolations = (
  symbols: readonly SemanticSymbolDefinition[] = HSL_CORE_SYMBOLS,
): SemanticSymbolRegistryViolation[] => {
  const issues: SemanticSymbolRegistryViolation[] = [];
  const addresses = new Set<string>();
  const aliases = new Set<string>();

  for (const symbol of symbols) {
    const expected = semanticAddress(symbol.namespace, symbol.name, symbol.version);
    if (symbol.address !== expected) {
      issues.push({
        code: 'address-fields-disagree',
        address: symbol.address,
        message: `Expected ${expected} from namespace/name/version fields.`,
      });
    }
    if (addresses.has(symbol.address)) {
      issues.push({ code: 'duplicate-address', address: symbol.address, message: 'Semantic address declared more than once.' });
    }
    addresses.add(symbol.address);

    for (const alias of symbol.aliases) {
      const key = `${symbol.namespace}:${alias}`;
      if (aliases.has(key)) {
        issues.push({ code: 'duplicate-alias', address: symbol.address, message: `Alias ${alias} declared more than once in namespace ${symbol.namespace}.` });
      }
      aliases.add(key);
    }
  }
  return issues;
};

export const resolveSemanticSymbol = (
  value: SemanticAddress | string,
  symbols: readonly SemanticSymbolDefinition[] = HSL_CORE_SYMBOLS,
): SemanticSymbolDefinition | undefined =>
  symbols.find((symbol) => symbol.address === value || symbol.aliases.includes(value));
