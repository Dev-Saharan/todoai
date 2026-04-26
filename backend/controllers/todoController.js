const Todo = require('../models/Todo');

// @desc    Get all todos for user
// @route   GET /api/todos
const getTodos = async (req, res) => {
  try {
    const { status, priority, category, search, sort = '-createdAt' } = req.query;
    const filter = { userId: req.user._id };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const todos = await Todo.find(filter).sort(sort);
    res.json({ success: true, count: todos.length, todos });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create todo
// @route   POST /api/todos
const createTodo = async (req, res) => {
  try {
    const { title, description, priority, status, category, dueDate, subtasks, tags, aiSuggested } = req.body;

    if (!title) return res.status(400).json({ success: false, message: 'Title is required' });

    const todo = await Todo.create({
      userId: req.user._id,
      title,
      description,
      priority,
      status,
      category,
      dueDate,
      subtasks,
      tags,
      aiSuggested: aiSuggested || false,
    });

    res.status(201).json({ success: true, todo });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update todo
// @route   PUT /api/todos/:id
const updateTodo = async (req, res) => {
  try {
    const todo = await Todo.findOne({ _id: req.params.id, userId: req.user._id });
    if (!todo) return res.status(404).json({ success: false, message: 'Todo not found' });

    const updated = await Todo.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, todo: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete todo
// @route   DELETE /api/todos/:id
const deleteTodo = async (req, res) => {
  try {
    const todo = await Todo.findOne({ _id: req.params.id, userId: req.user._id });
    if (!todo) return res.status(404).json({ success: false, message: 'Todo not found' });

    await Todo.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Todo deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle todo status
// @route   PATCH /api/todos/:id/status
const toggleStatus = async (req, res) => {
  try {
    const todo = await Todo.findOne({ _id: req.params.id, userId: req.user._id });
    if (!todo) return res.status(404).json({ success: false, message: 'Todo not found' });

    const statusCycle = { 'todo': 'in-progress', 'in-progress': 'done', 'done': 'todo' };
    todo.status = req.body.status || statusCycle[todo.status];
    await todo.save();

    res.json({ success: true, todo });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update subtask
// @route   PATCH /api/todos/:id/subtasks/:subtaskId
const updateSubtask = async (req, res) => {
  try {
    const todo = await Todo.findOne({ _id: req.params.id, userId: req.user._id });
    if (!todo) return res.status(404).json({ success: false, message: 'Todo not found' });

    const subtask = todo.subtasks.id(req.params.subtaskId);
    if (!subtask) return res.status(404).json({ success: false, message: 'Subtask not found' });

    subtask.completed = req.body.completed !== undefined ? req.body.completed : subtask.completed;
    subtask.title = req.body.title || subtask.title;
    await todo.save();

    res.json({ success: true, todo });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get stats
// @route   GET /api/todos/stats
const getStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const [total, done, inProgress, todo, urgent, overdue] = await Promise.all([
      Todo.countDocuments({ userId }),
      Todo.countDocuments({ userId, status: 'done' }),
      Todo.countDocuments({ userId, status: 'in-progress' }),
      Todo.countDocuments({ userId, status: 'todo' }),
      Todo.countDocuments({ userId, priority: 'urgent' }),
      Todo.countDocuments({ userId, dueDate: { $lt: new Date() }, status: { $ne: 'done' } }),
    ]);

    res.json({ success: true, stats: { total, done, inProgress, todo, urgent, overdue } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getTodos, createTodo, updateTodo, deleteTodo, toggleStatus, updateSubtask, getStats };
