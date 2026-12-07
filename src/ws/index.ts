import {
  parseServerMessage,
  type ClientMessage,
  type ServerMessage,
} from '@sudobility/blender_types';

/**
 * Minimal WebSocket surface. Declared locally so this package needs no DOM lib
 * and runs under both the browser `WebSocket` and a Node `ws` instance.
 */
export interface SocketLike {
  send(data: string): void;
  close(): void;
  addEventListener(
    type: 'open' | 'close' | 'error' | 'message',
    listener: (ev: { data?: unknown }) => void
  ): void;
}

export type SocketFactory = (url: string) => SocketLike;

export interface BlenderSocketOptions {
  url: string;
  /** Defaults to global WebSocket; inject for Node/tests. */
  socketFactory?: SocketFactory;
  onMessage: (msg: ServerMessage) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

/**
 * Edit-op WebSocket client. Serializes {@link ClientMessage}s out and parses
 * {@link ServerMessage}s in via blender_types' Zod schema. Sequencing/undo/sync
 * policy lives in the host (blender_lib); this is pure transport.
 */
export class BlenderSocket {
  private socket: SocketLike | null = null;
  private seq = 0;

  constructor(private readonly opts: BlenderSocketOptions) {}

  connect(): void {
    const factory: SocketFactory =
      this.opts.socketFactory ??
      ((url) =>
        new (
          globalThis as { WebSocket: new (u: string) => SocketLike }
        ).WebSocket(url));
    const socket = factory(this.opts.url);
    socket.addEventListener('open', () => this.opts.onOpen?.());
    socket.addEventListener('close', () => this.opts.onClose?.());
    socket.addEventListener('message', (ev) => {
      const raw = typeof ev.data === 'string' ? ev.data : String(ev.data);
      this.opts.onMessage(parseServerMessage(JSON.parse(raw)));
    });
    this.socket = socket;
  }

  /** Send a client message. Returns the sequence number assigned to it. */
  send(msg: ClientMessage): number {
    if (!this.socket) throw new Error('BlenderSocket: not connected');
    const seq = ++this.seq;
    const framed = 'seq' in msg ? { ...msg, seq } : msg;
    this.socket.send(JSON.stringify(framed));
    return seq;
  }

  close(): void {
    this.socket?.close();
    this.socket = null;
  }
}
