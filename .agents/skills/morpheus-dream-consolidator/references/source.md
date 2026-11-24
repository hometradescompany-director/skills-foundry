# Retained design provenance

- Owner/design source: Cobby's rest/sleep/dream design, recorded 2026-11-17 (Australia/Brisbane).
- Family roadmap: [Endless Technologies family/team roadmap](https://chatgpt.com/library?file_id=libfile_a67ad10b0f488191aad373fe47530de8&account_id=personal).
- Engineering dispatch: [Atlas/Alice daily design v0.2](https://chatgpt.com/library?file_id=libfile_05e08a1565048191b06d93c1f65da633&account_id=personal).
- Implementation authorisation: Cobby's 2026-11-25 request for a Foundry PR using Acedia, Hypnos and Morpheus as three aspects of one agent-bound sleep feature.
- Repository base inspected: hometradescompany-director/skills-foundry at c2f720a8882646b3dd33ff3af76e4c924a5e4405.
- Existing integration evidence: docs/architecture/atlas-memory-suite.md and the existing Atlas Heartbeat, Continuity, Semantic Memory and Memory Witness skills at that base. Their canonical bytes are preserved.

The original documents are design intent. This PR authors portable procedure and a deterministic reference contract from that intent; it does not attribute the design to Copilot's product announcement or claim a deployed sleep service. Acedia, Hypnos and Morpheus are the owner's functional role names.

Shared feature: agent-bound-sleep/v1. In a Foundry source checkout, read docs/architecture/agent-bound-sleep.md and src/lib/agent-sleep/index.mjs for the reference API, limits and required host-adapter obligations. The exported skill is a procedure, not a bundled daemon; the target owns authentication, storage, checkpoint I/O, scheduling and memory promotion.

Facet retained here: morpheus — Isolated replay and review-required learning candidates.
