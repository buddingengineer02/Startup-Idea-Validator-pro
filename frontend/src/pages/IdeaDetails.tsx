import React, { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { 
  ArrowLeft, 
  Download, 
  MessageSquare, 
  Trash2, 
  Award,
  AlertTriangle,
  Lightbulb,
  Building,
  Target,
  Briefcase,
  Layers,
  MapPin,
  Flame,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'
import { api } from '../store/authStore'

interface StartupIdea {
  id: number;
  title: string;
  description: string;
  industry: string;
  target_audience: string;
  competitors: string;
  problem_statement: string;
  solution_summary: string;
  validation_scores: Record<string, number> | null;
  overall_score: number | null;
  swot_analysis: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  } | null;
  market_research: {
    market_size: string;
    target_pain_points: string[];
    growth_drivers: string[];
    barriers_to_entry: string[];
  } | null;
  recommendations: {
    short_term_steps: string[];
    medium_term_steps: string[];
    pivot_scenarios: string[];
    final_verdict: string;
  } | null;
  created_at: string;
}

const ScoreGauge: React.FC<{ score: number }> = ({ score }) => {
  const radius = 52;
  const strokeWidth = 9;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  
  const getGlowColor = (s: number) => {
    if (s >= 80) return "stroke-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]";
    if (s >= 60) return "stroke-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]";
    return "stroke-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]";
  }

  const getTextColor = (s: number) => {
    if (s >= 80) return "text-emerald-400";
    if (s >= 60) return "text-cyan-400";
    return "text-red-400";
  }

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg className="w-36 h-36 transform -rotate-90">
        <circle
          cx="72"
          cy="72"
          r={radius}
          className="stroke-[#1b1731]"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <circle
          cx="72"
          cy="72"
          r={radius}
          className={`transition-all duration-1000 ease-out ${getGlowColor(score)}`}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className={`text-4xl font-extrabold tracking-tighter ${getTextColor(score)}`}>
          {score}
        </span>
        <span className="text-[9px] text-gray-500 uppercase font-black tracking-widest mt-0.5">
          Validation
        </span>
      </div>
    </div>
  )
}

