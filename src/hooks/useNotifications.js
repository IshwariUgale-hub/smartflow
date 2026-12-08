import { useState, useEffect, useCallback } from 'react';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/firebase';
import { notificationService } from '../services/notificationService';
import { useAuth } from './useAuth';

export function useNotifications() {
  const { isDemo, user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await notificationService.getNotifications(isDemo);
      setNotifications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo, user]);

  useEffect(() => {
    if (!user) return undefined;

    if (!isDemo && isFirebaseConfigured && db && user.organizationId) {
      const q = query(
        collection(db, 'notifications'),
        where('organizationId', '==', user.organizationId),
        orderBy('createdAt', 'desc')
      );
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          setNotifications(items);
          setLoading(false);
        },
        () => {
          fetchNotifications();
        }
      );
      return () => unsubscribe();
    }

    fetchNotifications();
    return undefined;
  }, [isDemo, user, fetchNotifications]);

  const markAsRead = async (id) => {
    await notificationService.markAsRead(isDemo, id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAllAsRead = async () => {
    await notificationService.markAllAsRead(isDemo);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refreshNotifications: fetchNotifications,
    markAsRead,
    markAllAsRead,
  };
}

export default useNotifications;
