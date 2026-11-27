import { useQuery } from "@tanstack/react-query";
import { getNft, getNfts, type NftQuery } from "@/services/api/nfts";

export const marketplaceKeys = {
  all: ["marketplace"] as const,
  nfts: (params: NftQuery = {}) => [...marketplaceKeys.all, "nfts", params] as const,
  nft: (slug: string) => [...marketplaceKeys.all, "nft", slug] as const,
  cart: () => [...marketplaceKeys.all, "cart"] as const,
};

export function useNfts(params: NftQuery = {}) {
  return useQuery({
    queryKey: marketplaceKeys.nfts(params),
    queryFn: ({ signal }) => getNfts(params, signal),
    staleTime: 15_000,
  });
}

export function useNft(slug: string) {
  return useQuery({
    queryKey: marketplaceKeys.nft(slug),
    queryFn: ({ signal }) => getNft(slug, signal),
    enabled: Boolean(slug),
    staleTime: 15_000,
  });
}

