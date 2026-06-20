import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  Plus, 
  TrendingUp, 
  Lightbulb, 
  Download, 
  MessageSquare, 
  Eye, 
  Award,
  BookOpen,
  Calendar,
  Building
} from 'lucide-react'
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts'
import { api } from '../store/authStore'

interface StartupIdea {
  id: number;
  title: string;
  description: string;
  industry: string;
  target_audience: string;
  competitors: string;
  overall_score: number | null;
  created_at: string;
}

export const Dashboard: React.FC = () => {
  const [ideas, setIdeas] = useState<StartupIdea[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchIdeas()
  }, [])

  const fetchIdeas = async () => {
    setLoading(true)
    try {
      const response = await api.get<StartupIdea[]>('/api/ideas')
      setIdeas(response.data)
    } catch (err: any) {
      console.error(err)
      setError('Failed to fetch startup validations.')
    } finally {
      setLoading(false)
    }
  }

  // Calculate aggregates
  const totalValidations = ideas.length
  const ratedIdeas = ideas.filter(i => i.overall_score !== null)
  const averageScore = ratedIdeas.length > 0 
    ? (ratedIdeas.reduce((sum, i) => sum + (i.overall_score || 0), 0) / ratedIdeas.length).toFixed(1)
    : '0.0'

  // Most common industry
  const getTopIndustry = () => {
    if (ideas.length === 0) return 'N/A'
    const counts: Record<string, number> = {}
    ideas.forEach(i => {
      counts[i.industry] = (counts[i.industry] || 0) + 1
    })
    return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b)
  }
  const topIndustry = getTopIndustry()

  // Format Recharts data
  const chartData = [...ideas]
    .reverse()
    .filter(i => i.overall_score !== null)
    .map(i => ({
      name: i.title.length > 12 ? i.title.substring(0, 10) + '...' : i.title,
      score: i.overall_score
    }))

  const handleDownloadPDF = async (ideaId: number, title: string) => {
    try {
      const response = await api.get(`/api/ideas/${ideaId}/report`, {
        responseType: 'blob'
      })
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = blobUrl
      link.setAttribute('download', `${title.replace(/\s+/g, '_')}_Report.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      console.error('Error downloading validation report PDF:', err)
      alert('Failed to download PDF report.')
    }
  }

  const getScoreColorClass = (score: number | null) => {
    if (score === null) return 'text-gray-400 bg-gray-400/10 border-gray-400/20'
    if (score >= 80) return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20'
    if (score >= 60) return 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20'
    return 'text-red-400 bg-red-400/10 border-red-500/20'
  }

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen relative">
      {/* Background decorations */}
      <div className="glow-overlay w-[500px] h-[500px] bg-purpleNeon/10 rounded-full -top-[10%] -left-[10%]"></div>
      
      <div className="flex justify-between items-center mb-8 relative z-10">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-white">
            Dashboard
          </h2>
          <p className="text-gray-400 mt-1">
            Monitor and validate your startup concepts.
          </p>
        </div>

        <Link
          to="/new-idea"
          className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-purpleNeon via-indigoNeon to-purpleNeon hover:from-purpleNeon/90 hover:to-indigoNeon/90 text-white font-bold rounded-xl shadow-glow hover:shadow-[0_0_20px_rgba(124,58,237,0.5)] transition-all duration-300 text-sm"
        >
          <Plus className="w-4 h-4" />
          Validate New Idea
        </Link>
      </div>

      {loading ? (
        <div className="min-h-[50vh] flex flex-col items-center justify-center">
          <div className="w-10 h-10 border-4 border-purpleNeon border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-400 mt-4 font-medium">Loading validations...</p>
        </div>
      ) : (
        <div className="space-y-8 relative z-10">
          
          {/* KPI CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="glass-panel p-6 rounded-2xl border-purpleNeon/15 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
                  Total Validations
                </p>
                <h3 className="text-3xl font-black text-white mt-2">
                  {totalValidations}
                </h3>
                <p className="text-xs text-gray-500 mt-1">Idea assessments run</p>
              </div>
              <div className="p-4 bg-purpleNeon/15 border border-purpleNeon/30 rounded-xl">
                <Lightbulb className="w-6 h-6 text-purpleNeon" />
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl border-indigoNeon/15 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
                  Avg Validation Score
                </p>
                <h3 className="text-3xl font-black text-cyanNeon mt-2">
                  {averageScore} <span className="text-xs font-medium text-gray-400">/100</span>
                </h3>
                <p className="text-xs text-gray-500 mt-1">Venture success potential</p>
              </div>
              <div className="p-4 bg-cyanNeon/15 border border-cyanNeon/30 rounded-xl">
                <Award className="w-6 h-6 text-cyanNeon" />
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl border-purpleNeon/15 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
                  Primary Sector
                </p>
                <h3 className="text-2xl font-black text-indigo-300 mt-2 truncate max-w-[160px]">
                  {topIndustry}
                </h3>
                <p className="text-xs text-gray-500 mt-1">Top focus market</p>
              </div>
              <div className="p-4 bg-indigoNeon/15 border border-indigoNeon/30 rounded-xl">
                <Building className="w-6 h-6 text-indigoNeon" />
              </div>
            </div>

          </div>

          {/* SCORE ANALYTICS GRAPH */}
          {chartData.length > 0 && (
            <div className="glass-panel p-6 rounded-2xl border-purpleNeon/10">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-5 h-5 text-cyanNeon" />
                <h4 className="font-bold text-white text-lg">Validation Performance Trend</h4>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#9333ea" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} tickLine={false} />
                    <YAxis domain={[0, 100]} stroke="#9ca3af" fontSize={10} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#0d0a1b', 
                        borderColor: 'rgba(147, 51, 234, 0.3)',
                        borderRadius: '12px',
                        color: '#fff'
                      }} 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="score" 
                      stroke="#06b6d4" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorScore)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* VALIDATION LIST TABLE */}
          <div className="glass-panel rounded-2xl border-purpleNeon/10 overflow-hidden">
            <div className="p-6 border-b border-[#9333ea]/15">
              <h4 className="font-bold text-white text-lg">Recent Validation Reports</h4>
            </div>
            
            {ideas.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center">
                <BookOpen className="w-12 h-12 text-gray-600 mb-4" />
                <p className="text-gray-400 font-medium">No validations found yet.</p>
                <p className="text-xs text-gray-500 mt-1 max-w-sm">
                  Validate your first startup idea to unlock analytics, report downloads, and SWOT scores!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0f0c22] border-b border-[#9333ea]/15 text-xs font-bold text-gray-400 uppercase tracking-wider">
                      <th className="px-6 py-4">Startup Concept</th>
                      <th className="px-6 py-4">Industry</th>
                      <th className="px-6 py-4">Overall Score</th>
                      <th className="px-6 py-4">Created Date</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#9333ea]/10">
                    {ideas.map((idea) => (
                      <tr key={idea.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-bold text-white text-sm">{idea.title}</p>
                          <p className="text-xs text-gray-400 truncate max-w-xs mt-0.5">
                            {idea.description}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-300">
                          {idea.industry}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-lg border ${getScoreColorClass(idea.overall_score)}`}>
                            {idea.overall_score !== null ? `${idea.overall_score}/100` : 'Pending'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-400">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(idea.created_at).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Link
                              to={`/ideas/${idea.id}`}
                              title="View Details"
                              className="p-2 bg-white/5 hover:bg-purpleNeon/20 border border-transparent hover:border-purpleNeon/30 text-gray-300 hover:text-white rounded-lg transition-all"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            <Link
                              to={`/ideas/${idea.id}/chat`}
                              title="Chat with AI Advisor"
                              className="p-2 bg-white/5 hover:bg-cyanNeon/20 border border-transparent hover:border-cyanNeon/30 text-gray-300 hover:text-white rounded-lg transition-all"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </Link>
                            <button
                              onClick={() => handleDownloadPDF(idea.id, idea.title)}
                              title="Download PDF"
                              className="p-2 bg-white/5 hover:bg-indigoNeon/20 border border-transparent hover:border-indigoNeon/30 text-gray-300 hover:text-white rounded-lg transition-all"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
