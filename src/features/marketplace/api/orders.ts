import { api } from "@/services/api/client";
import type { CreateOrderInput, Order } from "@/features/marketplace/types/orders";

export async function createOrder(input: CreateOrderInput, idempotencyKey: string): Promise<Order> {
  return (await api.post<Order>("/orders", input, {
    headers: { "Idempotency-Key": idempotencyKey },
  })).data;
}
export async function getOrders(): Promise<Order[]> {
  return (await api.get<{ orders: Order[] }>("/orders")).data.orders;
}
export async function getOrder(id: string): Promise<Order> {
  return (await api.get<Order>(`/orders/${encodeURIComponent(id)}`)).data;
}
