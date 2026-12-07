import { describe, it, expect, vi } from 'vitest';
import { BlenderApiClient, BlenderApiError, BlenderSocket } from './index.js';
import { FakeSocket, fakeSocketFactory } from './test/index.js';
import type { ServerMessage } from '@sudobility/blender_types';

describe('BlenderApiClient', () => {
  it('attaches a bearer token and parses the scene list', async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify([]), { status: 200 })
    ) as unknown as typeof fetch;
    const client = new BlenderApiClient({
      baseUrl: 'https://api.example/',
      getToken: () => 'tok-123',
      fetch: fetchImpl,
    });

    await expect(client.listScenes()).resolves.toEqual([]);
    const [url, init] = (
      fetchImpl as unknown as { mock: { calls: unknown[][] } }
    ).mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.example/scenes');
    expect(new Headers(init.headers).get('authorization')).toBe(
      'Bearer tok-123'
    );
  });

  it('throws a typed BlenderApiError on non-2xx', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ code: 'NOT_FOUND', message: 'nope', status: 404 }),
          { status: 404 }
        )
    ) as unknown as typeof fetch;
    const client = new BlenderApiClient({
      baseUrl: 'https://api.example',
      fetch: fetchImpl,
    });
    await expect(client.getScene('x')).rejects.toBeInstanceOf(BlenderApiError);
  });
});

describe('BlenderSocket', () => {
  it('parses inbound server messages and assigns seq to ops', () => {
    const sockets: FakeSocket[] = [];
    const received: ServerMessage[] = [];
    const sock = new BlenderSocket({
      url: 'wss://api.example/ws',
      socketFactory: fakeSocketFactory(sockets),
      onMessage: (m) => received.push(m),
    });
    sock.connect();
    const fake = sockets[0]!;

    const seq = sock.send({
      type: 'op',
      opId: 'op-1',
      seq: 0,
      baseRevision: 0,
      ops: [],
    });
    expect(seq).toBe(1);
    expect(JSON.parse(fake.sent[0]!).seq).toBe(1);

    fake.emit('message', {
      data: JSON.stringify({ type: 'ack', opId: 'op-1', revision: 1 }),
    });
    expect(received[0]).toEqual({ type: 'ack', opId: 'op-1', revision: 1 });
  });
});
