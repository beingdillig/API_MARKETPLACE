import { apiClient } from '../config/api';
import { ID, ApiError, PaginatedResponse } from '../types/common';

/**
 * @interface Notification
 * Defines the structure of a notification entity.
 * This interface is defined locally as there is no `src/types/notification.ts` in the blueprint.
 * If a backend API for notifications is implemented, this type should be moved to `src/types/notification.ts`.
 */
interface Notification {
  id: ID;
  user_id: ID;
  type: 'info' | 'warning' | 'error' | 'success' | 'api_key_expiry' | 'repository_update' | 'usage_alert' | string;
  message: string;
  read: boolean;
  created_at: string; // Timestamp
  updated_at: string; // Timestamp
  // Optional data related to the notification, e.g., { apiKeyId: 123 }
  data?: Record<string, any>;
}

/**
 * @type PaginatedNotificationsResponse
 * Type alias for a paginated list of Notification objects.
 */
type PaginatedNotificationsResponse = PaginatedResponse<Notification>;

/**
 * @interface FetchNotificationsFilters
 * Defines optional filters for fetching notifications.
 */
interface FetchNotificationsFilters {
  read?: boolean;
  type?: Notification['type'];
  page?: number;
  perPage?: number;
}

/**
 * @constant BASE_URL
 * The base URL for the notification API endpoints.
 * This is an assumed endpoint as no specific backend documentation for notifications was provided.
 */
const BASE_URL = '/api/v1/notifications';

/**
 * @constant notificationService
 * An object encapsulating API interaction methods for notification functionalities.
 * This service assumes a RESTful API for managing user notifications.
 */
export const notificationService = {
  /**
   * Fetches a paginated list of notifications for the authenticated user.
   * Assumes a GET /api/v1/notifications endpoint.
   * @param filters Optional filters for notifications (e.g., read status, type, pagination).
   * @returns A promise that resolves to a paginated list of notifications.
   * @throws ApiError if the request fails.
   */
  async fetchNotifications(filters?: FetchNotificationsFilters): Promise<PaginatedNotificationsResponse> {
    try {
      const params = {
        page: filters?.page || 1,
        per_page: filters?.perPage || 10,
        ...(filters?.read !== undefined && { read: filters.read }),
        ...(filters?.type && { type: filters.type }),
      };
      const response = await apiClient.get<PaginatedNotificationsResponse>(BASE_URL, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error as ApiError;
    }
  },

  /**
   * Fetches a single notification by its ID.
   * Assumes a GET /api/v1/notifications/{notificationId} endpoint.
   * @param notificationId The ID of the notification to fetch.
   * @returns A promise that resolves to the notification.
   * @throws ApiError if the request fails.
   */
  async fetchNotificationById(notificationId: ID): Promise<Notification> {
    try {
      // Assumes the backend wraps single resource responses in a 'data' key, consistent with other services.
      const response = await apiClient.get<{ data: Notification }>(`${BASE_URL}/${notificationId}`);
      return response.data.data;
    } catch (error) {
      console.error(`Error fetching notification with ID ${notificationId}:`, error);
      throw error as ApiError;
    }
  },

  /**
   * Marks one or more notifications as read.
   * Assumes a PATCH /api/v1/notifications/mark-read endpoint that accepts an array of notification IDs.
   * @param notificationIds An array of notification IDs to mark as read.
   * @returns A promise that resolves when the operation is successful.
   * @throws ApiError if the request fails.
   */
  async markNotificationsAsRead(notificationIds: ID[]): Promise<void> {
    try {
      await apiClient.patch(`${BASE_URL}/mark-read`, { notification_ids: notificationIds });
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      throw error as ApiError;
    }
  },

  /**
   * Deletes one or more notifications.
   * Assumes a DELETE /api/v1/notifications endpoint that accepts an array of notification IDs in the request body.
   * @param notificationIds An array of notification IDs to delete.
   * @returns A promise that resolves when the operation is successful.
   * @throws ApiError if the request fails.
   */
  async deleteNotifications(notificationIds: ID[]): Promise<void> {
    try {
      // Using `data` property for DELETE request body, which Axios supports.
      await apiClient.delete(BASE_URL, { data: { notification_ids: notificationIds } });
    } catch (error) {
      console.error('Error deleting notifications:', error);
      throw error as ApiError;
    }
  },

  // Future consideration: A method for subscribing to real-time notifications (e.g., via WebSockets).
  // This would typically involve a different client library (e.g., Socket.IO) and not Axios.
  // subscribeToNotifications: (callback: (notification: Notification) => void) => {
  //   console.warn('Real-time notification subscription not implemented via Axios.');
  //   // Example placeholder for WebSocket integration:
  //   // const socket = new WebSocket('ws://localhost:8000/ws/notifications');
  //   // socket.onmessage = (event) => {
  //   //   const notification = JSON.parse(event.data);
  //   //   callback(notification);
  //   // };
  //   // return () => socket.close(); // Cleanup function
  // },
};