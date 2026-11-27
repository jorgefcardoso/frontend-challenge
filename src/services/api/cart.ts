import { api } from "@/services/api/client";
import type { CartEntry, CartResponse, CouponRequest, CouponResponse } from "@/features/marketplace/types/contracts";

export async function getCart(signal?: AbortSignal): Promise<CartResponse> {
  const response = await api.get<CartResponse>("/cart", { signal });
  return response.data;
}

export async function replaceCart(items: CartEntry[]): Promise<CartResponse> {
  const response = await api.put<CartResponse>("/cart", { items });
  return response.data;
}

export async function validateCoupon(payload: CouponRequest): Promise<CouponResponse> {
  const response = await api.post<CouponResponse>("/coupons/validate", payload);
  return response.data;
}
