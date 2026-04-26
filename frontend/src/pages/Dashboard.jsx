import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Filter, Sparkles, LogOut, User, ListTodo,
  CheckSquare, Clock, AlertTriangle, Layers, X, SlidersHorizontal,
  LayoutList, LayoutGrid, Loader
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTodos } from '../context/TodoContext';
import TodoCard from '../components/TodoCard';
import TodoModal from '../components/TodoModal';
import AIAssistant from '../components/AIAssistant';
import AIInsights from '../components/AIInsights';
import StatsBar from '../components/StatsBar';
import toast from 'react-hot-toast';

const NavItem = ({ icon: Icon, label, view, activeView, onClick, count }) => (
  <button
    id={`nav-${view}`}
    onClick={() => onClick(view)}
    className={`nav-link w-full text-left ${activeView === view ? 'active' : ''}`}
  >
    <Icon className="w-4 h-4 flex-shrink-0" />
    <span className="flex-1">{label}</span>
    {count !== undefined && (
      <span className={`text-xs px-2 py-0.5 rounded-full ${activeView === view ? 'bg-violet-500/30 text-violet-300' : 'bg-white/5 text-gray-500'}`}>
        {count}
      </span>
    )}
  </button>
);

const priorities = ['', 'low', 'medium', 'high', 'urgent'];
const categories = ['', 'General', 'Work', 'Personal', 'Health', 'Learning', 'Finance', 'Shopping', 'Other'];

