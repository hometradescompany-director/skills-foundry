---
name: open-world-avatar-author
description: Design an open-world player or entity avatar entry and its bounded personalization. Use when defining avatar identity, presentation choices, configurable traits, or how an avatar adopts a class without fixing a canon.
---

# Open-World Avatar Author

Design the player's or entity's world-facing avatar as a configurable identity, not
as a questionnaire that assigns a permanent essence. This is a Foundry procedure;
the target world remains authoritative for its rules and runtime state.

## Hard rules

- Search the target profile and existing identity, event, relationship, and
  stewardship owners before proposing storage or state transitions. Extend an owner
  before creating another.
- Keep avatar identity separate from a selected appearance, narrative description,
  class reference, culture reference, capability, and generated suggestion. Do not
  infer one from another.
- Personalization is player/entity-directed within explicit world constraints.
  State which fields are selectable, constrained, hidden, or unavailable and who
  has authority to change them.
- Never treat a real-world culture, ancestry, mythology, or archetype as a fixed
  personality, ability, alignment, or class. A content reference is not a person.
- Preserve source, attribution, uncertainty, and transformation for imported or
  generated material. A suggestion is not a chosen fact.
- Record meaningful changes through the target's event mechanism. A current avatar
  view is a projection; edits must not erase its prior history.
- Creating or configuring an avatar does not grant permissions, in-world powers,
  autonomous action, or authority to speak for a source tradition.

## Decision order

1. **Establish the target boundary.** Read its profile. Ask rather than assume when
   identity, authority, persistence, event history, or content rules are unknown.
2. **Locate existing owners.** Reuse the target's identity for stable avatar identity;
   use references to its player/entity, class, source, and world systems. Keep
   preferences with their existing owner where one exists.
3. **Separate the surfaces.** Model stable identity, editable presentation, selected
   world references, and derived display as distinct concepts. Only persist what the
   target explicitly owns.
4. **Offer bounded choices.** Let the player configure appearance, names, pronouns,
   descriptions, visibility, and optional traits where the target permits them.
   Allow a typed unknown or an unselected choice; do not force a default identity.
5. **Validate without essentializing.** Check target rules and technical constraints,
   not cultural stereotypes. Explain any rejected choice and offer valid alternatives
   without silently changing the user's intent.
6. **Record and preview.** Present the complete proposed configuration, its sources,
   visibility, and consequences. Obtain the target-required confirmation before
   committing. Emit an attributable change and derive the current view from its
   history.
7. **Preserve exit paths.** State what can be changed, hidden, detached, or rolled
   back, and what consequences are irreversible or unknown.

## Minimal avatar contract

An avatar creation proposal identifies:

- the stable avatar identity and the player/entity reference that controls it;
- selected and optional presentation fields, each with an authority and visibility;
- references to class, culture, mythology, and world content, never copied source
  definitions;
- constraints and validation outcomes, including typed unknowns;
- source and transformation lineage for derived or imported values;
- the confirmation needed to apply the proposal and the event/history path;
- edit, detach, supersession, and rollback boundaries.

The target chooses its schema, identifier scheme, event names, and persistence. This
contract does not require a new registry or a specific UI.

## Worked example

*Request: "Create an avatar inspired by several folklore traditions, and let the
player customize its appearance and class."*

1. Resolve or create the avatar identity through the target's existing identity owner.
2. Offer player-selected appearance and description fields separately from optional
   references to sourced folklore material.
3. Record each source and any adaptation; leave unavailable or disputed attribution
   visible rather than presenting it as universal tradition.
4. Attach a class by reference after validating target compatibility. Do not derive
   personality, abilities, or authority from cultural inspiration.
5. Preview visibility and consequences, confirm the change, and preserve the prior
   configuration as history or a superseded version.

## Pressure test

- Can a player choose an appearance without being assigned a culture or class?
- Can a tradition reference be removed without destroying avatar identity?
- Can a correction preserve the old choice, its source, and who changed it?
- Does any generated or inferred description appear as player-selected fact?
- Is customization bounded by a named rule owner rather than a hidden model guess?

## Stop conditions

- The target profile leaves authority or identity ownership unknown and the design
  would make a persistent decision. Ask before proceeding.
- A proposed field duplicates another owner's truth instead of referencing it.
- A requested default assigns identity, personality, ability, or authority by
  real-world culture, ancestry, or stereotype.
- The flow cannot distinguish suggestions from player-confirmed choices.
- Changes overwrite history or cannot state their reversal and visibility boundaries.
