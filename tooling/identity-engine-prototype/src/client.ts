import {
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";

interface CredentialState {
  id: string;
  status: "active" | "revoked";
  deviceType: string;
  backedUp: boolean;
  transports: string[];
  createdAt: string;
  lastUsedAt?: string;
  revokedAt?: string;
}

interface PrototypeState {
  mode: "isolated-prototype";
  session: {
    kind: "local-test" | "anonymous" | "authenticated";
    authenticated: boolean;
    expiresAt: string;
  };
  principal: { displayName: string; status: "active" } | null;
  credentials: CredentialState[];
  authorityGranted: false;
}

interface RegistrationCeremonyOptions {
  ceremonyId: string;
  options: PublicKeyCredentialCreationOptionsJSON;
}

interface AuthenticationCeremonyOptions {
  ceremonyId: string;
  options: PublicKeyCredentialRequestOptionsJSON;
}

function element<T extends HTMLElement>(id: string): T {
  const value = document.getElementById(id);
  if (!value) throw new Error(`Missing prototype element: ${id}`);
  return value as T;
}

const browserStatus = element<HTMLParagraphElement>("browser-status");
const sessionKind = element<HTMLElement>("session-kind");
const principalName = element<HTMLElement>("principal-name");
const credentials = element<HTMLUListElement>("credentials");
const operationStatus = element<HTMLParagraphElement>("operation-status");
const localSessionButton = element<HTMLButtonElement>("local-session");
const logoutButton = element<HTMLButtonElement>("logout");
const registerButton = element<HTMLButtonElement>("register");
const authenticateButton = element<HTMLButtonElement>("authenticate");

let state: PrototypeState | undefined;
let busy = false;

async function api<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      "content-type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const payload: unknown = await response.json();
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      payload.error &&
      typeof payload.error === "object" &&
      "message" in payload.error &&
      typeof payload.error.message === "string"
        ? payload.error.message
        : "The prototype request failed";
    throw new Error(message);
  }
  return payload as T;
}

async function post<T>(path: string, body: unknown = {}): Promise<T> {
  return api<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function setBusy(value: boolean, message?: string): void {
  busy = value;
  if (message) operationStatus.textContent = message;
  render();
}

function credentialLabel(credential: CredentialState): string {
  const backup = credential.backedUp ? "backed up" : "not backed up";
  return `${credential.deviceType}, ${backup}, ${credential.status}`;
}

function renderCredentials(): void {
  credentials.replaceChildren();
  if (!state || state.credentials.length === 0) {
    const item = document.createElement("li");
    item.textContent = "No credentials in this process.";
    credentials.append(item);
    return;
  }

  for (const credential of state.credentials) {
    const item = document.createElement("li");
    const row = document.createElement("div");
    row.className = "credential-line";
    const text = document.createElement("span");
    text.textContent = credentialLabel(credential);
    row.append(text);

    if (
      state.session.authenticated &&
      credential.status === "active"
    ) {
      const revoke = document.createElement("button");
      revoke.type = "button";
      revoke.className = "secondary";
      revoke.textContent = "Revoke";
      revoke.disabled = busy;
      revoke.addEventListener("click", () => {
        void run(async () => {
          await post(
            `/api/credentials/${encodeURIComponent(credential.id)}/revoke`,
          );
          operationStatus.textContent = "Credential revoked.";
          await refreshState();
        }, "Revoking credential…");
      });
      row.append(revoke);
    }

    item.append(row);
    credentials.append(item);
  }
}

function render(): void {
  const supportsWebAuthn =
    window.isSecureContext && "PublicKeyCredential" in window;
  browserStatus.textContent = supportsWebAuthn
    ? "WebAuthn is available in this secure browser context."
    : "WebAuthn is unavailable. Use a current browser on localhost or HTTPS.";

  sessionKind.textContent = state?.session.kind ?? "Loading…";
  principalName.textContent = state?.principal?.displayName ?? "None";
  localSessionButton.disabled = busy || !state;
  logoutButton.disabled = busy || !state;
  registerButton.disabled =
    busy ||
    !supportsWebAuthn ||
    !state?.principal;
  authenticateButton.disabled =
    busy ||
    !supportsWebAuthn ||
    !state;
  renderCredentials();
}

async function refreshState(): Promise<void> {
  state = await api<PrototypeState>("/api/state");
  render();
}

async function run(
  action: () => Promise<void>,
  pendingMessage: string,
): Promise<void> {
  if (busy) return;
  setBusy(true, pendingMessage);
  try {
    await action();
  } catch {
    operationStatus.textContent =
      "The passkey operation did not complete. No authority was granted.";
  } finally {
    setBusy(false);
  }
}

localSessionButton.addEventListener("click", () => {
  void run(async () => {
    state = await post<PrototypeState>("/api/local-session");
    operationStatus.textContent = "Local prototype session started.";
  }, "Starting local prototype session…");
});

logoutButton.addEventListener("click", () => {
  void run(async () => {
    state = await post<PrototypeState>("/api/logout");
    operationStatus.textContent = "Prototype session cleared.";
  }, "Clearing prototype session…");
});

registerButton.addEventListener("click", () => {
  void run(async () => {
    const ceremony = await post<RegistrationCeremonyOptions>(
      "/api/registration/options",
    );
    const response = await startRegistration({
      optionsJSON: ceremony.options,
    });
    await post("/api/registration/verify", {
      ceremonyId: ceremony.ceremonyId,
      response,
    });
    operationStatus.textContent = "Passkey registered in process memory.";
    await refreshState();
  }, "Waiting for passkey registration…");
});

authenticateButton.addEventListener("click", () => {
  void run(async () => {
    const ceremony = await post<AuthenticationCeremonyOptions>(
      "/api/authentication/options",
    );
    const response = await startAuthentication({
      optionsJSON: ceremony.options,
    });
    await post("/api/authentication/verify", {
      ceremonyId: ceremony.ceremonyId,
      response,
    });
    operationStatus.textContent = "Passkey verified; prototype session rotated.";
    await refreshState();
  }, "Waiting for passkey authentication…");
});

void refreshState().catch(() => {
  operationStatus.textContent = "The prototype server is unavailable.";
  render();
});
