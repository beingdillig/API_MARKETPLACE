import { ID, Timestamp, PaginatedResponse, LoadingState, ApiError } from './common';

/**
 * Enum for the status of an API Repository.
 */
export enum ApiRepositoryStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  DEPRECATED = 'deprecated',
  ARCHIVED = 'archived',
}

/**
 * Enum for the visibility of an API Repository.
 */
export enum ApiRepositoryVisibility {
  PUBLIC = 'public',
  PRIVATE = 'private',
}

/**
 * Represents a single API Repository in the marketplace.
 */
export interface ApiRepository {
  id: ID;
  owner_id: ID; // The ID of the user who owns this API repository
  name: string;
  slug: string; // A URL-friendly unique identifier for the repository
  description: string; // A brief description of the API
  base_url: string; // The base URL where the API endpoints are hosted
  openapi_spec: string; // The OpenAPI/Swagger specification (JSON string or URL)
  documentation_markdown: string; // Detailed documentation in Markdown format (e.g., README)
  status: ApiRepositoryStatus;
  visibility: ApiRepositoryVisibility;
  tags: string[]; // Keywords for discovery and categorization
  created_at: Timestamp;
  updated_at: Timestamp;
}

/**
 * Request body for creating a new API Repository.
 */
export interface CreateApiRepositoryRequest {
  name: string;
  description: string;
  base_url: string;
  openapi_spec: string;
  documentation_markdown: string;
  status?: ApiRepositoryStatus; // Defaults to DRAFT if not provided
  visibility?: ApiRepositoryVisibility; // Defaults to PUBLIC if not provided
  tags?: string[];
}

/**
 * Request body for updating an existing API Repository.
 * All fields are optional for partial updates.
 */
export interface UpdateApiRepositoryRequest {
  name?: string;
  description?: string;
  base_url?: string;
  openapi_spec?: string;
  documentation_markdown?: string;
  status?: ApiRepositoryStatus;
  visibility?: ApiRepositoryVisibility;
  tags?: string[];
}

/**
 * Represents the response structure for a single API Repository.
 */
export interface ApiRepositoryResponse {
  data: ApiRepository;
}

/**
 * Represents a paginated list of API Repositories.
 */
export type PaginatedApiRepositoriesResponse = PaginatedResponse<ApiRepository>;

/**
 * Defines the state and actions for an API Repository management store (e.g., Zustand).
 */
export interface ApiRepositoryState {
  repositories: ApiRepository[];
  currentRepository: ApiRepository | null;
  loading: LoadingState;
  error: ApiError | null;
  fetchApiRepositories: (params?: Record<string, any>) => Promise<void>;
  fetchRepositoryById: (id: ID) => Promise<void>;
  createRepository: (data: CreateApiRepositoryRequest) => Promise<ApiRepository | null>;
  updateRepository: (id: ID, data: UpdateApiRepositoryRequest) => Promise<ApiRepository | null>;
  deleteRepository: (id: ID) => Promise<void>;
  clearError: () => void;
}