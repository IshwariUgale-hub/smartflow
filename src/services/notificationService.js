import api from './api';
import { loadDemoState, saveDemoState } from './demoStore';

export const notificationService = {
  async getNotifications(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/notifications');
      return data.data;
    }
    return loadDemoState().notifications;
  },

  async markAsRead(isDemo, id) {
    if (!isDemo) {
      const { data } = await api.patch(`/notifications/${id}/read`);
      return data.data;
    }
    const state = loadDemoState();
    state.notifications = state.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n
    );
    saveDemoState(state);
    return state.notifications.find((n) => n.id === id);
  },

  async markAllAsRead(isDemo) {
    if (!isDemo) {
      const { data } = await api.patch('/notifications/read-all');
      return data.data;
    }
    const state = loadDemoState();
    state.notifications = state.notifications.map((n) => ({ ...n, isRead: true }));
    saveDemoState(state);
    return state.notifications;
  },
};
