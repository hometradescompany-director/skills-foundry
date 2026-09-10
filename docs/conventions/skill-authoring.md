# Skill authoring conventions

## Canonical shape

```text
.agents/skills/<skill-name>/
  SKILL.md            required
  agents/openai.yaml  required — human-readable UI metadata
  references/         optional — only when it exists
  scripts/            optional — only when deterministic checking beats prose
  assets/             optional — only when fixed files are needed
```

Create optional folders only when they hold something real. An empty `references/`
is a defect, not a placeholder. No `example.md`, no `TODO.md`, no scaffolding left
behind.

## SKILL.md

Frontmatter carries exactly two keys, in this order:

```yaml
---
name: skill-name
description: What it does, and when it should trigger.
---
```

Any other key is rejected by `tooling/validation`. Foundry metadata belongs in
`catalog/<skill-name>.json`.

- `name`: lowercase, hyphens only, starts with a letter, ends with a letter or digit,
  64 characters maximum, identical to the directory name.
- `description`: carries the triggering information. Retrieval matches against this
  line, so name the situations, not the philosophy.

Body rules:

- imperative instructions — "search first", not "it is advisable to search";
- encode specific non-obvious procedure; generic AI advice is noise;
- comfortably below 500 lines; push framework- and domain-specific detail into
  `references/`;
- no emojis.

## Required content

Every skill covers these, directly or by reference:

1. **Hard rules** — the invariants that are never traded away.
2. **Decision order** — what to try first, second, last.
3. **Dependencies** — declared honestly where the skill needs infrastructure it
   cannot assume. A skill that needs Witness says so.
4. **Worked example** — one concrete case run end to end.
5. **Pressure test** — at least one question that catches a plausible-looking
   wrong answer.
6. **Stop conditions** — when to refuse and report rather than proceed.

## agents/openai.yaml

```yaml
display_name: System Architect
summary: One sentence a person reads in a picker.
category: architecture
artifact_class: skill
```

Keep it human-readable. It is UI metadata, not a second catalog.

## Fixtures

Each skill has `tooling/validation/fixtures/<skill-name>.json` with three cases:

- `should_invoke` — a task this skill owns;
- `should_not_own` — a nearby task belonging to a different skill;
- `invariant_challenge` — a request that pushes against a core rule, plus the
  expected refusal or reframing.

These are inspectable prose, checked structurally. They document the skill's
boundary; they do not run a model.

## Naming

Descriptive and consistent. No `data`, `items`, `misc`, `helper`, `utils2`. A skill
name is a competency, not a topic: `migration-author`, not `migrations`.
