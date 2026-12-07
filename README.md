# @sudobility/blender_client

Framework-agnostic transport for the Blender web viewer/editor API. No React, no Firebase,
no state — the host (`@sudobility/blender_lib`) injects an auth token and owns
sequencing/undo/sync.

## Exports

- `BlenderApiClient` — typed REST client (scenes, documents, import/export, versions).
  Takes `getToken` (e.g. a Firebase ID token) and an optional `fetch` for tests/SSR.
  Validates responses with the `@sudobility/blender_types` Zod schemas; throws
  `BlenderApiError` on non-2xx.
- `BlenderSocket` — edit-op WebSocket client. Serializes `ClientMessage`s, parses
  `ServerMessage`s. Uses a local `SocketLike` interface (no DOM dependency) so it runs in
  the browser or under Node `ws`.
- `./test` — `FakeSocket` + `fakeSocketFactory`.

Requires a `.npmrc` with `@sudobility:registry=https://npm.pkg.github.com` and a
`read:packages` token.
