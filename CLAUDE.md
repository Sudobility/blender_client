# CLAUDE.md — @sudobility/blender_client

Framework-agnostic REST + WebSocket transport for the Blender web viewer/editor API.
**No React, no Firebase, no state** — the host (`blender_lib`) injects an auth token and
owns sequencing/undo/sync. Part of the design in the `blender_plans` repo.

## Stack
- TypeScript (strict), ESM.
- Runtime peers include `@sudobility/blender_types`, `@sudobility/gltf_types`, `zod`.
- `lib` includes DOM (browser transport: fetch/WebSocket). `types: []` — no node types; the
  auth token and `fetch`/socket are injected so this stays env-agnostic.
- Build `vite build && tsc -p tsconfig.build.json`; vitest; eslint/prettier.
- Published `@sudobility/blender_client` to GitHub Packages via `Sudobility/workflows` CI.

## Layout
- `src/rest/` — `BlenderApiClient` (+ `BlenderApiError`). Validates with blender_types schemas.
- `src/ws/` — `BlenderSocket` over a local `SocketLike` interface.
- `src/test/` — `FakeSocket` for consumers' tests.

## Rules
- Pure transport. No zustand/react-query here (that's `blender_lib`); no Firebase SDK.
- Always parse responses/inbound messages through the blender_types Zod schemas.

## Git policy
Do not commit/push unless explicitly asked in the turn.
