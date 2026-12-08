import { useState, useEffect, useCallback } from 'react';
import { taskService } from '../services/taskService';
import { useAuth } from './useAuth';

export function useTasks() {
  const { isDemo, user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await taskService.getTasks(isDemo);
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo, user]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    setTasks,
    loading,
    error,
    refreshTasks: fetchTasks,
  };
}

export default useTasks;
