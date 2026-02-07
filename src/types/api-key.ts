import { ID, Timestamp } from './common';

/**
 * Enum for API key statuses.
 */
export enum ApiKeyStatus {
  ACTIVE = 'ACTIVE',
  REVOKED = 'REVOKED',
  EXPIRED = 'EXPIRED',
}

/**
 * Represents a single API key entity.
 */
export interface ApiKey {
  id: ID;
  key: string; // The actual API key string
  name: string; // User-defined name for the key
  user_id: ID; // The ID of the user who owns this key
  api_repository_id: ID; // The ID of the API repository this key is for
  status: ApiKeyStatus;
  created_at: Timestamp;
  updated_at: Timestamp;
  expires_at?: Timestamp | null; // Optional expiration date
}

/**
 * Defines the payload for creating a new API key.
 */
export interface CreateApiKeyRequest {
  name: string;
  api_repository_id: ID;
  expires_at?: Timestamp | null;
}

/**
 * Defines the payload for partially updating an API key.
 */
export interface UpdateApiKeyRequest {
  name?: string;
  status?: ApiKeyStatus;
  expires_at?: Timestamp | null;
}

/**
 * Standard response wrapper for a single ApiKey instance.
 */
export interface ApiKeyResponse {
  data: ApiKey;
}

/**
 * Represents a paginated response of API keys.
 */
export interface PaginatedApiKeysResponse {
  data: ApiKey[];
  meta: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Defines the structure for a state management store related to API keys.
 */
export interface ApiKeyState {
  apiKeys: ApiKey[];
  currentApiKey: ApiKey | null;
  loading: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  fetchApiKeys: (repositoryId: ID) => Promise<void>;
  fetchApiKeyById: (repositoryId: ID, apiKeyId: ID) => Promise<void>;
  createApiKey: (repositoryId: ID, data: CreateApiKeyRequest) => Promise<void>;
  updateApiKey: (repositoryId: ID, apiKeyId: ID, data: UpdateApiKeyRequest) => Promise<void>;
  revokeApiKey: (repositoryId: ID, apiKeyId: ID) => Promise<void>;
  deleteApiKey: (repositoryId: ID, apiKeyId: ID) => Promise<void>; // Added missing method
  clearError: () => void;
}
