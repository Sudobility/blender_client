import type { SocketLike, SocketFactory } from '../index.js';

/** An in-memory SocketLike for tests (`@sudobility/blender_client/test`). */
export class FakeSocket implements SocketLike {
  sent: string[] = [];
  private listeners: Record<string, Array<(ev: { data?: unknown }) => void>> =
    {};

  send(data: string): void {
    this.sent.push(data);
  }
  close(): void {
    this.emit('close', {});
  }
  addEventListener(
    type: 'open' | 'close' | 'error' | 'message',
    listener: (ev: { data?: unknown }) => void
  ): void {
    (this.listeners[type] ??= []).push(listener);
  }
  emit(type: string, ev: { data?: unknown }): void {
    for (const l of this.listeners[type] ?? []) l(ev);
  }
}

export const fakeSocketFactory = (sockets: FakeSocket[]): SocketFactory => {
  return () => {
    const s = new FakeSocket();
    sockets.push(s);
    return s;
  };
};
