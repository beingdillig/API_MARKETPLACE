import { useState, useCallback } from 'react';
import { apiClient } from '../config/api';
import { ApiError, LoadingState } from '../types/common';
import { AxiosRequestConfig, AxiosResponse } from 'axios';

interface UseApiResult<T> {
  /** The data returned from the last successful API request. */
  data: T | null;
  /** The current loading state of the API request. */
  loading: LoadingState;
  /** Any error encountered during the API request. */
  error: ApiError | null;
  /**
   * Makes a generic API request.
   * @param method The HTTP method (e.g., 'get', 'post').
   * @param url The API endpoint URL.
   * @param requestData The request body data (for 'post', 'put', 'patch').
   * @param config Axios request configuration.
   * @returns A promise that resolves with the response data or null on error.
   */
  request: <R = T, D = any>(
    method: 'get' | 'post' | 'put' | 'delete' | 'patch',
    url: string,
    requestData?: D,
    config?: AxiosRequestConfig
  ) => Promise<R | null>;
  /**
   * Makes a GET request.
   * @param url The API endpoint URL.
   * @param config Axios request configuration.
   * @returns A promise that resolves with the response data or null on error.
   */
  get: <R = T>(url: string, config?: AxiosRequestConfig) => Promise<R | null>;
  /**
   * Makes a POST request.
   * @param url The API endpoint URL.
   * @param data The request body data.
   * @param config Axios request configuration.
   * @returns A promise that resolves with the response data or null on error.
   */
  post: <R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig) => Promise<R | null>;
  /**
   * Makes a PUT request.
   * @param url The API endpoint URL.
   * @param data The request body data.
   * @param config Axios request configuration.
   * @returns A promise that resolves with the response data or null on error.
   */
  put: <R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig) => Promise<R | null>;
  /**
   * Makes a DELETE request.
   * @param url The API endpoint URL.
   * @param config Axios request configuration.
   * @returns A promise that resolves with the response data or null on error.
   */
  del: <R = T>(url: string, config?: AxiosRequestConfig) => Promise<R | null>;
  /**
   * Makes a PATCH request.
   * @param url The API endpoint URL.
   * @param data The request body data.
   * @param config Axios request configuration.
   * @returns A promise that resolves with the response data or null on error.
   */
  patch: <R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig) => Promise<R | null>;
  /** Clears any existing error state. */
  clearError: () => void;
  /** Clears any existing data state. */
  clearData: () => void;
}

/**
 * A custom React hook for making API requests with Axios, managing loading, data, and error states.
 * @template T The expected type of the response data for the hook's `data` state.
 * @returns An object containing the data, loading state, error, and functions to make API requests.
 */
export function useApi<T = any>(): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<LoadingState>('idle');
  const [error, setError] = useState<ApiError | null>(null);

  const clearError = useCallback(() => setError(null), []);
  const clearData = useCallback(() => setData(null), []);

  const request = useCallback(
    async <R = T, D = any>(
      method: 'get' | 'post' | 'put' | 'delete' | 'patch',
      url: string,
      requestData?: D,
      config?: AxiosRequestConfig
    ): Promise<R | null> => {
      setLoading('loading');
      setError(null); // Clear previous errors on new request
      try {
        let response: AxiosResponse<R>;
        switch (method) {
          case 'get':
            response = await apiClient.get<R>(url, config);
            break;
          case 'post':
            response = await apiClient.post<R>(url, requestData, config);
            break;
          case 'put':
            response = await apiClient.put<R>(url, requestData, config);
            break;
          case 'delete':
            response = await apiClient.delete<R>(url, config);
            break;
          case 'patch':
            response = await apiClient.patch<R>(url, requestData, config);
            break;
          default:
            throw new Error(`Unsupported HTTP method: ${method}`);
        }
        setData(response.data as T); // Update the hook's main data state
        setLoading('success');
        return response.data;
      } catch (err: any) {
        setLoading('error');
        const apiError: ApiError = {
          message: err.response?.data?.message || err.message || 'An unexpected error occurred',
          statusCode: err.response?.status,
          errors: err.response?.data?.errors,
        };
        setError(apiError);
        return null;
      }
    },
    []
  );

  // Helper functions for specific HTTP methods, leveraging the generic 'request' function
  const get = useCallback(
    <R = T>(url: string, config?: AxiosRequestConfig) => request<R>('get', url, undefined, config),
    [request]
  );

  const post = useCallback(
    <R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig) =>
      request<R, D>('post', url, data, config),
    [request]
  );

  const put = useCallback(
    <R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig) =>
      request<R, D>('put', url, data, config),
    [request]
  );

  const del = useCallback(
    <R = T>(url: string, config?: AxiosRequestConfig) => request<R>('delete', url, undefined, config),
    [request]
  );

  const patch = useCallback(
    <R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig) =>
      request<R, D>('patch', url, data, config),
    [request]
  );

  return { data, loading, error, request, get, post, put, del, patch, clearError, clearData };
}
