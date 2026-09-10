# Skills Foundry

A dedicated home for harvesting, authoring, validating, versioning, testing, viewing and exporting reusable agent skills distilled from working systems.

This project was previously **Hub Architecture Creator**, which held a single hand-written architecture skill. That lineage is recorded in `docs/provenance/lineage.md`; nothing was silently discarded.

## The boundary that defines this project

```text
Source system (Atlas, HTC Hub, …)   authoritative for its own doctrine
        │  evidence, never ownership
        ▼
Skills Foundry                      authoritative for reusable procedure
        │  versioned, hashed release
        ▼
Target project                      authoritative for its own activation
```

The Foundry never becomes the source of truth for a system it harvested from, and never activates a skill inside a target on that target's behalf. It produces derived procedure, with the provenance attached.

## What is here

| Directory | Holds | Authored or generated |
| --- | --- | --- |
| `.agents/skills/` | The 12 canonical skills — `SKILL.md`, `agents/openai.yaml`, optional references/scripts | Authored |
| `catalog/` | One JSON sidecar per artifact: provenance, lineage, compatibility, tests, release | Authored |
| `tooling/` | `doctrine-linter`, `skill-exporter`, `validation` | Authored |
| `plugins/` | Deliberately empty — see `plugins/README.md` | Authored |
| `targets/` | Target profiles: atlas, htc-hub, harmony-hub, generic | Authored |
| `docs/` | Architecture, conventions, provenance, harvest records | Authored |
| `releases/` | Immutable exported skill packages | Generated |
| `.workspace/skills/` | Platform activation projection | Generated, not authoritative |
| `src/` | The read-only viewer | Authored |

Catalog metadata lives in sidecars, never in skill frontmatter — frontmatter carries `name` and `description` only, so a skill stays portable to any agent runtime.

## The skills

`system-architect` · `registry-designer` · `federation-contract-author` · `event-spine-designer` · `migration-author` · `provenance-guardian` · `witness-integrator` · `epistemic-reviewer` · `module-scaffolder` · `security-reviewer` · `knowledge-capture` · `skill-harvester`

Three earlier candidates were merged rather than shipped separately: spine-layer-router into `system-architect`, entity-normalizer into `registry-designer`, route-surface-builder into `module-scaffolder`.

## Commands

```sh
npm i
npm run dev            # viewer at http://localhost:8080
npm test               # structural, behavioral, tooling and pressure-test checks
npm run doctrine:lint  # architectural doctrine check over this repository
npm run skill:export -- --skill <name> --target <target>   # write a release package
```

## The viewer

`/` lists every artifact with class, lifecycle, targets, dependencies and test state. `/artifact/<name>` shows full provenance, compatibility and the authored document. It reads the filesystem at build time — no backend, no database, no runtime fetching. It is a projection of the repository, not a second source of truth.

## Typed absence

Missing information is typed, never blank or invented: `unknown`, `not_searched`, `searched_no_match`, `inaccessible`, `superseded`, `contradictory`, `provenance_lost`, `pending_export`. Known lineage gaps are listed in `docs/provenance/lineage.md` and surfaced in the viewer as italicised typed states.

## Repository status

Repo-ready, not yet connected to GitHub. That step is deliberately left to the owner; see `roadmap.md`.
