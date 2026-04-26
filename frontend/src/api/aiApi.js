import API from './axios';

export const getSuggestions = () => API.post('/ai/suggest');
export const breakdownTask = (data) => API.post('/ai/breakdown', data);
export const parseNaturalLanguage = (text) => API.post('/ai/parse', { text });
export const getInsights = () => API.get('/ai/insights');
export const chatWithAI = (message, history) => API.post('/ai/chat', { message, history });
