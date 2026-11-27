export type AuthUser = { id: string; name: string; email: string; avatarUrl?: string };
export type AuthResponse = { user: AuthUser; token: string };