export const IdeaDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [idea, setIdea] = useState<StartupIdea | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchIdeaDetails()
  }, [id])

  const fetchIdeaDetails = async () => {
    setLoading(true)
    try {
      const response = await api.get<StartupIdea>(`/api/ideas/${id}`)
      setIdea(response.data)
    } catch (err: any) {
      console.error(err)
      setError('Startup idea details not found.')
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadPDF = async () => {
    if (!idea) return
    try {
      const response = await api.get(`/api/ideas/${idea.id}/report`, {
        responseType: 'blob'
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${idea.title.replace(/\s+/g, '_')}_Report.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      console.error('Error downloading PDF:', err)
      alert('Failed to generate PDF download.')
    }
  }

  const handleDelete = async () => {
    if (!idea) return
    if (!window.confirm(`Are you sure you want to delete "${idea.title}"? This will erase all documents, SWOT data, and chat history.`)) {
      return
    }

    try {
      await api.delete(`/api/ideas/${idea.id}`)
      navigate('/')
    } catch (err) {
      console.error(err)
      alert('Failed to delete startup validation.')
    }
  }

  if (loading) {
    return (
      <div className="flex-1 min-h-screen bg-brandBg flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-purpleNeon border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-400 mt-4 font-medium">Restructuring assessment report...</p>
      </div>
    )
  }

  if (error || !idea) {
    return (
      <div className="flex-1 p-8 text-center flex flex-col items-center justify-center">
        <AlertTriangle className="w-16 h-16 text-red-500 mb-4" />
        <h3 className="text-xl font-bold text-white">Record Not Found</h3>
        <p className="text-gray-400 mt-2">{error || 'Unable to load validation details.'}</p>
        <Link to="/" className="mt-6 px-5 py-2.5 bg-purpleNeon text-white rounded-xl text-sm font-semibold">
          Back to Dashboard
        </Link>
      </div>
    )
  }

  const scores = idea.validation_scores || {}

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen relative">
      <div className="glow-overlay w-[600px] h-[600px] bg-indigoNeon/5 rounded-full top-[10%] left-[30%]"></div>
      
      {/* HEADER CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 relative z-10">
        <div className="flex items-center gap-4">
          <Link 
            to="/" 
            className="p-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 rounded-xl transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <span className="text-[10px] text-purpleNeon uppercase tracking-widest font-black">
              Validation Report
            </span>
            <h2 className="text-3xl font-black text-white mt-1 leading-tight">{idea.title}</h2>
            <p className="text-xs text-gray-400 mt-0.5">{idea.industry} • Created on {new Date(idea.created_at).toLocaleDateString()}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigoNeon/20 hover:bg-indigoNeon/30 border border-indigoNeon/30 text-white font-bold rounded-xl text-sm transition-all shadow-glow"
          >
            <Download className="w-4 h-4" />
            PDF Report
          </button>
          <Link
            to={`/ideas/${idea.id}/chat`}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purpleNeon to-indigoNeon text-white font-bold rounded-xl text-sm transition-all shadow-glow"
          >
            <MessageSquare className="w-4 h-4" />
            Consult Advisor
          </Link>
          <button
            onClick={handleDelete}
            className="p-2.5 bg-red-950/20 hover:bg-red-500/25 border border-red-500/25 text-red-300 hover:text-white rounded-xl transition-all"
            title="Delete Validation"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
        
        {/* LEFT COLUMN: SCORECARD & SCORES BREAKDOWN */}
        <div className="flex flex-col gap-6 lg:col-span-1">
          
          {/* OVERALL SCORE PANEL */}
          <div className="glass-panel p-6 rounded-3xl border-purpleNeon/15 flex flex-col items-center justify-center text-center">
            <h3 className="font-extrabold text-white mb-4 tracking-wide text-sm uppercase">
              Venture Scorecard
            </h3>
            <ScoreGauge score={idea.overall_score || 0} />
            <p className="text-xs text-gray-400 mt-4 leading-5 max-w-[220px]">
              Composite assessment calculated from feasibility, scalabilty, risk, and validation metrics.
            </p>
          </div>

          {/* SCORES LIST BREAKDOWN */}
          <div className="glass-panel p-6 rounded-3xl border-purpleNeon/15 flex flex-col gap-4">
            <h4 className="font-bold text-white text-sm uppercase tracking-wider border-b border-white/5 pb-2">
              Assessment Metrics
            </h4>
            <div className="flex flex-col gap-4">
              {Object.entries(scores).map(([metric, val]) => {
                const name = metric.replace('_', ' ').replace('score', '').trim()
                const isRisk = metric.toLowerCase() === 'risk'
                const displayVal = val
                
                // Color configuration: Risk bar is red/green flipped
                const getBarColor = () => {
                  if (isRisk) {
                    return val >= 60 ? 'bg-red-500' : 'bg-emerald-500'
                  }
                  return val >= 80 ? 'bg-emerald-400' : val >= 60 ? 'bg-cyan-400' : 'bg-red-400'
                }

                return (
                  <div key={metric} className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center text-xs font-semibold">
                      <span className="capitalize text-gray-300">{name}</span>
                      <span className="text-white">{displayVal}/100</span>
                    </div>
                    <div className="w-full bg-[#1b1731] h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${getBarColor()}`}
                        style={{ width: `${displayVal}%` }}
                      ></div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

        </div>

        {/* MIDDLE/RIGHT COLUMN: BUSINESS PLAN ANALYSIS */}
        <div className="flex flex-col gap-8 lg:col-span-2">
          
          {/* PROBLEM / SOLUTION SUMMARY CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-panel p-6 rounded-3xl border-purpleNeon/10">
              <div className="flex items-center gap-2 mb-3 text-cyanNeon">
                <Target className="w-5 h-5" />
                <h4 className="font-bold text-white">Problem Statement</h4>
              </div>
              <p className="text-xs leading-5 text-gray-300">{idea.problem_statement}</p>
            </div>

            <div className="glass-panel p-6 rounded-3xl border-purpleNeon/10">
              <div className="flex items-center gap-2 mb-3 text-purpleNeon">
                <Lightbulb className="w-5 h-5" />
                <h4 className="font-bold text-white">Solution Concept</h4>
              </div>
              <p className="text-xs leading-5 text-gray-300">{idea.solution_summary}</p>
            </div>
          </div>

          {/* SWOT ANALYSIS */}
          {idea.swot_analysis && (
            <div className="glass-panel p-6 rounded-3xl border-purpleNeon/10">
              <h4 className="font-bold text-white text-lg mb-6 flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyanNeon" />
                SWOT Matrix
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* STRENGTHS */}
                <div className="bg-emerald-500/5 border border-emerald-500/15 p-5 rounded-2xl">
                  <h5 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Strengths
                  </h5>
                  <ul className="text-xs text-gray-300 flex flex-col gap-2 leading-5 list-disc pl-4">
                    {idea.swot_analysis.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>

                {/* WEAKNESSES */}
                <div className="bg-red-500/5 border border-red-500/15 p-5 rounded-2xl">
                  <h5 className="text-xs font-bold text-red-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Weaknesses
                  </h5>
                  <ul className="text-xs text-gray-300 flex flex-col gap-2 leading-5 list-disc pl-4">
                    {idea.swot_analysis.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>

                {/* OPPORTUNITIES */}
                <div className="bg-cyan-500/5 border border-cyan-500/15 p-5 rounded-2xl">
                  <h5 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4" />
                    Opportunities
                  </h5>
                  <ul className="text-xs text-gray-300 flex flex-col gap-2 leading-5 list-disc pl-4">
                    {idea.swot_analysis.opportunities.map((o, i) => <li key={i}>{o}</li>)}
                  </ul>
                </div>

                {/* THREATS */}
                <div className="bg-amber-500/5 border border-amber-500/15 p-5 rounded-2xl">
                  <h5 className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Flame className="w-4 h-4" />
                    Threats
                  </h5>
                  <ul className="text-xs text-gray-300 flex flex-col gap-2 leading-5 list-disc pl-4">
                    {idea.swot_analysis.threats.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </div>

              </div>
            </div>
          )}

          {/* MARKET RESEARCH CARD */}
          {idea.market_research && (
            <div className="glass-panel p-6 rounded-3xl border-purpleNeon/10 flex flex-col gap-6">
              <h4 className="font-bold text-white text-lg border-b border-white/5 pb-2 flex items-center gap-2">
                <Building className="w-5 h-5 text-cyanNeon" />
                Market & Competitor Analysis
              </h4>
              
              <div>
                <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Market Size & TAM</h5>
                <p className="text-xs leading-5 text-gray-300 bg-[#0c0919] p-4 rounded-xl border border-white/5">
                  {idea.market_research.market_size}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h5 className="text-xs font-bold text-red-400 uppercase tracking-wider mb-2">Customer Pain Points</h5>
                  <ul className="text-xs text-gray-300 list-disc pl-4 flex flex-col gap-2 leading-5">
                    {idea.market_research.target_pain_points.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                </div>

                <div>
                  <h5 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">Growth Drivers</h5>
                  <ul className="text-xs text-gray-300 list-disc pl-4 flex flex-col gap-2 leading-5">
                    {idea.market_research.growth_drivers.map((d, i) => <li key={i}>{d}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* RECOMMENDATIONS & TIMELINE */}
          {idea.recommendations && (
            <div className="glass-panel p-6 rounded-3xl border-purpleNeon/10 flex flex-col gap-6">
              <h4 className="font-bold text-white text-lg border-b border-white/5 pb-2 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-cyanNeon" />
                Expert Recommendations & Launch Roadmap
              </h4>

              <div className="space-y-4">
                <div className="p-4 bg-[#0c0919] rounded-2xl border border-white/5">
                  <p className="text-xs font-bold text-purpleNeon uppercase tracking-widest mb-2">Phase 1: Immediate Steps (0-3 Months)</p>
                  <ul className="text-xs text-gray-300 list-disc pl-4 flex flex-col gap-1.5 leading-5">
                    {idea.recommendations.short_term_steps.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>

                <div className="p-4 bg-[#0c0919] rounded-2xl border border-white/5">
                  <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2">Phase 2: Launch & Operations (3-12 Months)</p>
                  <ul className="text-xs text-gray-300 list-disc pl-4 flex flex-col gap-1.5 leading-5">
                    {idea.recommendations.medium_term_steps.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>

                <div className="p-4 bg-[#0c0919] rounded-2xl border border-white/5">
                  <p className="text-xs font-bold text-cyanNeon uppercase tracking-widest mb-2">Pivot & Contingency Paths</p>
                  <ul className="text-xs text-gray-300 list-disc pl-4 flex flex-col gap-1.5 leading-5">
                    {idea.recommendations.pivot_scenarios.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                </div>
              </div>

              {/* FINAL VERDICT BOX */}
              <div className={`p-6 rounded-2xl border flex flex-col gap-2 ${
                (idea.overall_score || 0) >= 60 
                  ? 'bg-emerald-500/5 border-emerald-500/20' 
                  : 'bg-red-500/5 border-red-500/20'
              }`}>
                <h5 className={`text-sm font-bold uppercase tracking-wider ${
                  (idea.overall_score || 0) >= 60 ? 'text-emerald-400' : 'text-red-400'
                }`}>
                  Final Expert Verdict
                </h5>
                <p className="text-xs leading-5 text-gray-200">
                  {idea.recommendations.final_verdict}
                </p>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  )
}
