import { api } from "@/services/api/client";
import type { Wallet, ProfileUpdate, PasswordUpdate } from "./types";

export async function getFavorites(): Promise<string[]> { return (await api.get<{ slugs: string[] }>("/account/favorites")).data.slugs; }
export async function updateFavorites(slugs: string[]): Promise<string[]> { return (await api.put<{ slugs: string[] }>("/account/favorites", { slugs })).data.slugs; }
export async function updateProfile(input: ProfileUpdate) {
  return (await api.patch<{ user: { id: string; name: string; email: string; avatarUrl?: string } }>("/account/profile", input)).data.user;
}
export async function updatePassword(input: PasswordUpdate): Promise<void> { await api.patch("/account/password", input); }
export async function getWallets(): Promise<Wallet[]> { return (await api.get<{ wallets: Wallet[] }>("/account/wallets")).data.wallets; }
export async function createWallet(input: Omit<Wallet, "id" | "isDefault">): Promise<Wallet[]> { return (await api.post<{ wallets: Wallet[] }>("/account/wallets", input)).data.wallets; }
export async function editWallet(id: string, input: Pick<Wallet, "label" | "address" | "network">): Promise<Wallet[]> { return (await api.put<{ wallets: Wallet[] }>(`/account/wallets/${encodeURIComponent(id)}`, input)).data.wallets; }
export async function removeWallet(id: string): Promise<Wallet[]> { return (await api.delete<{ wallets: Wallet[] }>(`/account/wallets/${encodeURIComponent(id)}`)).data.wallets; }
export async function setDefaultWallet(id: string): Promise<Wallet[]> { return (await api.patch<{ wallets: Wallet[] }>(`/account/wallets/${encodeURIComponent(id)}/default`)).data.wallets; }
