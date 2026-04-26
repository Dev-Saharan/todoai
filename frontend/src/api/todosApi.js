import API from './axios';

export const getTodos = (params) => API.get('/todos', { params });
export const createTodo = (data) => API.post('/todos', data);
export const updateTodo = (id, data) => API.put(`/todos/${id}`, data);
export const deleteTodo = (id) => API.delete(`/todos/${id}`);
export const toggleTodoStatus = (id, status) => API.patch(`/todos/${id}/status`, { status });
export const updateSubtask = (todoId, subtaskId, data) => API.patch(`/todos/${todoId}/subtasks/${subtaskId}`, data);
export const getStats = () => API.get('/todos/stats');
