import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  Users, 
  Database, 
  TrendingUp, 
  Cpu, 
  ArrowLeft,
  Activity,
  BarChart2,
  PieChart as PieIcon
} from 'lucide-react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts'
import { api } from '../store/authStore'

interface IndustryCount {
  industry: string;
  count: number;
}

interface AdminStats {
  total_users: number;
  total_analyses: number;
  average_score: number;
  industry_distribution: IndustryCount[];
  total_prompt_tokens: number;
  total_completion_tokens: number;
  success_rate: number;
  model_usage: Record<string, number>;
}

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    setLoading(true)
    try {
      const response = await api.get<AdminStats>('/api/admin/stats')
      setStats(response.data)
    } catch (err: any) {
      console.error(err)
      setError('Unauthorized access or server metrics unavailable.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 min-h-screen bg-brandBg flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-purpleNeon border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-400 mt-4 font-medium">Aggregating system statistics...</p>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="flex-1 p-8 text-center flex flex-col items-center justify-center">
        <ArrowLeft className="w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-xl font-bold text-white">Access Denied</h3>
        <p className="text-gray-400 mt-2">{error || 'You do not have administrative privileges.'}</p>
        <Link to="/" className="mt-6 px-5 py-2.5 bg-purpleNeon text-white rounded-xl text-sm font-semibold">
          Back to Dashboard
        </Link>
      </div>
    )
  }

  const COLORS = ['#9333ea', '#4f46e5', '#06b6d4', '#ec4899', '#f59e0b']

  // Format industry data for chart
  const barChartData = stats.industry_distribution.map(item => ({
    name: item.industry.length > 15 ? item.industry.substring(0, 12) + '...' : item.industry,
    count: item.count
  }))

  const totalTokens = stats.total_prompt_tokens + stats.total_completion_tokens
  const promptPct = totalTokens > 0 ? ((stats.total_prompt_tokens / totalTokens) * 100).toFixed(0) : '0'
  const completionPct = totalTokens > 0 ? ((stats.total_completion_tokens / totalTokens) * 100).toFixed(0) : '0'

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen relative">
      <div className="glow-overlay w-[500px] h-[500px] bg-purpleNeon/10 rounded-full top-[10%] right-[5%]"></div>

      <div className="flex items-center gap-4 mb-8 relative z-10">
        <Link 
          to="/" 
          className="p-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 rounded-xl transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <span className="text-[10px] text-purpleNeon uppercase tracking-widest font-black">
            System Administration
          </span>
          <h2 className="text-3xl font-black text-white mt-1">Admin Panel</h2>
          <p className="text-gray-400 mt-0.5">Global platform diagnostics and metrics.</p>
        </div>
      </div>

      <div className="space-y-8 relative z-10">
        
        {/* KPI CARDS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          
          <div className="glass-panel p-6 rounded-2xl border-purpleNeon/15 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Total Users
              </p>
              <h3 className="text-3xl font-black text-white mt-2">
                {stats.total_users}
              </h3>
              <p className="text-[10px] text-gray-500 mt-1">Registered accounts</p>
            </div>
            <div className="p-3.5 bg-purpleNeon/15 border border-purpleNeon/30 rounded-xl">
              <Users className="w-5 h-5 text-purpleNeon" />
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border-indigoNeon/15 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Total Analyses
              </p>
              <h3 className="text-3xl font-black text-white mt-2">
                {stats.total_analyses}
              </h3>
              <p className="text-[10px] text-gray-500 mt-1">AI validations processed</p>
            </div>
            <div className="p-3.5 bg-indigoNeon/15 border border-indigoNeon/30 rounded-xl">
              <Database className="w-5 h-5 text-indigoNeon" />
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border-cyanNeon/15 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                System Avg Score
              </p>
              <h3 className="text-3xl font-black text-cyanNeon mt-2">
                {stats.average_score}
              </h3>
              <p className="text-[10px] text-gray-500 mt-1">Cumulative score average</p>
            </div>
            <div className="p-3.5 bg-cyanNeon/15 border border-cyanNeon/30 rounded-xl">
              <TrendingUp className="w-5 h-5 text-cyanNeon" />
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border-purpleNeon/15 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Success Rate
              </p>
              <h3 className="text-3xl font-black text-emerald-400 mt-2">
                {stats.success_rate}%
              </h3>
              <p className="text-[10px] text-gray-500 mt-1">Workflow completion rate</p>
            </div>
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <Activity className="w-5 h-5 text-emerald-400" />
            </div>
          </div>

        </div>

        {/* METRICS VISUALIZATIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* INDUSTRY DISTRIBUTION CHART */}
          <div className="glass-panel p-6 rounded-3xl border-purpleNeon/10">
            <div className="flex items-center gap-2 mb-6">
              <BarChart2 className="w-5 h-5 text-cyanNeon" />
              <h4 className="font-bold text-white text-md uppercase tracking-wider">Top Industries</h4>
            </div>
            {barChartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-gray-500 text-xs">
                No industry records indexed yet.
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -30, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} tickLine={false} />
                    <YAxis stroke="#9ca3af" fontSize={10} allowDecimals={false} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#0d0a1b', 
                        borderColor: 'rgba(147, 51, 234, 0.3)',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '11px'
                      }} 
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {barChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* TOKEN & MODEL STATS */}
          <div className="glass-panel p-6 rounded-3xl border-purpleNeon/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-6">
                <Cpu className="w-5 h-5 text-purpleNeon" />
                <h4 className="font-bold text-white text-md uppercase tracking-wider">Token & Model Usage</h4>
              </div>

              {/* Total token count */}
              <div className="flex justify-between items-center bg-[#0d091e] p-4 rounded-2xl border border-[#9333ea]/15 mb-6">
                <div>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Total LLM Tokens Used</p>
                  <p className="text-2xl font-black text-white mt-1">{totalTokens.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-gray-400 font-semibold">Prompt: {stats.total_prompt_tokens.toLocaleString()} ({promptPct}%)</p>
                  <p className="text-[10px] text-gray-400 font-semibold mt-1">Completion: {stats.total_completion_tokens.toLocaleString()} ({completionPct}%)</p>
                </div>
              </div>

              {/* Token percentage visual bar */}
              <div className="w-full bg-[#1b1731] h-3.5 rounded-full overflow-hidden flex mb-6">
                <div className="bg-purpleNeon h-full" style={{ width: `${promptPct}%` }} title="Prompt Tokens"></div>
                <div className="bg-cyanNeon h-full" style={{ width: `${completionPct}%` }} title="Completion Tokens"></div>
              </div>

              {/* ACTIVE MODELS LIST */}
              <div className="space-y-3">
                <h5 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Validations by Model</h5>
                {Object.keys(stats.model_usage).length === 0 ? (
                  <p className="text-xs text-gray-500">No token usages recorded.</p>
                ) : (
                  Object.entries(stats.model_usage).map(([model, count]) => (
                    <div key={model} className="flex justify-between items-center text-xs border-b border-white/5 pb-2">
                      <span className="font-mono text-gray-300 truncate max-w-[280px]">{model}</span>
                      <span className="font-bold text-white bg-white/5 px-2.5 py-0.5 rounded-md border border-white/10">
                        {count} ideas
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}
