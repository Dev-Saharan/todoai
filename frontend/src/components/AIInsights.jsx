import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, Target, Lightbulb, RefreshCw, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { getInsights } from '../api/aiApi';

const AIInsights = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getInsights();
      setInsights(res.data.insights);
    } catch (err) {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const scoreColor = !insights ? '' : insights.score >= 70 ? 'text-emerald-400' : insights.score >= 40 ? 'text-amber-400' : 'text-red-400';
  const scoreBar = !insights ? 0 : insights.score;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl overflow-hidden mb-6"
    >
      {/* Header - always visible */}
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors"
        onClick={() => setExpanded(!expanded)}
        id="insights-toggle"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600/40 to-purple-600/40 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">AI Weekly Insights</p>
            {insights && !loading && (
              <p className="text-xs text-gray-500">{insights.headline}</p>
            )}
            {loading && <p className="text-xs text-gray-600">Analyzing your productivity...</p>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {insights && (
            <span className={`text-2xl font-black ${scoreColor}`}>{insights.score}<span className="text-sm font-normal text-gray-500">/100</span></span>
          )}
          <button
            id="refresh-insights"
            onClick={(e) => { e.stopPropagation(); load(); }}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-500 hover:text-gray-300 hover:bg-white/10 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
        </div>
      </div>

      <AnimatePresence>
        {expanded && insights && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 flex flex-col gap-4 border-t border-white/5 pt-4">
              {/* Score bar */}
              <div>
                <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                  <span>Productivity Score</span>
                  <span className={scoreColor}>{scoreBar}%</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${scoreBar}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className={`h-full rounded-full ${scoreBar >= 70 ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : scoreBar >= 40 ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-red-500 to-rose-500'}`}
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="flex items-start gap-2.5">
                <TrendingUp className="w-4 h-4 text-violet-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-gray-300 leading-relaxed">{insights.summary}</p>
              </div>

              {/* Focus area */}
              {insights.focusArea && (
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-violet-600/10 border border-violet-500/20">
                  <Target className="w-4 h-4 text-violet-400 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-gray-500">Focus area</p>
                    <p className="text-sm text-violet-300 font-medium">{insights.focusArea}</p>
                  </div>
                </div>
              )}

              {/* Tips */}
              {insights.tips?.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-2 flex items-center gap-1"><Lightbulb className="w-3 h-3" /> Tips</p>
                  <div className="flex flex-col gap-2">
                    {insights.tips.map((tip, i) => (
                      <div key={i} className="flex gap-2 text-xs text-gray-400">
                        <span className="text-violet-500 font-bold">·</span>
                        {tip}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default AIInsights;
