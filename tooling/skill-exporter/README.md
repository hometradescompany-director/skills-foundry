# Skill Exporter

Validates, packages and hashes a skill for a specific target profile. Node built-ins
only.

```bash
node tooling/skill-exporter/index.mjs system-architect --target atlas
node tooling/skill-exporter/index.mjs --all --target generic
node tooling/skill-exporter/index.mjs --all --target atlas --dry-run
```

Output: `releases/<skill>/<version>/<target>/` containing a verbatim `skill/` copy
and a `release.json` with the content hash, file manifest, source provenance,
lineage, dependencies and the target's activation rules.

## Order of operations

1. **Validate first.** No package is produced from an invalid skill.
   - `SKILL.md` present, with a parseable frontmatter block;
   - frontmatter carries `name` and `description` and **nothing else**;
   - `name` is lowercase-hyphen and matches the directory;
   - `agents/openai.yaml` present;
   - every `references/`, `scripts/` or `assets/` path mentioned in `SKILL.md`
     resolves — a broken reference rejects the export;
   - no empty optional directories, no placeholder files;
   - catalog sidecar present and valid JSON.
2. **Check compatibility.** The catalog's `compatibility.targets` must include the
   requested target. Not every skill is portable — `witness-integrator` exports for
   `atlas` and is skipped everywhere else, by design, rather than shipped broken.
3. **Check runtime requirements** against the target profile's `infrastructure`.
4. **Hash.** `sha256` over the sorted file list, path and bytes for each file. The
   same input always produces the same hash.
5. **Write.** Only under the output directory. **The canonical source is never
   mutated.**

## Exit codes

`0` all requested exports succeeded or were skipped as incompatible ·
`1` at least one skill was rejected as invalid · `2` bad usage.

An incompatible skill is *skipped*, not failed: incompatibility is a correct answer.
An invalid skill is *rejected*.
