export type Wallet = { id: string; label: string; address: string; network: "Ethereum" | "Polygon" | "Solana"; isDefault: boolean };
export type ProfileUpdate = { name: string; avatarUrl?: string };
export type PasswordUpdate = { currentPassword: string; newPassword: string };
