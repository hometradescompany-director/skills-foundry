# Atlas Message Envelope v1 ownership review

Status: proposed. Review for #91 and #109. No runtime contract or activation is approved by this record.

## Verified boundaries

| Responsibility | Current owner and evidence |
| --- | --- |
| Federation identity, authority decisions, and accepted event custody within the declared seam | [Atlas federation declaration](https://github.com/hometradescompany-director/atlas/blob/a240532f00400312d66e9b90bdf6a6b6be01f833f7a0b8e3cdfe6e7c4960da5924db78c25263f2a7/src/modules/software/federation-repository-declarations.ts) |
| Residence, readiness, local admission, and resident handoffs | [Swarm Home Hub Atlas federation](https://github.com/hometradescompany-director/Swarm-Home-Hub/blob/aab8e3cdfe6e7c4960da5924db78c25263f2a7/docs/ATLAS_FEDERATION.md) and [handshake contract](https://github.com/hometradescompany-director/Swarm-Home-Hub/blob/aab8e3cdfe6e7c4960da5924db78c25263f2a7/docs/FEDERATION_HANDSHAKE_V1.md) |
| Procedure, validation, and packaging for reusable skills | Skills Foundry, as recorded in the Atlas federation declaration |
| Generic message schema and recipient interruption policy | Ownership is open. Existing federation admission covers a declared work or residence boundary. The Atlas quick-message route is a template UI. Neither establishes custody of a generic messaging contract. |

The existing Swarm `atlas-event/v1` and `atlas-swarm-handoff/v1` contracts carry defined federation traffic. Atlas answers a bounded `swarm.residence.enter` authority question. Edge authentication and transport acknowledgment do not imply recipient consent or authorization to interrupt.

## Proposed decision

Confirm Atlas as the owner of the shared envelope vocabulary and integration contract. Keep consent and interruption decisions with the product that serves the recipient and enforces that recipient's policy. This proposes a split for review and grants no new capability or cross-repository access.

Begin with deterministic offline validation over a versioned envelope and explicit policy inputs. Keep the existing HTTP federation contracts intact. CloudEvents is a candidate for metadata conventions. JetStream would introduce broker operations and storage costs. ActivityPub would introduce an additional federation model, and QUIC, WebSocket, and IPC would only change the transport. The offline slice requires no new service, library, or paid infrastructure.

## Acceptance gates

- Bind verified actor and capability evidence to the recipient and message purpose. Independently evaluate recipient consent and quiet-hours policy before any interruption.
- Validate size, priority, and expiry before admission. Scope retry deduplication and replay checks to verified identities. Test bounded state and backpressure with 10,000 repeated liveness messages.
- Preserve distinct accepted, delivered, observed, and acted evidence. Only the owning component may attest its transition. Record typed refusals without exposing private policy or content.
- Review the canonical owner and first recipient policy owner before adding a schema or executable contract. Keep initial verification synthetic and omit network dispatch, deployment, and configuration changes.

Record the owner's decision in #91. Keep that issue open until the implementation has its own reviewed evidence.
