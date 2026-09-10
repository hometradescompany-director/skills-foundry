# Plugins

**Currently empty, deliberately.**

A plugin exposes external tools, data or actions through an actual plugin
architecture — a runtime contract another system calls into. A skill that ships a
script is still a skill; wrapping it here to inflate a count would be a fake
artifact and the Foundry does not manufacture those.

## When something belongs here

All of these must hold:

- it exposes a callable surface (tools, resources, actions) to an external host;
- the host discovers it through a declared plugin contract, not by reading markdown;
- it has its own lifecycle and can fail independently of the agent using it;
- removing it removes a capability, not just advice.

## When it does not

- Procedural knowledge an agent reads → `.agents/skills/`.
- A deterministic check or packager the Foundry runs → `tooling/`.
- Framework detail attached to a skill → that skill's `references/`.

## Shape when the first one arrives

```text
plugins/<plugin-name>/
  manifest.json     declared contract, version, exposed surface
  src/              implementation
  README.md         what it exposes and what it depends on
catalog/<plugin-name>.json   artifactClass: "plugin"
```

The catalog and viewer already understand `artifactClass: "plugin"`. Nothing else
needs to change when a real one lands.
