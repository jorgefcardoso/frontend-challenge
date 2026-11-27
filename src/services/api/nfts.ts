import { api } from "@/services/api/client";
import type { NftListResponse } from "@/features/marketplace/types/contracts";
import type { Nft } from "@/features/marketplace/data/nfts";

export type NftQuery = {
  search?: string; category?: string; networks?: string[];
  minPrice?: string; maxPrice?: string; sort?: string; page?: number; pageSize?: number;
};

export async function getNfts(params: NftQuery = {}, signal?: AbortSignal): Promise<NftListResponse> {
  const response = await api.get<NftListResponse>("/nfts", { params, signal });
  return response.data;
}

export async function getNft(slug: string, signal?: AbortSignal): Promise<Nft> {
  const response = await api.get<Nft>(`/nfts/${encodeURIComponent(slug)}`, { signal });
  return response.data;
}
