import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { getSession, login as loginRequest, logout as logoutRequest, register as registerRequest } from "./api";
import { useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "./auth-context";
import type { AuthUser } from "./types";
import { getCart, replaceCart } from "@/services/api/cart";
import { readStoredCart } from "@/features/marketplace/hooks/useCart";
import type { CartEntry, CartResponse } from "@/features/marketplace/types/contracts";
import { marketplaceKeys } from "@/features/marketplace/hooks/useMarketplaceQueries";

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const mergeGuestCart = useCallback(async (guestItems: CartEntry[]) => {
    const accountCart = await getCart();
    const quantities = new Map(accountCart.items.map(item => [item.slug, item.quantity]));
    for (const item of guestItems) quantities.set(item.slug, Math.min(99, (quantities.get(item.slug) ?? 0) + item.quantity));
    const merged = [...quantities].map(([slug, quantity]) => ({ slug, quantity }));
    const result = await replaceCart(merged);
    window.localStorage.setItem("kurio-cart", JSON.stringify(result.items));
    window.localStorage.setItem("kurio-cart-count", String(result.items.reduce((sum, item) => sum + item.quantity, 0)));
    queryClient.setQueryData<CartResponse>(marketplaceKeys.cart(), result);
  }, [queryClient]);
  useEffect(() => {
    let active = true;
    getSession().then(value => { if (active) setUser(value); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      void queryClient.cancelQueries();
      queryClient.removeQueries({ queryKey: ["account"] });
      queryClient.removeQueries({ queryKey: ["orders"] });
    };
    window.addEventListener("kurio:session-expired", handleExpired);
    return () => window.removeEventListener("kurio:session-expired", handleExpired);
  }, [queryClient]);
  const login = useCallback(async (email: string, password: string) => {
    const guestCart = readStoredCart();
    const nextUser = await loginRequest(email, password);
    await mergeGuestCart(guestCart);
    queryClient.removeQueries({ queryKey: ["account"] });
    queryClient.removeQueries({ queryKey: ["orders"] });
    setUser(nextUser);
  }, [mergeGuestCart, queryClient]);
  const register = useCallback(async (name: string, email: string, password: string) => {
    const guestCart = readStoredCart();
    const nextUser = await registerRequest(name, email, password);
    await mergeGuestCart(guestCart);
    queryClient.removeQueries({ queryKey: ["account"] });
    queryClient.removeQueries({ queryKey: ["orders"] });
    setUser(nextUser);
  }, [mergeGuestCart, queryClient]);
  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
    await queryClient.cancelQueries();
    queryClient.removeQueries({ queryKey: ["account"] });
    queryClient.removeQueries({ queryKey: ["orders"] });
    queryClient.removeQueries({ queryKey: marketplaceKeys.cart() });
    window.localStorage.removeItem("kurio-cart");
    window.localStorage.removeItem("kurio-cart-count");
  }, [queryClient]);
  const updateUser = useCallback((updated: AuthUser) => setUser(updated), []);
  const value = useMemo(() => ({ user, loading, login, register, logout, updateUser }), [user, loading, login, register, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
