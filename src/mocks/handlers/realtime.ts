import { ws } from "msw";
import { toSocketIo } from "@mswjs/socket.io-binding";
import { nfts, type Nft } from "@/features/marketplace/data/nfts";
import type { Order } from "@/features/marketplace/types/orders";
import type { NftUpdatedEvent, OrderUpdatedEvent } from "@/services/realtime/types";

type NftPatch = Pick<Nft, "slug"> & Partial<Pick<Nft, "price" | "available" | "version">>;
type SocketClient = ReturnType<typeof toSocketIo>["client"];

// MSW removes the /socket.io/ transport prefix before matching ws.link handlers.
// Therefore the handler must match the origin root, not /socket.io/.
const socketUrl = new URL("/", window.location.origin);
socketUrl.protocol = socketUrl.protocol === "https:" ? "wss:" : "ws:";
const socket = ws.link(socketUrl.toString());
const connectedClients = new Set<SocketClient>();
const nftState = new Map<string, NftPatch>();
const orderState = new Map<string, OrderUpdatedEvent>();

export function getMockNft(slug: string): Nft | undefined {
  const seed = nfts.find((item) => item.slug === slug);
  if (!seed) return undefined;
  return { ...seed, ...nftState.get(slug) };
}

export function getMockNfts(): Nft[] {
  return nfts.map((item) => ({ ...item, ...nftState.get(item.slug) }));
}

export function publishNftUpdated(input: {
  slug: string;
  version?: number;
  price?: string;
  available?: boolean;
}): NftUpdatedEvent | null {
  const current = getMockNft(input.slug);
  if (!current) return null;
  const version = input.version ?? ((current.version ?? 0) + 1);
  if (!Number.isInteger(version) || version <= (current.version ?? 0)) return null;

  const patch: NftPatch = {
    slug: input.slug,
    version,
    ...(input.price !== undefined ? { price: input.price } : {}),
    ...(input.available !== undefined ? { available: input.available } : {}),
  };
  nftState.set(input.slug, { ...nftState.get(input.slug), ...patch });

  const event: NftUpdatedEvent = {
    id: `nft:${input.slug}:${version}`,
    slug: input.slug,
    version,
    ...(input.price !== undefined ? { price: input.price } : {}),
    ...(input.available !== undefined ? { available: input.available } : {}),
    emittedAt: new Date().toISOString(),
  };
  for (const client of connectedClients) client.emit("nft.updated", event);
  return event;
}

export function publishOrderUpdated(input: {
  orderId: string;
  userId?: string;
  version?: number;
  status: Order["paymentStatus"];
  failureReason?: string;
}): OrderUpdatedEvent | null {
  const previous = orderState.get(input.orderId);
  const version = input.version ?? ((previous?.version ?? 0) + 1);
  if (!Number.isInteger(version) || version <= (previous?.version ?? 0)) return null;
  const event: OrderUpdatedEvent = {
    id: `order:${input.orderId}:${version}`,
    orderId: input.orderId,
    ...(input.userId ? { userId: input.userId } : {}),
    version,
    status: input.status,
    ...(input.failureReason ? { failureReason: input.failureReason } : {}),
    emittedAt: new Date().toISOString(),
  };
  orderState.set(input.orderId, event);
  for (const client of connectedClients) client.emit("order.updated", event);
  return event;
}

export const realtimeHandler = socket.addEventListener("connection", (connection) => {
  const io = toSocketIo(connection);
  connectedClients.add(io.client);
  io.client.on("disconnect", () => connectedClients.delete(io.client));
});
