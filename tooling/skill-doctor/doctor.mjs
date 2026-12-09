import { passport } from "../skill-passport/passport.mjs";
export function doctor(bytes, { required = [], available = [], target, supported = [] } = {}) {
  const p = passport(bytes);
  const issues = [];
  if (!p.observations.frontmatterDelimiters) issues.push("missing-frontmatter");
  for (const f of p.observations.fields) if (!f.present) issues.push("missing-" + f.key);
  for (const id of [...new Set(required)].sort()) if (!available.includes(id)) issues.push("missing-dependency:" + id);
  if (target && !supported.includes(target)) issues.push("target-not-declared:" + target);
  return { schema: "foundry-skill-doctor/v1", sha256: p.sha256, issues, standing: "limited-structural-check", semanticValidation: "not-performed", executionSafety: "not-assessed" };
}
