import {
  SceneSchema,
  SceneSummarySchema,
  DocumentResponseSchema,
  ImportBlendResponseSchema,
  ExportResponseSchema,
  VersionSchema,
  ApiErrorSchema,
  type Scene,
  type SceneSummary,
  type DocumentResponse,
  type ImportBlendResponse,
  type ExportResponse,
  type Version,
  type CreateSceneRequest,
  type CreateVersionRequest,
  type ApiError,
} from '@sudobility/blender_types';
import { z } from 'zod';

/** Returns a bearer token for the current user, or null when signed out. */
export type TokenProvider = () => string | null | Promise<string | null>;

export interface BlenderApiClientOptions {
  baseUrl: string;
  getToken?: TokenProvider;
  /** Injected for tests/non-browser envs; defaults to global fetch. */
  fetch?: typeof fetch;
}

export class BlenderApiError extends Error {
  constructor(readonly payload: ApiError) {
    super(payload.message);
    this.name = 'BlenderApiError';
  }
}

/**
 * Framework-agnostic REST client for blender_api. The host supplies `getToken`
 * (e.g. a Firebase ID token); this layer knows nothing about Firebase.
 */
export class BlenderApiClient {
  private readonly baseUrl: string;
  private readonly getToken?: TokenProvider;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: BlenderApiClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '');
    this.getToken = opts.getToken;
    this.fetchImpl = opts.fetch ?? ((input, init) => fetch(input, init));
  }

  async sessionToken(): Promise<string> {
    return (await this.getToken?.()) ?? '';
  }
  private async response(path: string, init?: RequestInit): Promise<Response> {
    const token = await this.sessionToken();
    const headers = new Headers(init?.headers);
    if (typeof init?.body === 'string')
      headers.set('content-type', 'application/json');
    if (token) headers.set('authorization', 'Bearer ' + token);
    const res = await this.fetchImpl(this.baseUrl + path, { ...init, headers });
    if (!res.ok) {
      const error = ApiErrorSchema.safeParse(
        await res.json().catch(() => null)
      );
      throw new BlenderApiError(
        error.success
          ? error.data
          : { code: 'INTERNAL', message: res.statusText, status: res.status }
      );
    }
    return res;
  }
  private async request<T>(
    path: string,
    schema: z.ZodType<T>,
    init?: RequestInit
  ): Promise<T> {
    const res = await this.response(path, init);
    return schema.parse(await res.json());
  }
  importWorld(file: File, name?: string): Promise<ImportBlendResponse> {
    const data = new FormData();
    data.set('file', file);
    if (name) data.set('name', name);
    return this.request('/scenes/import', ImportBlendResponseSchema, {
      method: 'POST',
      body: data,
    });
  }
  async downloadBlend(
    sceneId: string,
    revision: number,
    clip: number,
    camera?: string
  ): Promise<Blob> {
    const result = await this.request(
      `/scenes/${sceneId}/export`,
      ExportResponseSchema,
      { method: 'POST', body: JSON.stringify({ revision, clip, camera }) }
    );
    return (await this.response(`/jobs/${result.jobId}/file`)).blob();
  }

  listScenes(): Promise<SceneSummary[]> {
    return this.request('/scenes', z.array(SceneSummarySchema));
  }

  getScene(id: string): Promise<Scene> {
    return this.request(`/scenes/${id}`, SceneSchema);
  }

  createScene(body: CreateSceneRequest): Promise<Scene> {
    return this.request('/scenes', SceneSchema, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  importBlend(sceneId: string, blendRef: string): Promise<ImportBlendResponse> {
    return this.request(
      `/scenes/${sceneId}/import`,
      ImportBlendResponseSchema,
      {
        method: 'POST',
        body: JSON.stringify({ blendRef }),
      }
    );
  }

  getDocument(sceneId: string): Promise<DocumentResponse> {
    return this.request(`/scenes/${sceneId}/document`, DocumentResponseSchema);
  }

  exportBlend(sceneId: string, revision?: number): Promise<ExportResponse> {
    return this.request(`/scenes/${sceneId}/export`, ExportResponseSchema, {
      method: 'POST',
      body: JSON.stringify({ revision }),
    });
  }

  listVersions(sceneId: string): Promise<Version[]> {
    return this.request(`/scenes/${sceneId}/versions`, z.array(VersionSchema));
  }

  createVersion(sceneId: string, body: CreateVersionRequest): Promise<Version> {
    return this.request(`/scenes/${sceneId}/versions`, VersionSchema, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }
}
