import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCart, replaceCart } from "@/services/api/cart";
import { marketplaceKeys } from "@/features/marketplace/hooks/useMarketplaceQueries";
import { nfts } from "@/features/marketplace/data/nfts";
import type { CartEntry, CartResponse } from "@/features/marketplace/types/contracts";

export const CART_STORAGE_KEY = "kurio-cart";
const CART_COUNT_KEY = "kurio-cart-count";

export function readStoredCart(): CartEntry[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const quantities = new Map<string, number>();
    for (const entry of parsed) {
      if (!entry || typeof entry.slug !== "string" || !nfts.some((nft) => nft.slug === entry.slug)) continue;
      if (!Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 99) continue;
      quantities.set(entry.slug, Math.min(99, (quantities.get(entry.slug) ?? 0) + entry.quantity));
    }
    return [...quantities].map(([slug, quantity]) => ({ slug, quantity }));
  } catch {
    return [];
  }
}

function writeStoredCart(items: CartEntry[]) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  window.localStorage.setItem(CART_COUNT_KEY, String(items.reduce((sum, item) => sum + item.quantity, 0)));
}

export function useCart() {
  const queryClient = useQueryClient();
  const cartQuery = useQueryCart();
  const mutation = useMutation({
    mutationFn: replaceCart,
    onMutate: async (items: CartEntry[]) => {
      await queryClient.cancelQueries({ queryKey: marketplaceKeys.cart() });
      const previous = queryClient.getQueryData<CartResponse>(marketplaceKeys.cart());
      const optimistic = { items, updatedAt: new Date().toISOString() };
      queryClient.setQueryData<CartResponse>(marketplaceKeys.cart(), optimistic);
      writeStoredCart(items);
      return { previous };
    },
    onError: (_error, _items, context) => {
      if (context?.previous) {
        queryClient.setQueryData(marketplaceKeys.cart(), context.previous);
        writeStoredCart(context.previous.items);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(marketplaceKeys.cart(), data);
      writeStoredCart(data.items);
    },
  });

  const items = cartQuery.data?.items ?? [];
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const setItems = (next: CartEntry[]) => mutation.mutate(next);
  const addItem = (slug: string, quantity = 1) => {
    if (!nfts.some((nft) => nft.slug === slug)) return;
    const current = queryClient.getQueryData<CartResponse>(marketplaceKeys.cart())?.items ?? readStoredCart();
    const existing = current.find((item) => item.slug === slug);
    const next = existing
      ? current.map((item) => item.slug === slug ? { ...item, quantity: Math.min(99, item.quantity + quantity) } : item)
      : [...current, { slug, quantity: Math.min(99, Math.max(1, quantity)) }];
    setItems(next);
  };
  const removeItem = (slug: string) => setItems(items.filter((item) => item.slug !== slug));
  const updateQuantity = (slug: string, quantity: number) => {
    if (quantity < 1) return removeItem(slug);
    setItems(items.map((item) => item.slug === slug ? { ...item, quantity: Math.min(99, quantity) } : item));
  };
  const clearCart = () => setItems([]);

  return { items, count, isLoading: cartQuery.isLoading, isFetching: cartQuery.isFetching, isError: cartQuery.isError || mutation.isError, addItem, removeItem, updateQuantity, clearCart, setItems, mutation };
}

function useQueryCart() {
  return useQuery({
    queryKey: marketplaceKeys.cart(),
    queryFn: ({ signal }) => getCart(signal),
    staleTime: 5_000,
  });
}
