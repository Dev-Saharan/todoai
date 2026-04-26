const { GoogleGenerativeAI } = require('@google/generative-ai');
const Todo = require('../models/Todo');

const getGenAI = () => {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY not configured');
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
};

const getModel = () => {
  const genAI = getGenAI();
  return genAI.getGenerativeModel({ model: 'gemini-flash-latest' });
};

// @desc    Get AI task suggestions based on existing todos
// @route   POST /api/ai/suggest
const getSuggestions = async (req, res) => {
  try {
    const todos = await Todo.find({ userId: req.user._id }).sort('-createdAt').limit(20);
    const todoList = todos.map(t => `- ${t.title} (${t.priority}, ${t.status})`).join('\n');

    const model = getModel();
    const prompt = `You are a productivity assistant. Based on the following todo list, suggest 5 new tasks that the user might have forgotten or should add. Return ONLY a valid JSON array of task objects.

Current tasks:
${todoList || 'No tasks yet'}

Return format (JSON array only, no markdown, no explanation):
[
  {
    "title": "Task title",
    "description": "Brief description",
    "priority": "low|medium|high|urgent",
    "category": "Category name",
    "tags": ["tag1", "tag2"]
  }
]`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const cleanedText = text.replace(/```json\n?|\n?```/g, '').trim();
    const suggestions = JSON.parse(cleanedText);

    res.json({ success: true, suggestions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'AI service error' });
  }
};

// @desc    Break down a task into subtasks
// @route   POST /api/ai/breakdown
const breakdownTask = async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Title is required' });

    const model = getModel();
    const prompt = `You are a productivity assistant. Break down the following task into 3-7 actionable subtasks.

Task: ${title}
${description ? `Description: ${description}` : ''}

Return ONLY a valid JSON array of subtask objects (no markdown, no explanation):
[
  { "title": "Subtask title" },
  { "title": "Another subtask" }
]`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const cleanedText = text.replace(/```json\n?|\n?```/g, '').trim();
    const subtasks = JSON.parse(cleanedText);

    res.json({ success: true, subtasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'AI service error' });
  }
};

// @desc    Parse natural language into a structured task
// @route   POST /api/ai/parse
const parseNaturalLanguage = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: 'Text is required' });

    const model = getModel();
    const now = new Date().toISOString();
    const prompt = `You are a task parser. Current datetime: ${now}. Parse the following natural language input into a structured task object.

Input: "${text}"

Return ONLY a valid JSON object (no markdown, no explanation):
{
  "title": "Task title",
  "description": "Description or empty string",
  "priority": "low|medium|high|urgent",
  "category": "Category",
  "dueDate": "ISO 8601 date string or null",
  "tags": ["tag1"]
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    const cleanedText = responseText.replace(/```json\n?|\n?```/g, '').trim();
    const task = JSON.parse(cleanedText);

    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'AI service error' });
  }
};

// @desc    Get weekly productivity insights
// @route   GET /api/ai/insights
const getInsights = async (req, res) => {
  try {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const [allTodos, recentlyDone, overdue, urgent] = await Promise.all([
      Todo.find({ userId: req.user._id }),
      Todo.find({ userId: req.user._id, status: 'done', updatedAt: { $gte: oneWeekAgo } }),
      Todo.find({ userId: req.user._id, dueDate: { $lt: new Date() }, status: { $ne: 'done' } }),
      Todo.find({ userId: req.user._id, priority: 'urgent', status: { $ne: 'done' } }),
    ]);

    const categories = {};
    allTodos.forEach(t => {
      categories[t.category] = (categories[t.category] || 0) + 1;
    });

    const model = getModel();
    const prompt = `You are a productivity coach. Analyze these stats and give insights.

Stats:
- Total tasks: ${allTodos.length}
- Completed this week: ${recentlyDone.length}
- Overdue: ${overdue.length}
- Urgent pending: ${urgent.length}
- Top categories: ${Object.entries(categories).sort((a,b) => b[1]-a[1]).slice(0,3).map(([k,v]) => `${k}(${v})`).join(', ')}

Provide a short, encouraging productivity analysis. Return ONLY a valid JSON object:
{
  "score": <number 0-100>,
  "headline": "Short catchy headline",
  "summary": "2-3 sentence analysis",
  "tips": ["Tip 1", "Tip 2", "Tip 3"],
  "focusArea": "The one area to focus on most"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const cleanedText = text.replace(/```json\n?|\n?```/g, '').trim();
    const insights = JSON.parse(cleanedText);

    res.json({ success: true, insights, rawStats: { total: allTodos.length, doneThisWeek: recentlyDone.length, overdue: overdue.length, urgent: urgent.length } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'AI service error' });
  }
};

// @desc    AI chat assistant
// @route   POST /api/ai/chat
const chat = async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Message is required' });

    const todos = await Todo.find({ userId: req.user._id }).sort('-createdAt').limit(10);
    const todoContext = todos.map(t => `- [${t.status}] ${t.title} (${t.priority})`).join('\n');

    const model = getModel();
    const systemContext = `You are an AI productivity assistant for a Todo app. You help users manage tasks, plan their day, and stay productive. Be concise, friendly, and actionable.

User's current tasks:
${todoContext || 'No tasks yet'}

Current time: ${new Date().toLocaleString()}`;

    const historyText = history.slice(-6).map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join('\n');
    const fullPrompt = `${systemContext}\n\n${historyText}\nUser: ${message}\nAssistant:`;

    const result = await model.generateContent(fullPrompt);
    const reply = result.response.text().trim();

    res.json({ success: true, reply });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'AI service error' });
  }
};

module.exports = { getSuggestions, breakdownTask, parseNaturalLanguage, getInsights, chat };
