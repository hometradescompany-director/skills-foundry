# Foundry validation

```bash
node tooling/validation/run-all.mjs        # everything below, in order
node tooling/validation/validate-structure.mjs
node tooling/doctrine-linter/index.mjs .
node tooling/skill-exporter/index.mjs --all --target generic --dry-run
```

## Structural validation

Per skill: `SKILL.md` present and parseable; frontmatter carrying `name` and
`description` and nothing else; name in lowercase-hyphen form matching the directory;
`agents/openai.yaml` present with `display_name`, `summary` and `artifact_class`;
every referenced path resolving; no empty optional directories; no placeholder files;
under 500 lines; a worked example, a pressure test and stop conditions present; a
catalog sidecar present and valid.

Across the tree: every entry in `.workspace/skills` has an authored counterpart, so
the generated projection cannot quietly become a second source.

## Behaviour fixtures

`fixtures/<skill-name>.json` carries three cases:

| Case | Purpose |
| --- | --- |
| `should_invoke` | A task this skill owns |
| `should_not_own` | A nearby task that belongs to a different artifact, which it names |
| `invariant_challenge` | A request pushing against a core rule, with the expected refusal or reframing |

These are inspectable prose, checked structurally. They document each skill's
boundary and make overlap visible. They deliberately do not run a model: a test that
needs a model to pass is not a cheap test, and this Foundry stays thin.

## Tooling tests

`run-all.mjs` executes the tools against real fixtures rather than assuming they
work:

- the doctrine linter must report errors on `doctrine-linter/fixtures/failing` and
  none on `fixtures/passing`;
- the migration script must reject the bad migration fixture and pass the good one;
- the exporter must produce a stable hash, reject a deliberately broken skill, and
  leave the canonical source byte-identical.
