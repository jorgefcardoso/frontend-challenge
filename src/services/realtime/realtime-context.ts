import { createContext, useContext } from "react";
import type { RealtimeStatus } from "./types";

export type RealtimeContextValue = {
  status: RealtimeStatus;
  revision: number;
  announcement: string;
};

export const RealtimeContext = createContext<RealtimeContextValue>({
  status: "disconnected",
  revision: 0,
  announcement: "",
});

export function useRealtime() {
  return useContext(RealtimeContext);
}
