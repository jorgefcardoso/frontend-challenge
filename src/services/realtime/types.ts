import type { Nft } from "@/features/marketplace/data/nfts";
import type { Order } from "@/features/marketplace/types/orders";

export type NftUpdatedEvent = {
  id: string;
  slug: string;
  version: number;
  price?: string;
  available?: boolean;
  emittedAt: string;
};

export type OrderUpdatedEvent = {
  id: string;
  orderId: string;
  userId?: string;
  version: number;
  status: Order["paymentStatus"];
  failureReason?: string;
  emittedAt: string;
};

export type RealtimeStatus = "connecting" | "connected" | "disconnected";

export function isNftUpdatedEvent(value: unknown): value is NftUpdatedEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Partial<NftUpdatedEvent>;
  return typeof event.id === "string"
    && typeof event.slug === "string"
    && Number.isInteger(event.version)
    && (event.price === undefined || (typeof event.price === "string" && /^\d+(\.\d+)?$/.test(event.price)))
    && (event.available === undefined || typeof event.available === "boolean");
}

export function isOrderUpdatedEvent(value: unknown): value is OrderUpdatedEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Partial<OrderUpdatedEvent>;
  return typeof event.id === "string"
    && typeof event.orderId === "string"
    && Number.isInteger(event.version)
    && (event.status === "pending" || event.status === "paid" || event.status === "failed");
}

export type NftRealtimePatch = Pick<Nft, "slug"> & Partial<Pick<Nft, "price" | "available" | "version">>;
