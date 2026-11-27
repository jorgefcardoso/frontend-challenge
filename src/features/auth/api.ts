import { api } from "@/services/api/client";
import type { AuthResponse, AuthUser } from "./types";

export async function getSession(): Promise<AuthUser | null> {
  try {
    const response = await api.get<{ user: AuthUser }>("/auth/session");
    return response.data.user;
  } catch {
    localStorage.removeItem("kurio-auth-token");
    localStorage.removeItem("kurio-auth-user-id");
    return null;
  }
}
export async function login(email: string, password: string): Promise<AuthUser> {
  const response = await api.post<AuthResponse>("/auth/login", { email, password });
  localStorage.setItem("kurio-auth-token", response.data.token);
  return response.data.user;
}
type StoredMockAccount = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
};

async function persistMockRegistration(user: AuthUser, password: string): Promise<void> {
  // The MSW handler persists the mock account as well. Persisting from the
  // browser client makes the mock deterministic in browser contexts where
  // request handlers do not share the page's Storage object.
  if (import.meta.env.VITE_ENABLE_MOCKS === "false") return;

  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const passwordSalt = Array.from(saltBytes, byte => byte.toString(16).padStart(2, "0")).join("");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: 120_000 },
    key,
    256,
  );
  const passwordHash = btoa(String.fromCharCode(...new Uint8Array(bits)));
  const storageKey = "kurio-mock-accounts";
  let accounts: StoredMockAccount[] = [];
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      accounts = parsed.filter((item): item is StoredMockAccount => Boolean(
        item && typeof item.id === "string" && typeof item.name === "string" &&
        typeof item.email === "string" && typeof item.passwordHash === "string" &&
        typeof item.passwordSalt === "string",
      ));
    }
  } catch {
    accounts = [];
  }

  const account: StoredMockAccount = {
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash,
    passwordSalt,
  };
  const existingIndex = accounts.findIndex(item => item.id === user.id || item.email.toLowerCase() === user.email.toLowerCase());
  if (existingIndex >= 0) accounts[existingIndex] = account;
  else accounts.push(account);
  localStorage.setItem(storageKey, JSON.stringify(accounts));
}

export async function register(name: string, email: string, password: string): Promise<AuthUser> {
  const response = await api.post<AuthResponse>("/auth/register", { name, email, password });
  await persistMockRegistration(response.data.user, password);
  localStorage.setItem("kurio-auth-token", response.data.token);
  return response.data.user;
}
export async function logout(): Promise<void> {
  try { await api.post("/auth/logout"); } finally { localStorage.removeItem("kurio-auth-token"); }
}
