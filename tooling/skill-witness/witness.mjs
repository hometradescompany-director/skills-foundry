import { passport } from "../skill-passport/passport.mjs";
export function witness(before, after) {
  const a = passport(before), b = passport(after);
  return {schema:"foundry-skill-witness/v1", before:a.sha256, after:b.sha256, changed:a.sha256!==b.sha256, byteDelta:b.byteLength-a.byteLength, standing:"local-byte-comparison", releaseLineage:"not-verified", executionEvidence:"not-provided", authority:"none"};
}
