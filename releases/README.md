# releases/ — generated releases only

Everything under this directory is produced by `tooling/skill-exporter`. Nothing
here is source. Nothing here is edited by hand.

Each release is written to `releases/<skill-name>/<version>/<target>/` and carries a
`release.json` with the content hash, the target profile it was built for, and the
file manifest.

A release is immutable once emitted. Correcting a released skill means authoring a
new version in `.agents/skills/` and exporting again; the previous release is
superseded, not overwritten.

## Tradeoff recorded

The Foundry plan named `dist/` for this role. `dist/` is owned by the Vite build in
this project and is not writable by project tooling, so two different producers
would have shared one output directory — a duplicate-ownership hazard of exactly the
kind the Foundry exists to prevent. Releases therefore live in `releases/`, which
has a single owner: `tooling/skill-exporter`.
