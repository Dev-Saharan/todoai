import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getTodos, createTodo, updateTodo, deleteTodo, toggleTodoStatus, updateSubtask, getStats } from '../api/todosApi';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

const TodoContext = createContext(null);

export const TodoProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [todos, setTodos] = useState([]);
  const [stats, setStats] = useState({ total: 0, done: 0, inProgress: 0, todo: 0, urgent: 0, overdue: 0 });
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ status: '', priority: '', category: '', search: '' });
  const [activeView, setActiveView] = useState('all');

  const fetchTodos = useCallback(async (params = {}) => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await getTodos(params);
      setTodos(res.data.todos);
    } catch (err) {
      toast.error('Failed to fetch todos');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const fetchStats = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await getStats();
      setStats(res.data.stats);
    } catch (err) {
      console.error('Failed to fetch stats');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTodos(filters);
      fetchStats();
    }
  }, [isAuthenticated, fetchTodos, fetchStats]);

  const addTodo = useCallback(async (data) => {
    try {
      const res = await createTodo(data);
      setTodos(prev => [res.data.todo, ...prev]);
      fetchStats();
      toast.success('Task created!');
      return res.data.todo;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
      throw err;
    }
  }, [fetchStats]);

  const editTodo = useCallback(async (id, data) => {
    try {
      const res = await updateTodo(id, data);
      setTodos(prev => prev.map(t => t._id === id ? res.data.todo : t));
      fetchStats();
      toast.success('Task updated!');
      return res.data.todo;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
      throw err;
    }
  }, [fetchStats]);

  const removeTodo = useCallback(async (id) => {
    try {
      await deleteTodo(id);
      setTodos(prev => prev.filter(t => t._id !== id));
      fetchStats();
      toast.success('Task deleted');
    } catch (err) {
      toast.error('Failed to delete task');
    }
  }, [fetchStats]);

  const toggleStatus = useCallback(async (id, status) => {
    try {
      const res = await toggleTodoStatus(id, status);
      setTodos(prev => prev.map(t => t._id === id ? res.data.todo : t));
      fetchStats();
    } catch (err) {
      toast.error('Failed to update status');
    }
  }, [fetchStats]);

  const toggleSubtask = useCallback(async (todoId, subtaskId, completed) => {
    try {
      const res = await updateSubtask(todoId, subtaskId, { completed });
      setTodos(prev => prev.map(t => t._id === todoId ? res.data.todo : t));
    } catch (err) {
      toast.error('Failed to update subtask');
    }
  }, []);

  const applyFilters = useCallback((newFilters) => {
    const merged = { ...filters, ...newFilters };
    setFilters(merged);
    const cleanFilters = Object.fromEntries(Object.entries(merged).filter(([_, v]) => v));
    fetchTodos(cleanFilters);
  }, [filters, fetchTodos]);

  const refreshAll = useCallback(() => {
    const cleanFilters = Object.fromEntries(Object.entries(filters).filter(([_, v]) => v));
    fetchTodos(cleanFilters);
    fetchStats();
  }, [filters, fetchTodos, fetchStats]);

  return (
    <TodoContext.Provider value={{
      todos, stats, loading, filters, activeView, setActiveView,
      addTodo, editTodo, removeTodo, toggleStatus, toggleSubtask,
      applyFilters, refreshAll, fetchTodos,
    }}>
      {children}
    </TodoContext.Provider>
  );
};

export const useTodos = () => {
  const ctx = useContext(TodoContext);
  if (!ctx) throw new Error('useTodos must be used within TodoProvider');
  return ctx;
};
