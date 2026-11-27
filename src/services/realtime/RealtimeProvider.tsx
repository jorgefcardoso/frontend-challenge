import { useEffect, useMemo, useRef, useState, type PropsWithChildren } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { nfts } from "@/features/marketplace/data/nfts";
import { useAuth } from "@/features/auth/auth-context";
import { marketplaceKeys } from "@/features/marketplace/hooks/useMarketplaceQueries";
import { isNftUpdatedEvent, isOrderUpdatedEvent, type RealtimeStatus } from "./types";
import { RealtimeContext, type RealtimeContextValue } from "./realtime-context";

export function RealtimeProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [status, setStatus] = useState<RealtimeStatus>("connecting");
  const [revision, setRevision] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const socketRef = useRef<import("socket.io-client").Socket | null>(null);
  const nftVersions = useRef(new Map<string, number>());
  const orderVersions = useRef(new Map<string, number>());

  useEffect(() => {
    let disposed = false;
    let socket: import("socket.io-client").Socket | undefined;

    void import("socket.io-client").then(({ io }) => {
      if (disposed) return;
      const endpoint = import.meta.env.VITE_ENABLE_MOCKS === "false" && import.meta.env.VITE_SOCKET_URL
        ? import.meta.env.VITE_SOCKET_URL
        : window.location.origin;
      socket = io(endpoint, {
        path: "/socket.io",
        transports: ["websocket"],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 500,
        reconnectionDelayMax: 5_000,
        timeout: 5_000,
        autoConnect: true,
      });
      socketRef.current = socket;

      socket.on("connect", () => {
        delete document.documentElement.dataset.realtimeError;
        document.documentElement.dataset.realtime = "connected";
        setStatus("connected");
        // REST remains the source of truth after every reconnect.
        void queryClient.invalidateQueries({ queryKey: marketplaceKeys.all });
        void queryClient.invalidateQueries({ queryKey: ["orders", user?.id ?? "guest"] });
      });
      socket.on("disconnect", (reason) => {
        document.documentElement.dataset.realtime = "disconnected";
        document.documentElement.dataset.realtimeError = reason;
        setStatus("disconnected");
      });
      socket.on("connect_error", (error) => {
        document.documentElement.dataset.realtime = "disconnected";
        document.documentElement.dataset.realtimeError = error.message;
        setStatus("disconnected");
      });

      socket.on("nft.updated", (raw: unknown) => {
        if (!isNftUpdatedEvent(raw)) return;
        const previousVersion = nftVersions.current.get(raw.slug) ?? 0;
        if (raw.version <= previousVersion) return;
        nftVersions.current.set(raw.slug, raw.version);
        document.documentElement.dataset.realtimeLastNftVersion = String(raw.version);
        if (raw.price !== undefined) document.documentElement.dataset.realtimeLastNftPrice = raw.price;

        const seed = nfts.find((item) => item.slug === raw.slug);
        if (!seed) return;
        const patch = {
          ...(raw.price !== undefined ? { price: raw.price } : {}),
          ...(raw.available !== undefined ? { available: raw.available } : {}),
          version: raw.version,
        };

        // Update TanStack Query caches only. The imported seed fixture is never mutated.
        queryClient.setQueryData(marketplaceKeys.nft(raw.slug), (current: unknown) => ({
          ...(current && typeof current === "object" ? current : seed),
          ...patch,
        }));
        queryClient.setQueriesData({ queryKey: marketplaceKeys.all }, (current: unknown) => {
          if (!current || typeof current !== "object") return current;
          const data = current as { items?: Array<{ slug?: string; [key: string]: unknown }> };
          if (!Array.isArray(data.items)) return current;
          return {
            ...data,
            items: data.items.map((item) => item.slug === raw.slug ? { ...item, ...patch } : item),
          };
        });

        setRevision((current) => current + 1);
        setAnnouncement(`${seed.name}: ${raw.available === false ? "edição esgotada" : raw.price ? `preço atualizado para ${raw.price} ETH` : "dados atualizados"}.`);
        void queryClient.invalidateQueries({ queryKey: marketplaceKeys.cart() });
      });

      socket.on("order.updated", (raw: unknown) => {
        if (!isOrderUpdatedEvent(raw)) return;
        if (raw.userId && raw.userId !== user?.id) return;
        const previousVersion = orderVersions.current.get(raw.orderId) ?? 0;
        if (raw.version <= previousVersion) return;
        orderVersions.current.set(raw.orderId, raw.version);
        document.documentElement.dataset.realtimeLastOrderVersion = String(raw.version);
        setAnnouncement(`Pedido ${raw.orderId}: ${raw.status === "paid" ? "confirmado" : raw.status === "pending" ? "em processamento" : "recusado"}.`);

        const orderKey = ["orders", user?.id ?? "guest", raw.orderId];
        queryClient.setQueryData(orderKey, (previous: unknown) => {
          if (!previous || typeof previous !== "object") return previous;
          return { ...previous, paymentStatus: raw.status, ...(raw.failureReason ? { failureReason: raw.failureReason } : {}) };
        });
        void queryClient.invalidateQueries({ queryKey: ["orders", user?.id ?? "guest"] });
      });
    }).catch((error: unknown) => {
      if (!disposed) {
        document.documentElement.dataset.realtime = "disconnected";
        document.documentElement.dataset.realtimeError = error instanceof Error ? error.message : "Socket.IO initialization failed";
        setStatus("disconnected");
      }
    });

    return () => {
      disposed = true;
      socket?.disconnect();
      socketRef.current = null;
      setStatus("disconnected");
    };
  }, [queryClient, user?.id]);

  const value = useMemo<RealtimeContextValue>(() => ({
    status,
    revision,
    announcement,
  }), [status, revision, announcement]);

  return <RealtimeContext.Provider value={value}>{children}<span className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</span></RealtimeContext.Provider>;
}
