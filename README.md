# Skills Foundry

A dedicated home for harvesting, authoring, validating, versioning, testing, viewing and exporting reusable agent skills distilled from working systems.

This project was previously **Hub Architecture Creator**, which held a single hand-written architecture skill. That lineage is recorded in `docs/provenance/lineage.md`; nothing was silently discarded.

## Holoñata semantic core

The repository also contains the experimental HIR / HSN / HSL semantic core under `src/lib/holonata/`.

Its generative mechanic is intentionally small and explicit:

`1 -> 2 -> 3 -> many`

with composable operations:

`abstract -> bound -> receive -> incubate -> differentiate -> transform -> project -> recur`

The author-declared lineage mnemonic is:

`• -> ○ -> ◉ -> ☯`

The point represents the first distinguishable one; the circle introduces a holon boundary; the differentiated circle introduces an internal relation or distinction; Taiji represents dynamic complementary transformation and recurrence without a permanent sovereign state. This sequence is recorded as design provenance and a mnemonic, not as a universal historical or physical claim.

The executable contract is `PinataGenerativeMechanic/v0` in `src/lib/holonata/generative-cycle.ts`; the longer rationale lives in `docs/holonata-semantic-core-v0.1.md`.

The current **HOLNAANATA** semantic-engineering pass is implemented in `src/lib/holonata/engineering-dynamics.ts`. It treats context, event, agency, entity and identity as explicit engineering roles over the existing HIR / HSN / HSL substrate, and models parent / subsidiary / sibling topology as attributed HIR relations rather than new serialization primitives. See `docs/holnaanata-semantic-engineering-v0.1.md`.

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
| `.agents/skills/` | The 13 canonical skills — `SKILL.md`, `agents/openai.yaml`, optional references/scripts | Authored |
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

`system-architect` · `registry-designer` · `federation-contract-author` · `event-spine-designer` · `migration-author` · `provenance-guardian` · `witness-integrator` · `epistemic-reviewer` · `module-scaffolder` · `security-reviewer` · `knowledge-capture` · `skill-harvester` · `corpus-extractor`

## Xīuzhēntú extraction seed

The extraction procedure is `.agents/skills/corpus-extractor/`. Its
`CorpusEvidencePacket/v1` seed lives at
`research/xiu-zhen-tu/evidence-packet.v1.json`. This seed transcribes issue #78's
reported targets only: the PDF was not found in this checkout, and no page-level
claim is source-verified. See the
[implementation receipt](research/xiu-zhen-tu/IMPLEMENTATION-RECEIPT.md) before
using or redistributing source-derived material.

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

The GitHub repository exists and receives connector-authored changes. The Lovable project is not configured for automatic GitHub sync; repository existence does not establish synchronisation. Treat reconciliation between these two histories as an explicit, attributed operation; see `roadmap.md`.

## Architectural provenance

The repository carries a dated public architectural provenance and rights-reservation notice covering the Holonata / Codex and Hub directions: [Architectural Developments Notice](docs/provenance/ARCHITECTURAL-DEVELOPMENTS-NOTICE-2026-10-05.md).

## Agent-bound sleep

[Acedia](.agents/skills/acedia-rest-policy/SKILL.md),
[Hypnos](.agents/skills/hypnos-sleep-lifecycle/SKILL.md) and
[Morpheus](.agents/skills/morpheus-dream-consolidator/SKILL.md) are three named
competencies within one [agent-bound sleep contract](docs/architecture/agent-bound-sleep.md).
They cover consented rest policy, checkpointed sleep/wake and isolated dream
candidate consolidation. The deterministic reference model is scoped to one
tenant, agent and cycle; existing hosts own authentication, persistence,
checkpoint I/O, scheduling and accepted-memory promotion. The three authored
skills remain draft until reviewed and activated by a target.

Run the focused reference and packaging checks without installing dependencies:

```sh
node --test tooling/agent-sleep/*.test.mjs
```

## Engineering doctrine

For the shared **POS Systems / “Welcome to the Shit Show”** engineering posture and its application in this repository, see [README.POS.md](README.POS.md).

## Developmental doctrine and Gundam infrastructure

The [Developmental Dignity and Self-Image Patch v0.1](docs/doctrines/developmental-dignity-self-image-patch-v0.1.md) is an additive review proposal, not a canonical root seed or a released skill. The existing [Causality Gundam suite](plugins/causality-gundam/README.md) contains eight bounded skills. They may also be orchestrated as infrastructure checkpoints by consuming hosts; plugin packaging is **optional**, and the host retains activation, evidence validation and permission authority. The plugin directory is therefore not empty; any older directory summary saying so is historical.
