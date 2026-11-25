const NAMESPACE = /^[a-z][a-z0-9-]*$/;
const VERSION = /^\d+\.\d+(?:\.\d+)?$/;

export interface NamespaceMount {
  namespace: string;
  version: string;
  ownerRef: string;
  sourceRef: string;
}

export function namespaceFindings(
  mounts: readonly NamespaceMount[],
): string[] {
  const findings: string[] = [];
  const owners = new Map<string, string>();
  const mounted = new Set<string>();

  for (const mount of mounts) {
    const key = `${mount.namespace}@${mount.version}`;
    if (!NAMESPACE.test(mount.namespace)) {
      findings.push(`${key}: invalid namespace`);
    }
    if (!VERSION.test(mount.version)) {
      findings.push(`${key}: invalid namespace version`);
    }
    if (!mount.ownerRef.trim()) {
      findings.push(`${key}: ownerRef is required`);
    }
    if (!mount.sourceRef.trim()) {
      findings.push(`${key}: sourceRef is required`);
    }

    const existingOwner = owners.get(key);
    if (existingOwner && existingOwner !== mount.ownerRef) {
      findings.push(
        `${key}: namespace ownership collision between ${existingOwner} and ${mount.ownerRef}`,
      );
    } else if (mounted.has(key)) {
      findings.push(`duplicate namespace mount: ${key}`);
    } else {
      owners.set(key, mount.ownerRef);
    }
    mounted.add(key);
  }

  return findings;
}
