declare module "ws" {
  import type { IncomingMessage } from "node:http";
  import type { Buffer } from "node:buffer";

  export type RawData = Buffer | ArrayBuffer | Buffer[];

  export class WebSocket {
    readonly readyState: number;
    send(data: string): void;
    on(event: "message", listener: (data: RawData) => void): this;
    on(event: "close" | "error", listener: () => void): this;
  }

  export class WebSocketServer {
    constructor(options: { noServer: true });
    handleUpgrade(
      request: IncomingMessage,
      socket: import("node:stream").Duplex,
      head: Buffer,
      callback: (client: WebSocket) => void,
    ): void;
    emit(event: "connection", client: WebSocket, request: IncomingMessage): boolean;
    on(event: "connection", listener: (client: WebSocket) => void): this;
    close(callback?: (error?: Error) => void): void;
  }
}
