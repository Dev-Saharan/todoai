import { motion } from 'framer-motion';
import { CheckSquare, ListTodo, Clock, AlertTriangle, TrendingUp, Zap } from 'lucide-react';
import { useTodos } from '../context/TodoContext';

const StatCard = ({ icon: Icon, label, value, color, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="glass rounded-2xl p-5 flex items-center gap-4 hover:bg-white/8 transition-all duration-300 group"
  >
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color} transition-transform group-hover:scale-110 duration-300`}>
      <Icon className="w-5 h-5 text-white" />
    </div>
    <div>
      <p className="text-3xl font-bold text-white">{value}</p>
      <p className="text-sm text-gray-400">{label}</p>
    </div>
  </motion.div>
);

const StatsBar = () => {
  const { stats } = useTodos();

  const completionRate = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
      <StatCard icon={ListTodo} label="Total Tasks" value={stats.total} color="bg-violet-600" delay={0} />
      <StatCard icon={CheckSquare} label="Completed" value={stats.done} color="bg-emerald-600" delay={0.05} />
      <StatCard icon={Clock} label="In Progress" value={stats.inProgress} color="bg-blue-600" delay={0.1} />
      <StatCard icon={TrendingUp} label="To Do" value={stats.todo} color="bg-indigo-600" delay={0.15} />
      <StatCard icon={AlertTriangle} label="Overdue" value={stats.overdue} color="bg-red-600" delay={0.2} />
      <StatCard icon={Zap} label="Done Rate" value={`${completionRate}%`} color="bg-amber-600" delay={0.25} />
    </div>
  );
};

export default StatsBar;
