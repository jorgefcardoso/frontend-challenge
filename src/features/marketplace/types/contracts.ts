import type { Nft } from "@/features/marketplace/data/nfts";

export type CartEntry = { slug: string; quantity: number };
export type CartResponse = { items: CartEntry[]; updatedAt: string };
export type NftListResponse = { items: Nft[]; total: number; page: number; pageSize: number };
export type CouponRequest = { code: string; subtotalEth: string };
export type CouponResponse = { code: string; discountPercent: number; discountEth: string };
export type ApiErrorCode =
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "COUPON_INVALID"
  | "COUPON_EXPIRED"
  | "OUT_OF_STOCK"
  | "NETWORK_ERROR";
export type ApiError = { code: ApiErrorCode; message: string; fieldErrors?: Record<string, string> };
