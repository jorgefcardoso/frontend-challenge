import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/auth-context";
import { createWallet, editWallet, getFavorites, getWallets, removeWallet, setDefaultWallet, updateFavorites, updatePassword, updateProfile } from "../api";
import type { Wallet } from "../types";

export function useFavorites() {
  const { user } = useAuth();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["account", user?.id, "favorites"], queryFn: getFavorites, enabled: Boolean(user) });
  const mutation = useMutation({ mutationFn: updateFavorites, onMutate: async slugs => { const key = ["account", user?.id, "favorites"]; await client.cancelQueries({ queryKey: key }); const previous = client.getQueryData<string[]>(key); client.setQueryData(key, slugs); return { previous, key }; }, onError: (_error, _slugs, context) => { if (context) client.setQueryData(context.key, context.previous); }, onSettled: () => client.invalidateQueries({ queryKey: ["account", user?.id, "favorites"] }) });
  return { favorites: query.data ?? [], loading: query.isLoading, toggle: (slug: string) => mutation.mutate((query.data ?? []).includes(slug) ? (query.data ?? []).filter(item => item !== slug) : [...(query.data ?? []), slug]), error: mutation.isError };
}
export function useWallets() {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ["account", user?.id, "wallets"];
  const query = useQuery({ queryKey: key, queryFn: getWallets, enabled: Boolean(user) });
  const sync = (wallets: Wallet[]) => client.setQueryData(key, wallets);
  const add = useMutation({ mutationFn: createWallet, onSuccess: sync });
  const remove = useMutation({ mutationFn: removeWallet, onSuccess: sync });
  const makeDefault = useMutation({ mutationFn: setDefaultWallet, onSuccess: sync });
  const edit = useMutation({ mutationFn: ({ id, input }: { id: string; input: Pick<Wallet, "label" | "address" | "network"> }) => editWallet(id, input), onSuccess: sync });
  return { wallets: query.data ?? [], loading: query.isLoading, add: add.mutateAsync, edit: (id: string, input: Pick<Wallet, "label" | "address" | "network">) => edit.mutateAsync({ id, input }), remove: remove.mutateAsync, setDefault: makeDefault.mutateAsync, busy: add.isPending || remove.isPending || makeDefault.isPending || edit.isPending, error: add.isError || remove.isError || makeDefault.isError || edit.isError };
}
export function useUpdateProfile() {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({ mutationFn: updateProfile, onSuccess: updated => { client.setQueryData(["account", user?.id, "profile"], updated); void client.invalidateQueries({ queryKey: ["account", user?.id] }); } });
}

export function useUpdatePassword() { return useMutation({ mutationFn: updatePassword }); }
