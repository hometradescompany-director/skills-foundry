export interface IdentityAlias { value: string; namespace: string; version: string; evidenceRef: string; }
export interface CanonicalIdentity { id: string; kind: string; aliases: readonly IdentityAlias[]; }
export interface IdentityMerge { fromId: string; intoId: string; evidenceRef: string; at: string; }
export interface IdentityAliasScope { namespace: string; version: string; }

export function identityRegistryFindings(identities: readonly CanonicalIdentity[], merges: readonly IdentityMerge[] = []): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();
  const aliases = new Map<string, string>();
  for (const identity of identities) {
    if (!identity.id.trim()) findings.push('identity id must be non-empty');
    if (ids.has(identity.id)) findings.push(`duplicate identity id: ${identity.id}`);
    ids.add(identity.id);
    for (const alias of identity.aliases) {
      const key = `${alias.namespace}:${alias.value}@${alias.version}`;
      const owner = aliases.get(key);
      if (!alias.evidenceRef.trim()) findings.push(`alias ${key} has no evidence`);
      if (owner && owner !== identity.id) findings.push(`alias collision: ${key}`);
      aliases.set(key, identity.id);
    }
  }
  for (const merge of merges) {
    if (!ids.has(merge.fromId) || !ids.has(merge.intoId)) findings.push('merge references unknown identity');
    if (merge.fromId === merge.intoId) findings.push('identity cannot merge into itself');
    if (!merge.evidenceRef.trim()) findings.push('identity merge requires evidence');
  }
  return findings;
}

export function resolveIdentity(
  value: string,
  identities: readonly CanonicalIdentity[],
  scope?: IdentityAliasScope,
): CanonicalIdentity | undefined {
  const direct = identities.find((identity) => identity.id === value);
  if (direct) return direct;
  const matches = identities.filter((identity) =>
    identity.aliases.some(
      (alias) =>
        alias.value === value &&
        (!scope ||
          (alias.namespace === scope.namespace && alias.version === scope.version)),
    ),
  );
  return matches.length === 1 ? matches[0] : undefined;
}
