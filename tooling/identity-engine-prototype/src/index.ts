export { allowedHostHeaders, loadConfig, ConfigError } from "./config.ts";
export {
  IdentityEngine,
  PrototypeError,
  type IdentityEngineOptions,
  type PrototypeErrorCode,
} from "./engine.ts";
export type {
  AuthenticationVerification,
  CeremonyPurpose,
  CeremonyRecord,
  CredentialStatus,
  JsonObject,
  PrototypePrincipal,
  PrototypeSession,
  RegistrationVerification,
  SessionKind,
  StoredCredential,
  WebAuthnAdapter,
  WitnessReceipt,
} from "./types.ts";
