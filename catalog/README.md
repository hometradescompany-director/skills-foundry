# catalog/

One sidecar per artifact: `catalog/<artifact-name>.json`.

Foundry metadata lives here and **never** in `SKILL.md` frontmatter. Frontmatter is
read by the agent runtime at retrieval time; this is read by the Foundry. Mixing them
couples target projects to Foundry internals and makes skills unportable.

## Fields

| Field | Meaning |
| --- | --- |
| `name` | Matches the artifact directory name exactly |
| `displayName` | Human label, mirrors `agents/openai.yaml` |
| `artifactClass` | `skill` \| `tooling` \| `plugin` |
| `version` | Semantic version of the artifact's content |
| `lifecycleStatus` | `draft` \| `tested` \| `released` \| `superseded` \| `retired` |
| `source` | Where it was harvested from: project, snapshot, paths, harvest date, evidence standing |
| `lineage` | `predecessor`, `supersedes`, `supersededBy` |
| `compatibility` | `targets` it is valid for, and `runtimeRequirements` |
| `dependencies` | Infrastructure or artifacts it cannot run without |
| `tests` | `status` and `lastVerified` |
| `release` | `contentHash` and `generatedArtifact`, both written by the exporter |
| `consumers` | Known activations, with standing |
| `transformationNotes` | What changed between the source material and this artifact |

## Typed absence

Every unestablished value uses a typed state, never `null` and never a guess:

`known` · `unknown` · `not_searched` · `searched_no_match` · `inaccessible` ·
`superseded` · `contradictory` · `provenance_lost`

`release.contentHash` is `pending_export` until `tooling/skill-exporter` runs. The
exporter writes it; nothing else does.

`consumers` is `not_searched` where no activation survey has been performed. That is
not the same as "no consumers".

## Validation

`tooling/validation` checks that every catalog entry has a matching artifact
directory, that every artifact has a catalog entry, that referenced paths resolve,
and that every declared target profile exists.
