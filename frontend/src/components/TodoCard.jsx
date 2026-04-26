import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isPast, isToday, isTomorrow } from 'date-fns';
import {
  MoreVertical, Check, Trash2, Edit2, ChevronDown, ChevronUp,
  Sparkles, Calendar, Tag, Clock, AlertTriangle, CheckCircle2, Layers
} from 'lucide-react';
import { useTodos } from '../context/TodoContext';

const priorities = {
  low: { label: 'Low', class: 'bg-gray-500/20 text-gray-400 border border-gray-500/30' },
  medium: { label: 'Medium', class: 'bg-blue-500/20 text-blue-400 border border-blue-500/30' },
  high: { label: 'High', class: 'bg-orange-500/20 text-orange-400 border border-orange-500/30' },
  urgent: { label: 'Urgent', class: 'bg-red-500/20 text-red-400 border border-red-500/30' },
};

const statuses = {
  'todo': { label: 'To Do', class: 'bg-gray-500/20 text-gray-400', icon: Clock },
  'in-progress': { label: 'In Progress', class: 'bg-blue-500/20 text-blue-400', icon: AlertTriangle },
  'done': { label: 'Done', class: 'bg-emerald-500/20 text-emerald-400', icon: CheckCircle2 },
};

const formatDueDate = (date) => {
  if (!date) return null;
  const d = new Date(date);
  if (isToday(d)) return { label: 'Today', color: 'text-amber-400' };
  if (isTomorrow(d)) return { label: 'Tomorrow', color: 'text-blue-400' };
  if (isPast(d)) return { label: `Overdue · ${format(d, 'MMM d')}`, color: 'text-red-400' };
  return { label: format(d, 'MMM d, yyyy'), color: 'text-gray-400' };
};

const TodoCard = ({ todo, onEdit }) => {
  const { toggleStatus, removeTodo, toggleSubtask } = useTodos();
  const [showSubtasks, setShowSubtasks] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const p = priorities[todo.priority] || priorities.medium;
  const s = statuses[todo.status] || statuses.todo;
  const StatusIcon = s.icon;
  const dueInfo = formatDueDate(todo.dueDate);
  const completedSubtasks = todo.subtasks?.filter(st => st.completed).length || 0;
  const totalSubtasks = todo.subtasks?.length || 0;
  const subtaskProgress = totalSubtasks > 0 ? (completedSubtasks / totalSubtasks) * 100 : 0;

  const handleDelete = useCallback(async () => {
    setDeleting(true);
    await removeTodo(todo._id);
  }, [removeTodo, todo._id]);

  const handleToggle = useCallback(() => {
    const next = todo.status === 'done' ? 'todo' : 'done';
    toggleStatus(todo._id, next);
  }, [toggleStatus, todo._id, todo.status]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: deleting ? 0 : 1, y: 0, scale: deleting ? 0.95 : 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={`glass rounded-2xl p-4 flex flex-col gap-3 group hover:bg-white/8 transition-all duration-300 border ${todo.priority === 'urgent' ? 'border-red-500/20' : 'border-transparent hover:border-white/10'}`}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          id={`todo-check-${todo._id}`}
          onClick={handleToggle}
          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all duration-200 ${
            todo.status === 'done'
              ? 'bg-emerald-500 border-emerald-500'
              : 'border-white/20 hover:border-violet-400'
          }`}
        >
          {todo.status === 'done' && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`font-semibold text-sm leading-snug ${todo.status === 'done' ? 'line-through text-gray-500' : 'text-white'}`}>
              {todo.title}
              {todo.aiSuggested && (
                <span className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-xs bg-violet-500/20 text-violet-400 font-normal not-italic no-underline">
                  <Sparkles className="w-2.5 h-2.5" /> AI
                </span>
              )}
            </h3>

            {/* Menu */}
            <div className="relative flex-shrink-0">
              <button
                id={`todo-menu-${todo._id}`}
                onClick={() => setMenuOpen(!menuOpen)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/10 transition-all opacity-0 group-hover:opacity-100"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: -5 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -5 }}
                    className="absolute right-0 top-8 z-50 w-36 glass rounded-xl overflow-hidden shadow-xl border border-white/10"
                    onMouseLeave={() => setMenuOpen(false)}
                  >
                    <button
                      onClick={() => { onEdit(todo); setMenuOpen(false); }}
                      className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 hover:text-white transition-colors"
                      id={`todo-edit-${todo._id}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => { handleDelete(); setMenuOpen(false); }}
                      className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                      id={`todo-delete-${todo._id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {todo.description && (
            <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">{todo.description}</p>
          )}
        </div>
      </div>

      {/* Subtask progress */}
      {totalSubtasks > 0 && (
        <div className="pl-8">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <button
              onClick={() => setShowSubtasks(!showSubtasks)}
              className="flex items-center gap-1 hover:text-gray-300 transition-colors"
              id={`todo-subtasks-toggle-${todo._id}`}
            >
              <Layers className="w-3 h-3" />
              {completedSubtasks}/{totalSubtasks} subtasks
              {showSubtasks ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>
          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full transition-all duration-500"
              style={{ width: `${subtaskProgress}%` }}
            />
          </div>

          <AnimatePresence>
            {showSubtasks && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-2 flex flex-col gap-1.5 overflow-hidden"
              >
                {todo.subtasks.map((st) => (
                  <button
                    key={st._id}
                    onClick={() => toggleSubtask(todo._id, st._id, !st.completed)}
                    className="flex items-center gap-2 text-xs text-left hover:text-white transition-colors"
                    id={`subtask-${st._id}`}
                  >
                    <div className={`w-3.5 h-3.5 rounded border flex-shrink-0 flex items-center justify-center transition-all ${st.completed ? 'bg-emerald-500 border-emerald-500' : 'border-white/20'}`}>
                      {st.completed && <Check className="w-2 h-2 text-white" strokeWidth={3} />}
                    </div>
                    <span className={st.completed ? 'line-through text-gray-600' : 'text-gray-400'}>{st.title}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Footer badges */}
      <div className="flex items-center gap-2 flex-wrap pl-0">
        <span className={`priority-badge ${p.class}`}>{p.label}</span>
        <span className={`status-badge ${s.class}`}>
          <StatusIcon className="w-3 h-3" />{s.label}
        </span>
        {todo.category && todo.category !== 'General' && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-white/5 text-gray-500">
            <Tag className="w-2.5 h-2.5" />{todo.category}
          </span>
        )}
        {dueInfo && (
          <span className={`inline-flex items-center gap-1 text-xs ${dueInfo.color}`}>
            <Calendar className="w-3 h-3" />{dueInfo.label}
          </span>
        )}
      </div>
    </motion.div>
  );
};

export default TodoCard;
