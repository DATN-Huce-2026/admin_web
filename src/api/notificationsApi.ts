import type { AppNotification } from "../types/notification";
import { axiosClient } from "./axiosClient";

export const notificationsApi = {
  async list(params?: {
    unread_only?: boolean;
    skip?: number;
    limit?: number;
  }): Promise<AppNotification[]> {
    const { data } = await axiosClient.get<AppNotification[]>("/api/notifications", { params });
    return data;
  },

  async unreadCount(): Promise<number> {
    const { data } = await axiosClient.get<{ count: number }>("/api/notifications/unread-count");
    return data.count;
  },

  async markRead(notificationId: number): Promise<AppNotification> {
    const { data } = await axiosClient.post<AppNotification>(
      `/api/notifications/${notificationId}/read`,
    );
    return data;
  },

  async markAllRead(): Promise<number> {
    const { data } = await axiosClient.post<{ updated: number }>("/api/notifications/read-all");
    return data.updated;
  },
};
