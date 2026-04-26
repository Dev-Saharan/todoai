import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Plus, Trash2, Wand2, Loader } from 'lucide-react';
import { useTodos } from '../context/TodoContext';
import { breakdownTask, parseNaturalLanguage } from '../api/aiApi';
import toast from 'react-hot-toast';

const priorities = ['low', 'medium', 'high', 'urgent'];
const statuses = ['todo', 'in-progress', 'done'];
const categories = ['General', 'Work', 'Personal', 'Health', 'Learning', 'Finance', 'Shopping', 'Other'];

const defaultForm = {
  title: '', description: '', priority: 'medium', status: 'todo',
  category: 'General', dueDate: '', subtasks: [], tags: [],
};

const TodoModal = ({ isOpen, onClose, existingTodo = null }) => {
  const { addTodo, editTodo } = useTodos();
  const [form, setForm] = useState(defaultForm);
  const [nlInput, setNlInput] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [newTag, setNewTag] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('manual'); // 'manual' | 'ai'

  useEffect(() => {
    if (existingTodo) {
      setForm({
        title: existingTodo.title || '',
        description: existingTodo.description || '',
        priority: existingTodo.priority || 'medium',
        status: existingTodo.status || 'todo',
        category: existingTodo.category || 'General',
        dueDate: existingTodo.dueDate ? existingTodo.dueDate.split('T')[0] : '',
        subtasks: existingTodo.subtasks || [],
        tags: existingTodo.tags || [],
      });
    } else {
      setForm(defaultForm);
    }
    setNlInput('');
  }, [existingTodo, isOpen]);

  const handleAIParse = async () => {
    if (!nlInput.trim()) return toast.error('Enter a description first');
    setAiLoading(true);
    try {
      const res = await parseNaturalLanguage(nlInput);
      const parsed = res.data.task;
      setForm(p => ({
        ...p,
        title: parsed.title || p.title,
        description: parsed.description || p.description,
        priority: parsed.priority || p.priority,
        category: parsed.category || p.category,
        dueDate: parsed.dueDate ? new Date(parsed.dueDate).toISOString().split('T')[0] : p.dueDate,
        tags: parsed.tags || p.tags,
      }));
      setActiveTab('manual');
      toast.success('AI parsed your task! ✨');
    } catch (err) {
      toast.error('AI parsing failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAIBreakdown = async () => {
    if (!form.title) return toast.error('Enter a title first');
    setAiLoading(true);
    try {
      const res = await breakdownTask({ title: form.title, description: form.description });
      const newSubtasks = res.data.subtasks.map(st => ({
        _id: Date.now() + Math.random(),
        title: st.title,
        completed: false,
      }));
      setForm(p => ({ ...p, subtasks: [...p.subtasks, ...newSubtasks] }));
      toast.success('AI generated subtasks! ✨');
    } catch (err) {
      toast.error('AI breakdown failed');
    } finally {
      setAiLoading(false);
    }
  };

  const addSubtask = () => {
    if (!newSubtask.trim()) return;
    setForm(p => ({
      ...p,
      subtasks: [...p.subtasks, { _id: Date.now(), title: newSubtask.trim(), completed: false }],
    }));
    setNewSubtask('');
  };

  const removeSubtask = (id) => setForm(p => ({ ...p, subtasks: p.subtasks.filter(st => st._id !== id) }));

  const addTag = () => {
    if (!newTag.trim() || form.tags.includes(newTag.trim())) return;
    setForm(p => ({ ...p, tags: [...p.tags, newTag.trim()] }));
    setNewTag('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Title is required');
    setLoading(true);
    try {
      const payload = {
        ...form,
        dueDate: form.dueDate || null,
        subtasks: form.subtasks.map(st => ({ title: st.title, completed: st.completed })),
      };
      if (existingTodo) {
        await editTodo(existingTodo._id, payload);
      } else {
        await addTodo(payload);
      }
      onClose();
    } catch (err) {
      // handled in context
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-xl glass rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 pb-4 border-b border-white/5">
              <h2 className="text-lg font-bold text-white">{existingTodo ? 'Edit Task' : 'New Task'}</h2>
              <div className="flex items-center gap-2">
                {/* AI / Manual tabs */}
                <div className="flex glass rounded-xl p-1 gap-1">
                  <button
                    id="tab-manual"
                    onClick={() => setActiveTab('manual')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === 'manual' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white'}`}
                  >Manual</button>
                  <button
                    id="tab-ai"
                    onClick={() => setActiveTab('ai')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === 'ai' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white'}`}
                  >
                    <Sparkles className="w-3 h-3" /> AI
                  </button>
                </div>
                <button onClick={onClose} id="modal-close" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 flex flex-col gap-5">
              {/* AI Natural Language Tab */}
              <AnimatePresence mode="wait">
                {activeTab === 'ai' && (
                  <motion.div
                    key="ai-tab"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="flex flex-col gap-3"
                  >
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Describe your task in plain English
                      </label>
                      <textarea
                        id="ai-nl-input"
                        value={nlInput}
                        onChange={e => setNlInput(e.target.value)}
                        placeholder="e.g. 'Prepare presentation for client meeting tomorrow at 3pm, high priority'"
                        rows={3}
                        className="input-field resize-none"
                      />
                    </div>
                    <button
                      id="ai-parse-btn"
                      onClick={handleAIParse}
                      disabled={aiLoading}
                      className="btn-primary justify-center disabled:opacity-60"
                    >
                      {aiLoading ? <Loader className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                      {aiLoading ? 'Parsing...' : 'Parse with AI'}
                    </button>
                    <p className="text-xs text-gray-600 text-center">AI will extract title, priority, due date, and category</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Manual Form */}
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Title *</label>
                  <input
                    type="text"
                    id="todo-title"
                    value={form.title}
                    onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                    placeholder="What needs to be done?"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
                  <textarea
                    id="todo-description"
                    value={form.description}
                    onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                    placeholder="Add more details..."
                    rows={2}
                    className="input-field resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Priority</label>
                    <select
                      id="todo-priority"
                      value={form.priority}
                      onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
                      className="input-field capitalize"
                    >
                      {priorities.map(p => <option key={p} value={p} className="bg-gray-900">{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Status</label>
                    <select
                      id="todo-status"
                      value={form.status}
                      onChange={e => setForm(p => ({ ...p, status: e.target.value }))}
                      className="input-field"
                    >
                      {statuses.map(s => <option key={s} value={s} className="bg-gray-900">{s.charAt(0).toUpperCase() + s.slice(1).replace('-', ' ')}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Category</label>
                    <select
                      id="todo-category"
                      value={form.category}
                      onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                      className="input-field"
                    >
                      {categories.map(c => <option key={c} value={c} className="bg-gray-900">{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Due Date</label>
                    <input
                      type="date"
                      id="todo-due-date"
                      value={form.dueDate}
                      onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))}
                      className="input-field"
                      style={{ colorScheme: 'dark' }}
                    />
                  </div>
                </div>

                {/* Subtasks */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-300">Subtasks</label>
                    <button
                      type="button"
                      id="ai-breakdown-btn"
                      onClick={handleAIBreakdown}
                      disabled={aiLoading || !form.title}
                      className="flex items-center gap-1 text-xs text-violet-400 hover:text-violet-300 transition-colors disabled:opacity-40"
                    >
                      {aiLoading ? <Loader className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                      AI Breakdown
                    </button>
                  </div>

                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      id="new-subtask-input"
                      value={newSubtask}
                      onChange={e => setNewSubtask(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSubtask())}
                      placeholder="Add subtask..."
                      className="input-field flex-1 py-2 text-xs"
                    />
                    <button type="button" onClick={addSubtask} id="add-subtask-btn" className="btn-secondary py-2 px-3 text-xs">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {form.subtasks.length > 0 && (
                    <div className="flex flex-col gap-1.5 max-h-28 overflow-y-auto">
                      {form.subtasks.map((st) => (
                        <div key={st._id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/5">
                          <span className="text-xs text-gray-300 flex-1">{st.title}</span>
                          <button type="button" onClick={() => removeSubtask(st._id)} className="text-gray-600 hover:text-red-400 transition-colors">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Tags</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      id="new-tag-input"
                      value={newTag}
                      onChange={e => setNewTag(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      placeholder="Add tag..."
                      className="input-field flex-1 py-2 text-xs"
                    />
                    <button type="button" onClick={addTag} id="add-tag-btn" className="btn-secondary py-2 px-3 text-xs">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {form.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {form.tags.map(tag => (
                        <span key={tag} className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-violet-500/20 text-violet-400">
                          #{tag}
                          <button type="button" onClick={() => setForm(p => ({ ...p, tags: p.tags.filter(t => t !== tag) }))} className="hover:text-white">×</button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2 border-t border-white/5">
                  <button type="button" onClick={onClose} id="modal-cancel" className="btn-secondary flex-1 justify-center">Cancel</button>
                  <button type="submit" disabled={loading} id="modal-submit" className="btn-primary flex-1 justify-center disabled:opacity-60">
                    {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : existingTodo ? 'Save Changes' : 'Create Task'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TodoModal;
