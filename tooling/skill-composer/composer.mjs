import { passport } from "../skill-passport/passport.mjs";
export function composer(entries) {
  if (!Array.isArray(entries) || entries.length > 100) throw new Error("Expected at most 100 entries");
  const byId = new Map();
  for (const e of entries) {
    if (!e || typeof e.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(e.id) || byId.has(e.id)) throw new Error("Invalid or duplicate ID");
    if (!Array.isArray(e.requires) || e.requires.length > 100 || e.requires.some(x => typeof x !== "string")) throw new Error("Invalid dependencies");
    byId.set(e.id, {id:e.id, sha256:passport(e.bytes).sha256, requires:[...new Set(e.requires)].sort()});
  }
  const visiting = new Set(), done = new Set(), ordered = [];
  function visit(id) {
    if (done.has(id)) return;
    if (visiting.has(id)) throw new Error("Dependency cycle: " + id);
    const e = byId.get(id);
    if (!e) throw new Error("Missing dependency: " + id);
    visiting.add(id);
    for (const dep of e.requires) visit(dep);
    visiting.delete(id); done.add(id); ordered.push(e);
  }
  for (const id of [...byId.keys()].sort()) visit(id);
  return {schema:"foundry-skill-composer/v1", entries:ordered, activation:"not-performed"};
}
