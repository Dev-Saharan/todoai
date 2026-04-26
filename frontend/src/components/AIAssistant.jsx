import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles, Bot, User, Loader, Plus, Wand2 } from 'lucide-react';
import { chatWithAI, getSuggestions } from '../api/aiApi';
import { useTodos } from '../context/TodoContext';
import toast from 'react-hot-toast';

const AIAssistant = ({ isOpen, onClose }) => {
  const { addTodo, refreshAll } = useTodos();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your AI productivity assistant powered by Gemini. I can help you plan tasks, suggest what to work on, and keep you on track. What would you like to accomplish today? 🚀" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [activeTab, setActiveTab] = useState('chat');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: 'user', content: input.trim() };
    const history = messages.slice(-10);
    setMessages(prev => [...prev, userMsg, { role: 'assistant', content: '...', loading: true }]);
    setInput('');
    setLoading(true);

    try {
      const res = await chatWithAI(userMsg.content, history);
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { role: 'assistant', content: res.data.reply };
        return updated;
      });
    } catch (err) {
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' };
        return updated;
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSuggestions = async () => {
    setSuggestionsLoading(true);
    try {
      const res = await getSuggestions();
      setSuggestions(res.data.suggestions);
    } catch (err) {
      toast.error('Failed to get AI suggestions');
    } finally {
      setSuggestionsLoading(false);
    }
  };

  const addSuggestedTask = async (suggestion) => {
    try {
      await addTodo({ ...suggestion, aiSuggested: true });
      setSuggestions(prev => prev.filter(s => s !== suggestion));
    } catch (err) {
      // handled in context
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'suggestions' && suggestions.length === 0) {
      loadSuggestions();
    }
  }, [isOpen, activeTab]);

  const priorityColors = {
    low: 'text-gray-400', medium: 'text-blue-400', high: 'text-orange-400', urgent: 'text-red-400'
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 400 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 400 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed right-0 top-0 h-full w-full sm:w-96 z-50 flex flex-col glass border-l border-white/5 shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">AI Assistant</p>
                <p className="text-xs text-gray-500">Powered by Gemini</p>
              </div>
            </div>
            <button id="ai-panel-close" onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-white/5">
            {['chat', 'suggestions'].map(tab => (
              <button
                key={tab}
                id={`ai-tab-${tab}`}
                onClick={() => { setActiveTab(tab); if (tab === 'suggestions' && suggestions.length === 0) loadSuggestions(); }}
                className={`flex-1 py-3 text-sm font-medium transition-all ${activeTab === tab ? 'text-white border-b-2 border-violet-500' : 'text-gray-500 hover:text-gray-300'}`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Chat Tab */}
          {activeTab === 'chat' && (
            <>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-violet-600' : 'bg-gradient-to-br from-violet-700 to-purple-800'}`}>
                      {msg.role === 'user' ? <User className="w-3.5 h-3.5 text-white" /> : <Bot className="w-3.5 h-3.5 text-white" />}
                    </div>
                    <div className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${msg.role === 'user' ? 'bg-violet-600 text-white rounded-tr-sm' : 'glass text-gray-200 rounded-tl-sm'}`}>
                      {msg.loading ? (
                        <div className="flex gap-1 items-center h-4">
                          {[0, 1, 2].map(i => (
                            <div key={i} className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                          ))}
                        </div>
                      ) : msg.content}
                    </div>
                  </motion.div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-white/5">
                <div className="flex gap-2">
                  <input
                    id="ai-chat-input"
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    placeholder="Ask anything about your tasks..."
                    className="input-field flex-1 py-2.5 text-sm"
                    disabled={loading}
                  />
                  <button
                    id="ai-chat-send"
                    onClick={sendMessage}
                    disabled={loading || !input.trim()}
                    className="btn-primary py-2.5 px-3 disabled:opacity-50"
                  >
                    {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </div>

                {/* Quick prompts */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {["What should I focus on?", "Plan my day", "Any tips?"].map(p => (
                    <button
                      key={p}
                      id={`quick-prompt-${p.replace(/\s/g, '-').toLowerCase()}`}
                      onClick={() => { setInput(p); }}
                      className="px-2.5 py-1 rounded-full text-xs bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Suggestions Tab */}
          {activeTab === 'suggestions' && (
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">AI-suggested tasks for you</p>
                <button
                  id="refresh-suggestions"
                  onClick={loadSuggestions}
                  disabled={suggestionsLoading}
                  className="flex items-center gap-1 text-xs text-violet-400 hover:text-violet-300 disabled:opacity-50"
                >
                  <Wand2 className="w-3 h-3" />
                  Refresh
                </button>
              </div>

              {suggestionsLoading ? (
                <div className="flex flex-col items-center justify-center flex-1 gap-3 py-12">
                  <div className="w-10 h-10 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
                  <p className="text-xs text-gray-500">Analyzing your tasks...</p>
                </div>
              ) : suggestions.length === 0 ? (
                <div className="text-center py-12">
                  <Sparkles className="w-8 h-8 text-gray-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">No suggestions yet</p>
                  <button onClick={loadSuggestions} id="load-suggestions-btn" className="mt-3 btn-primary text-xs py-2">
                    Generate Suggestions
                  </button>
                </div>
              ) : suggestions.map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass rounded-xl p-3 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-white font-medium leading-snug">{s.title}</p>
                    <button
                      id={`add-suggestion-${i}`}
                      onClick={() => addSuggestedTask(s)}
                      className="flex-shrink-0 w-7 h-7 rounded-lg bg-violet-600/30 flex items-center justify-center text-violet-400 hover:bg-violet-600 hover:text-white transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {s.description && <p className="text-xs text-gray-500">{s.description}</p>}
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium ${priorityColors[s.priority] || 'text-gray-400'}`}>
                      {s.priority}
                    </span>
                    {s.category && <span className="text-xs text-gray-600">· {s.category}</span>}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AIAssistant;
