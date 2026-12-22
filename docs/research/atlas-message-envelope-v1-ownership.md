# Atlas Message Envelope v1 ownership review

Status: ownership confirmed by the project owner on 26 November 2026 (Brisbane). Review for #91 and #109. The initial delivery scope is offline.

## Verified boundaries

| Responsibility | Current owner and evidence |
| --- | --- |
| Federation identity, authority decisions, and accepted event custody within the declared seam | [Atlas federation declaration](https://github.com/hometradescompany-director/atlas/blob/a240532f00400312d66e9b90bdf6a6b6be01f833/src/modules/software/federation-repository-declarations.ts) |
| Residence, readiness, local admission, and resident handoffs | [Swarm Home Hub Atlas federation](https://github.com/hometradescompany-director/Swarm-Home-Hub/blob/f7a0b8e3cdfe6e7c4960da5924db78c25263f2a7/docs/ATLAS_FEDERATION.md) and [handshake contract](https://github.com/hometradescompany-director/Swarm-Home-Hub/blob/f7a0b8e3cdfe6e7c4960da5924db78c25263f2a7/docs/FEDERATION_HANDSHAKE_V1.md) |
| Procedure, validation, and packaging for reusable skills | Skills Foundry, as recorded in the Atlas federation declaration |
| Generic message schema and recipient interruption policy | The decision below assigns ownership. Existing federation admission covers a declared work or residence boundary. The Atlas quick-message route is a template UI. Neither establishes custody of a generic messaging contract. |

The existing Swarm `atlas-event/v1` and `atlas-swarm-handoff/v1` contracts carry defined federation traffic. Atlas answers a bounded `swarm.residence.enter` authority question. Edge authentication and transport acknowledgment do not imply recipient consent or authorization to interrupt.

## Confirmed decision

Atlas owns the shared envelope vocabulary and integration contract. Swarm Home Hub is the first recipient surface and owns its local consent and interruption policy. The shared contract confers no new capability or cross-repository access.

Begin with deterministic offline validation over a versioned envelope and explicit policy inputs. Keep the existing HTTP federation contracts intact. CloudEvents is a candidate for metadata conventions. JetStream would introduce broker operations and storage costs. ActivityPub would introduce an additional federation model, and QUIC, WebSocket, and IPC would only change the transport. The offline slice requires no new service, library, or paid infrastructure.

## Acceptance gates

- Bind verified actor and capability evidence to the recipient and message purpose. Independently evaluate recipient consent and quiet-hours policy before any interruption.
- Validate size, priority, and expiry before admission. Scope retry deduplication and replay checks to verified identities. Test bounded state and backpressure with 10,000 repeated liveness messages.
- Preserve distinct accepted, delivered, observed, and acted evidence. Only the owning component may attest its transition. Record typed refusals without exposing private policy or content.
- Review the draft contract and recipient policy against the confirmed boundaries. Keep initial verification synthetic and omit network dispatch, deployment, and configuration changes.

Keep #91 open until the implementation has its own reviewed evidence.

## Remaining gates (#110)

The offline baseline landed in Atlas #280 (shared contract) and [Swarm Home Hub #514](https://github.com/hometradescompany-director/Swarm-Home-Hub/pull/514) (local recipient policy, head `fbbe75e6620635c6fe276b988994328ee678d7d9`). Swarm #514 adds `evaluateRecipientMessage`, which refuses without consent, batches liveness, quiet-hours and non-urgent candidates, and carries no transport status. The Atlas pull requests could not be read from this repository's tooling, so their state below is as reported in #110 and is not independently verified.

| Gate | Owner | Status | Exit evidence |
| --- | --- | --- | --- |
| Receipt projection and state isolation | Atlas | Draft Atlas #281. Three focused cases passed under Node's test runner. | Native Atlas CI result reviewed and recorded. |
| Synthetic integration | Atlas contract with Swarm policy | Open | Atlas eligibility, duplicate and coalesced outcomes exercised with Swarm consent, quiet hours and liveness batching. Only eligible candidates reach local policy. No delivery result implies observation or action. |
| Trusted evidence | Existing identity/capability and Witness adapters | Open | Adapters identified and bound by reference. State-specific attestation ownership validated. Fails closed when verification is absent. |
| Durable replay and admission | Existing owner-backed persistence seam | Open | Seam selected. Restart, concurrent retry, bounded rate and backpressure behaviour verified before any transport integration. |

Each gate closes only on reviewed evidence in its owning repository. Validation stays offline: no network dispatch, infrastructure, activation or deployment is part of this follow-up. Skills Foundry does not hold the contract or the policy; it records the tracker and may later package a reviewed procedure.
