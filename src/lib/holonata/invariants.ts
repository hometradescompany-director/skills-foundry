import { canonicalHSN, decodeHSN, encodeHSN } from './hsn';
import { HSL } from './hsl';
import { HSL_CORE_SYMBOLS, semanticSymbolRegistryViolations } from './symbols';
import { parseHIRDocument } from './schema';
import type { HIRDocument } from './types';

export interface HolonataInvariantFinding {
  code: string;
  message: string;
}

/**
 * Broken Arrow / no-cutscene style invariants for Holoñata.
 * These checks are intentionally pure and deterministic. They model where a
 * representation could fail before it is allowed anywhere near a runtime seam.
 */
export const holonataInvariantFindings = (doc: HIRDocument): HolonataInvariantFinding[] => {
  const findings: HolonataInvariantFinding[] = [];

  let parsed: HIRDocument;
  try {
    parsed = parseHIRDocument(doc);
  } catch (error) {
    return [{ code: 'runtime-schema-reject', message: error instanceof Error ? error.message : String(error) }];
  }

  const encoded = encodeHSN(parsed);
  const decoded = decodeHSN(encoded).document;
  const recanonical = canonicalHSN(encoded);

  if (encodeHSN(decoded) !== encoded) {
    findings.push({ code: 'round-trip-drift', message: 'HIR -> HSN -> HIR -> HSN changed the canonical representation.' });
  }
  if (recanonical !== encoded) {
    findings.push({ code: 'non-canonical-encoding', message: 'Fresh HSN encoding was not canonical.' });
  }

  for (const authority of parsed.authority) {
    if (authority.effect === 'allow' && !authority.source) {
      findings.push({
        code: 'allow-without-source',
        message: `Authority ${authority.id} grants allow without an explicit source.`,
      });
    }
  }

  for (const uncertainty of parsed.uncertainty) {
    if (uncertainty.confidence !== undefined && (uncertainty.confidence < 0 || uncertainty.confidence > 1)) {
      findings.push({ code: 'invalid-confidence', message: `Uncertainty ${uncertainty.id} confidence is outside [0,1].` });
    }
  }

  return findings;
};

export const holonataCoreFindings = (): HolonataInvariantFinding[] =>
  semanticSymbolRegistryViolations(HSL_CORE_SYMBOLS).map((issue) => ({
    code: issue.code,
    message: `${issue.address}: ${issue.message}`,
  }));

/** A minimal valid fixture used by CI/property checks. */
export const holonataInvariantFixture = (): HIRDocument =>
  HSL.transition({
    id: 'broken-arrow-fixture',
    actorId: 'steward',
    actorKind: 'human',
    subjectId: 'artifact',
    subjectKind: 'document',
    eventType: 'artifact.reviewed',
    before: { status: 'draft' },
    after: { status: 'reviewed' },
    capability: 'review_artifact',
    authorityEffect: 'require',
    observerId: 'atlas',
    observationChannel: 'test-fixture',
    provenanceSource: 'fixture://broken-arrow',
    uncertainty: 'unknown',
    uncertaintyNote: 'external publication state not observed',
  });
