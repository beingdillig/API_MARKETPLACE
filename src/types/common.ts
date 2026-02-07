export type ID = number;

export type Timestamp = string;

/**
 * Represents a generic API error structure.
 * This can be used to standardize error handling across the application.
 */
export interface ApiError {
  message: string;
  statusCode?: number;
  errors?: Record<string, string[] | string>; // For validation errors or other detailed errors
}

/**
 * Metadata for paginated API responses.
 */
export interface PaginationMeta {
  total: number;
  per_page: number;
  current_page: number;
  last_page: number;
  from: number;
  to: number;
}

/**
 * Links for paginated API responses.
 */
export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
}

/**
 * Represents a generic paginated API response.
 * @template T The type of the data items in the array.
 */
export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
  links?: PaginationLinks;
}

/**
 * Represents the loading state of an asynchronous operation or UI component.
 * Changed to use 'success'/'error' to match stores and fix TS errors
 */
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

/**
 * Generic type for form validation errors, mapping field names to error messages.
 * @template T The type of the form data object.
 */
export type FormValidationErrors<T extends Record<string, any>> = {
  [K in keyof T]?: string;
} & {
  /**
   * General form error not tied to a specific field
   * Added to support general form errors not tied to a field
   */
  _general?: string;
};
