# Target profiles

A target profile carries the project-specific assumptions a skill needs, so that a
skill is configured per project rather than forked per project.

**Never copy a skill to change a handful of project rules.** Add or extend a profile.

Each profile is `targets/<id>/profile.json` and may declare:

- `architecture` — spine, registry model, event stream, module and contract roots;
- `frameworks` — what the project is built on;
- `infrastructure` — database, RLS, grants, Witness availability;
- `activationRules` — how a skill behaves differently here;
- `boundaries` — who owns truth, what the Foundry's role is;
- `optionalReferences` — skill references that become relevant in this target.

Every field that is not established carries a typed state (`unknown`,
`not_searched`, `searched_no_match`, `inaccessible`) rather than a guess.

`tooling/skill-exporter` reads these to decide whether a skill is compatible with a
target and which references to include in the release package.
