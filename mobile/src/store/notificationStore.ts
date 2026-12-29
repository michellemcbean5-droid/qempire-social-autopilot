import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info' | 'critical';
  title: string;
  message: string;
  platformId?: string;
  postId?: string;
  timestamp: string;
  read: boolean;
  action?: {
    label: string;
    screen: string;
    params?: Record<string, any>;
  };
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  
  // Actions
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  dismissNotification: (id: string) => void;
  clearAll: () => void;
  getUnread: () => Notification[];
  getRecent: (limit?: number) => Notification[];
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: [],
      unreadCount: 0,

      addNotification: (notification) => {
        const newNotification: Notification = {
          ...notification,
          id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
          timestamp: new Date().toISOString(),
          read: false,
        };

        set(state => {
          const notifications = [newNotification, ...state.notifications].slice(0, 100); // Keep last 100
          return {
            notifications,
            // Recompute from the capped list — a bare +1 desynced the
            // badge whenever the 100-item cap dropped an unread item.
            unreadCount: notifications.filter(n => !n.read).length,
          };
        });
      },

      markAsRead: (id) => {
        set(state => {
          const notification = state.notifications.find(n => n.id === id);
          if (notification && !notification.read) {
            return {
              notifications: state.notifications.map(n => 
                n.id === id ? { ...n, read: true } : n
              ),
              unreadCount: Math.max(0, state.unreadCount - 1),
            };
          }
          return state;
        });
      },

      markAllAsRead: () => {
        set(state => ({
          notifications: state.notifications.map(n => ({ ...n, read: true })),
          unreadCount: 0,
        }));
      },

      dismissNotification: (id) => {
        set(state => {
          const notification = state.notifications.find(n => n.id === id);
          const unreadCount = notification && !notification.read 
            ? Math.max(0, state.unreadCount - 1) 
            : state.unreadCount;
          
          return {
            notifications: state.notifications.filter(n => n.id !== id),
            unreadCount,
          };
        });
      },

      clearAll: () => {
        set({ notifications: [], unreadCount: 0 });
      },

      getUnread: () => {
        return get().notifications.filter(n => !n.read);
      },

      getRecent: (limit = 10) => {
        return get().notifications.slice(0, limit);
      },
    }),
    {
      name: 'notification-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
