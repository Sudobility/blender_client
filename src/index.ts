/**
 * @sudobility/blender_client
 *
 * Framework-agnostic transport for the Blender web viewer/editor API: a REST
 * client (BlenderApiClient) and an edit-op WebSocket client (BlenderSocket).
 * No React, no Firebase, no state — the host (blender_lib) injects an auth
 * token and owns sequencing/undo/sync.
 */
export {
  BlenderApiClient,
  BlenderApiError,
  type BlenderApiClientOptions,
  type TokenProvider,
} from './rest/index.js';
export {
  BlenderSocket,
  type BlenderSocketOptions,
  type SocketLike,
  type SocketFactory,
} from './ws/index.js';
