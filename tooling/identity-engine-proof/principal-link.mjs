/**
 * Offline contract model for PR #94. Inputs are synthetic, unverified records.
 * A resolved link is a data-consistency result, never authentication or authority.
 * No sessions, credentials, recovery material, network, storage or enrollment.
 */
export const CONTRACT = 'FoundryPrincipalLinkProof/v0';

const isRecord = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const hasText = (value) =>
  typeof value === 'string' && value.length > 0 && value.trim() === value;

const result = (standing, principalId = null, tenantId = null) => Object.freeze({
  contract: CONTRACT,
  standing,
  principalId,
  tenantId,
  authenticationGranted: false,
  authorityGranted: false,
  sessionIssued: false,
});

/**
 * Query: { issuer, subject, tenantId }.
 * Principals: { id, tenantId, status: 'active' | 'suspended' | 'closed' }[].
 * Links: { issuer, subject, tenantId, principalId, status: 'active' | 'revoked',
 *          evidenceRef }[].
 *
 * Match exact opaque identifiers. Never resolve an email, alias, display name,
 * role, founder claim or witness statement into a principal. evidenceRef records
 * provenance only; this model cannot establish its authenticity or sufficiency.
 * A future adapter must independently verify the session and binding authority.
 */
export function inspectPrincipalLink(query, principals, links) {
  if (
    !isRecord(query) ||
    !['issuer', 'subject', 'tenantId'].every((key) => hasText(query[key])) ||
    !Array.isArray(principals) ||
    !Array.isArray(links) ||
    !principals.every((principal) =>
      isRecord(principal) &&
      ['id', 'tenantId'].every((key) => hasText(principal[key])) &&
      ['active', 'suspended', 'closed'].includes(principal.status)
    ) ||
    !links.every((link) =>
      isRecord(link) &&
      ['issuer', 'subject', 'tenantId', 'principalId', 'evidenceRef']
        .every((key) => hasText(link[key])) &&
      ['active', 'revoked'].includes(link.status)
    )
  ) {
    return result('invalid-input');
  }

  const matches = links.filter((link) =>
    link.issuer === query.issuer &&
    link.subject === query.subject &&
    link.tenantId === query.tenantId
  );
  if (matches.length === 0) return result('link-absent');
  // Even identical duplicates or active+revoked records need explicit resolution.
  if (matches.length !== 1) return result('link-conflicted');
  const link = matches[0];
  if (link.status !== 'active') return result('link-revoked');

  const owners = principals.filter((principal) =>
    principal.id === link.principalId &&
    principal.tenantId === query.tenantId
  );
  if (owners.length === 0) return result('principal-absent');
  if (owners.length !== 1) return result('principal-conflicted');
  if (owners[0].status !== 'active') return result('principal-inactive');

  return result('link-resolved', owners[0].id, owners[0].tenantId);
}
