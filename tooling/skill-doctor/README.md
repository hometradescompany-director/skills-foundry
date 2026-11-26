# Skill Doctor

doctor(bytes, {required, available, target, supported}) checks superficial frontmatter and caller-supplied dependency and target declarations. It does not parse YAML or infer dependencies.

Run: `node --test tooling/skill-doctor/doctor.test.mjs`.

Local library prototype; storefront integration and plugin packaging are separate review steps. No private payload access.
