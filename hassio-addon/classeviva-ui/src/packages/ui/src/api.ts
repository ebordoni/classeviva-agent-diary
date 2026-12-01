// Base path per HA Ingress: in produzione pathname = "api/hassio_ingress/TOKEN/"
// in dev = "/". Usato per costruire URL API relativi al path corrente.
const BASE_PATH = window.location.pathname.endsWith("/")
  ? window.location.pathname
  : window.location.pathname + "/";

// Wrapper fetch con gestione errori uniforme

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = BASE_PATH + path;
  const res = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
    if (res.status === 401 && !path.startsWith("api/auth/")) {
      window.dispatchEvent(new CustomEvent("classeviva:login-required", { detail: body.error }));
    }
    throw new Error(body.error ?? `Errore HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ─── Auth ────────────────────────────────────────────────────────

export interface AccountInfo {
  studentId: string;
  nome?: string;
  authType?: "password" | "spid";
  needsLogin?: boolean;
}

export interface MeResponse {
  authenticated: boolean;
  accounts?: AccountInfo[];
  user?: { nome: string; ident: string; authType?: "password" | "spid" };
}

export const authApi = {
  async startSpid() {
    const { nonce, expiresAt, expiresInMs } = await apiFetch<{
      nonce: string; expiresAt: number; expiresInMs?: number;
    }>("api/auth/spid/start", {
      method: "POST", headers: { "X-Classeviva-Request": "1" }, body: "{}",
    });
    if (expiresInMs === undefined) return { nonce, expiresAt };
    if (!Number.isFinite(expiresInMs) || expiresInMs <= 0) {
      throw new Error("Collegamento scaduto. Avvia nuovamente l’accesso.");
    }
    // UI ed estensione usano l'orologio del PC. Il server conserva la propria scadenza.
    return { nonce, expiresAt: Date.now() + expiresInMs };
  },
  completeSpid: (nonce: string, paToken: string) => apiFetch<{ success: boolean }>("api/auth/spid/complete", {
    method: "POST", headers: { "X-Classeviva-Request": "1" }, body: JSON.stringify({ nonce, paToken }),
  }),
  cancelSpid: () => apiFetch("api/auth/spid/cancel", {
    method: "POST", headers: { "X-Classeviva-Request": "1" }, body: "{}",
  }),
  me: () => apiFetch<MeResponse>("api/auth/me"),
  login: (studentId: string, password: string) =>
    apiFetch<{ success: boolean; user: { nome: string; ident: string } }>(
      "api/auth/login",
      { method: "POST", body: JSON.stringify({ studentId, password }) },
    ),
  logout: () =>
    apiFetch<{ success: boolean }>("api/auth/logout", { method: "POST" }),
};

// ─── Dati ────────────────────────────────────────────────────────

import type { CompitiResponse } from "./types.ts";

export const compitiApi = {
  get: (giorni: number) => apiFetch<CompitiResponse>("api/compiti", {
    method: "POST",
    body: JSON.stringify({ giorni }),
  }),
  getCached: (giorni: number) => apiFetch<CompitiResponse>(`api/compiti?giorni=${giorni}`),
};

export const compitiCachedQueryKey = (giorni: number, studentId: string) =>
  ["compiti-cached", studentId, giorni] as const;
export const accountsApi = {
  probeSpidProfiles: () => apiFetch<Record<string, unknown>>("api/accounts/spid/profiles-probe", {
    method: "POST", headers: { "X-Classeviva-Request": "1" }, body: "{}",
  }),
  list: () => apiFetch<{ accounts: AccountInfo[] }>("api/accounts"),
  remove: (studentId: string) =>
    apiFetch<{ success: boolean }>(`api/accounts/${studentId}`, {
      method: "DELETE",
    }),
  switch: (studentId: string) =>
    apiFetch<{ success: boolean; user: { nome: string; ident: string } }>(
      `api/accounts/switch/${studentId}`,
      { method: "POST" },
    ),
};
