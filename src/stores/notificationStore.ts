import { create } from "zustand";

export type NotificationType = "info" | "warning" | "error";

export interface NotificationAction {
  label: string;
  run: () => void;
}// NotificationAction

interface Notification {
  id: string;
  message: string;
  type: NotificationType;
  action?: NotificationAction;
  title?: string;
}// Notification

interface NotificationStore {
  notifications: Notification[];
  add: (message: string, type?: NotificationType, action?: NotificationAction, title?: string) => void;
  remove: (id: string) => void;
}// NotificationStore

export const useNotificationStore = create<NotificationStore>((set) => ({
  notifications: [],

  add: (message, type = "info", action, title) => {
    const id = Math.random().toString(36).slice(2, 9);
    set((s) => ({ notifications: [...s.notifications, { id, message, type, action, title }] }));
    if (!action) {
      setTimeout(() => {
        set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) }));
      }, 4500);
    }
  },

  remove: (id) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
}));// useNotificationStore
