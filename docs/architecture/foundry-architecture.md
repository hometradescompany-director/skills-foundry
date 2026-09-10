# Skills Foundry — architecture

## Constitutional boundary

Three owners, permanently distinct:

| Owner | Owns |
| --- | --- |
| Source systems (Atlas, HTC Hub, …) | Truth. Doctrine, schema, runtime state, governing decisions. |
| Skills Foundry | Reusable procedure *derived* from truth. Provenance, transformation, versioning, validation, distribution. |
| Target projects | Local activation and configuration of a released skill. |

A skill may state: *this skill was derived from Atlas doctrine/code at snapshot X*.

A skill may never state: *therefore this skill defines Atlas's current governing
truth*. Atlas remains authoritative for Atlas doctrine. If the two disagree, Atlas
wins and the skill is superseded.

**Skills Foundry must never become a second Atlas truth store.**

## Artifact classes

Five distinct classes. Collapsing any two of them is an architecture failure.

| Class | Definition | Lives in |
| --- | --- | --- |
| `skill` | Procedural competency loaded by an agent through retrieval. A skill containing a script is still a skill. | `.agents/skills/<name>/` |
| `tooling` | Deterministic executable checking or packaging. Runs without an agent. | `tooling/<name>/` |
| `plugin` | Exposes external tools, data or actions through an actual plugin architecture. | `plugins/<name>/` (currently none) |
| `reference` | Framework- or domain-specific detail attached to a skill. Not independently loadable. | `<skill>/references/` |
| `target profile` | Per-project assumptions a skill reads instead of being forked. | `targets/<name>/` |

A sixth artifact exists but is never authored: the **generated release** in `dist/`
and the **activated projection** in `.workspace/skills/`.

## Source, authored, released, activated

```text
source system  →  evidence  →  harvested competency  →  authored skill
                                                            ↓
                                            validated  →  versioned release  →  target activation
```

Each arrow is a transformation with its own provenance. The four states are
conceptually distinct and must never be conflated:

- **original source** — Atlas code and doctrine, read-only, owned elsewhere;
- **harvested interpretation** — what the Foundry concluded, recorded in `docs/harvests/`;
- **authored skill** — `.agents/skills/<name>/`, the Foundry's canonical artifact;
- **released skill** — `dist/`, generated, hashed, immutable once emitted;
- **activated copy** — `.workspace/skills/`, a projection managed by the platform.

`.workspace/skills/` is **generated and non-authoritative**. Editing a file there is
a defect: the tree is reset from the workspace repo and the edit is discarded.
Authoring happens only in `.agents/skills/`.

## Metadata split

`SKILL.md` frontmatter carries `name` and `description` only — nothing else. Every
Foundry concern (version, lifecycle, provenance, compatibility, dependencies, test
status, release hash, lineage) lives in the catalog sidecar `catalog/<name>.json`.

Rationale: frontmatter is consumed by the agent runtime at retrieval time. Release
metadata is consumed by the Foundry. Mixing them makes skills unportable and
couples target projects to Foundry internals.

## Typed absence

No silent nulls anywhere in Foundry metadata. Every unestablished fact carries one
of these states:

| State | Meaning |
| --- | --- |
| `known` | Established from evidence that is recorded. |
| `unknown` | Known to be unestablished; no claim either way. |
| `not_searched` | No attempt was made. |
| `searched_no_match` | Searched, nothing adequate found. Not proof of non-existence. |
| `inaccessible` | Exists but could not be read from here. |
| `superseded` | Replaced; the predecessor is named, not deleted. |
| `contradictory` | Two sources disagree and the conflict is unreconciled. |
| `provenance_lost` | Existed once; the trail is broken. |

A failed search for provenance is not evidence that provenance never existed.

## Identity → Event → Transformation → Evidence → Outcome

Foundry history is append-only in intent. Supersession is explicit: a superseded
artifact names its successor and the successor names its predecessor. Historical
states are never silently overwritten.

## Thinness

This is a library plus a manufacturing and viewing surface. No backend, no database,
no auth, no CRUD. Markdown already lives in source control; putting it in a table
would create the second truth store this document exists to forbid. The viewer reads
the filesystem at build time and renders it. The intelligence belongs in the skills
and the tooling.