const Dashboard = () => {
  const { user, logout } = useAuth();
  const { todos, loading, stats, applyFilters, filters, activeView, setActiveView } = useTodos();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterPriority, setFilterPriority] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [gridView, setGridView] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const filteredTodos = useMemo(() => {
    let result = todos;
    switch (activeView) {
      case 'today':
        const today = new Date().toDateString();
        result = todos.filter(t => t.dueDate && new Date(t.dueDate).toDateString() === today);
        break;
      case 'pending':
        result = todos.filter(t => t.status !== 'done');
        break;
      case 'done':
        result = todos.filter(t => t.status === 'done');
        break;
      case 'urgent':
        result = todos.filter(t => t.priority === 'urgent');
        break;
      default:
        break;
    }
    if (search) result = result.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));
    if (filterPriority) result = result.filter(t => t.priority === filterPriority);
    if (filterCategory) result = result.filter(t => t.category === filterCategory);
    return result;
  }, [todos, activeView, search, filterPriority, filterCategory]);

  const openEdit = (todo) => {
    setEditingTodo(todo);
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setEditingTodo(null);
  };

  const navItems = [
    { icon: ListTodo, label: 'All Tasks', view: 'all', count: stats.total },
    { icon: Clock, label: 'Pending', view: 'pending', count: stats.todo + stats.inProgress },
    { icon: CheckSquare, label: 'Completed', view: 'done', count: stats.done },
    { icon: AlertTriangle, label: 'Urgent', view: 'urgent', count: stats.urgent },
    { icon: Layers, label: 'Today', view: 'today' },
  ];

  return (
    <div className="min-h-screen bg-navy-800 bg-mesh flex">
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -280, opacity: 0 }}
            transition={{ type: 'spring', damping: 25 }}
            className="w-64 flex-shrink-0 glass border-r border-white/5 flex flex-col h-screen sticky top-0 z-40"
          >
            {/* Logo */}
            <div className="flex items-center gap-3 p-5 border-b border-white/5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center shadow-lg shadow-violet-500/30 flex-shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="font-bold text-white text-sm">TodoAI</p>
                <p className="text-gray-600 text-xs">Smart Planner</p>
              </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
              <p className="px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2 mt-1">Views</p>
              {navItems.map(item => (
                <NavItem key={item.view} {...item} activeView={activeView} onClick={setActiveView} />
              ))}

              <div className="mt-auto pt-4">
                <button
                  id="open-ai-panel"
                  onClick={() => setAiOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-violet-300 bg-violet-600/10 border border-violet-500/20 hover:bg-violet-600/20 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Assistant
                  <span className="ml-auto text-xs text-violet-500">Gemini</span>
                </button>
              </div>
            </nav>

            {/* User profile */}
            <div className="p-3 border-t border-white/5">
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-white">{user?.name?.[0]?.toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                </div>
                <button
                  id="logout-btn"
                  onClick={logout}
                  className="text-gray-500 hover:text-red-400 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 glass border-b border-white/5 px-6 py-3 flex items-center gap-4">
          <button
            id="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="btn-ghost p-2"
          >
            <Layers className="w-4 h-4" />
          </button>

          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              id="search-input"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="input-field pl-9 py-2 text-sm w-full"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              id="filter-toggle"
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-ghost p-2 ${showFilters ? 'text-violet-400 bg-violet-600/10' : ''}`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              id="view-toggle"
              onClick={() => setGridView(!gridView)}
              className="btn-ghost p-2"
            >
              {gridView ? <LayoutList className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>
            <button
              id="ai-btn-header"
              onClick={() => setAiOpen(true)}
              className="btn-ghost p-2 text-violet-400 hover:bg-violet-600/10"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <motion.button
              id="add-task-btn"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setModalOpen(true)}
              className="btn-primary py-2 text-sm"
            >
              <Plus className="w-4 h-4" /> New Task
            </motion.button>
          </div>
        </header>

        {/* Filter Bar */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="glass border-b border-white/5 px-6 py-3 flex items-center gap-4 overflow-hidden"
            >
              <span className="text-xs text-gray-500 font-medium">Filter by:</span>
              <select
                id="filter-priority"
                value={filterPriority}
                onChange={e => setFilterPriority(e.target.value)}
                className="input-field py-1.5 text-xs w-36"
              >
                {priorities.map(p => <option key={p} value={p} className="bg-gray-900">{p ? p.charAt(0).toUpperCase() + p.slice(1) : 'All Priorities'}</option>)}
              </select>
              <select
                id="filter-category"
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
                className="input-field py-1.5 text-xs w-36"
              >
                {categories.map(c => <option key={c} value={c} className="bg-gray-900">{c || 'All Categories'}</option>)}
              </select>
              {(filterPriority || filterCategory) && (
                <button className="text-xs text-violet-400 hover:text-violet-300" onClick={() => { setFilterPriority(''); setFilterCategory(''); }} id="clear-filters">
                  Clear filters
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-5xl mx-auto">
            {/* Page title */}
            <div className="mb-6">
              <h1 className="text-2xl font-black text-white">
                {navItems.find(n => n.view === activeView)?.label || 'All Tasks'}
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {filteredTodos.length} task{filteredTodos.length !== 1 ? 's' : ''} {search ? `matching "${search}"` : ''}
              </p>
            </div>

            {/* AI Insights */}
            <AIInsights />

            {/* Stats */}
            <StatsBar />

            {/* Todo List */}
            {loading ? (
              <div className="flex items-center justify-center py-16 gap-3">
                <Loader className="w-5 h-5 text-violet-400 animate-spin" />
                <span className="text-gray-400 text-sm">Loading tasks...</span>
              </div>
            ) : filteredTodos.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-20 flex flex-col items-center gap-4"
              >
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center">
                  <ListTodo className="w-7 h-7 text-gray-600" />
                </div>
                <div>
                  <p className="text-white font-semibold">No tasks found</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {search ? 'Try a different search term' : 'Create your first task to get started'}
                  </p>
                </div>
                <button
                  id="empty-add-task-btn"
                  onClick={() => setModalOpen(true)}
                  className="btn-primary"
                >
                  <Plus className="w-4 h-4" /> Create Task
                </button>
              </motion.div>
            ) : (
              <motion.div
                layout
                className={gridView ? 'grid grid-cols-1 md:grid-cols-2 gap-3' : 'flex flex-col gap-3'}
              >
                <AnimatePresence mode="popLayout">
                  {filteredTodos.map(todo => (
                    <TodoCard key={todo._id} todo={todo} onEdit={openEdit} />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <TodoModal isOpen={modalOpen} onClose={handleModalClose} existingTodo={editingTodo} />
      <AIAssistant isOpen={aiOpen} onClose={() => setAiOpen(false)} />

      {/* AI overlay backdrop */}
      <AnimatePresence>
        {aiOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-40 sm:hidden"
            onClick={() => setAiOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
