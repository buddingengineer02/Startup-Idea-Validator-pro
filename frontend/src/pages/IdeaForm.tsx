import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Rocket, 
  HelpCircle, 
  FileText, 
  Upload, 
  Sparkles, 
  Cpu, 
  Database, 
  FileCheck 
} from 'lucide-react'
import { api } from '../store/authStore'

export const IdeaForm: React.FC = () => {
  const navigate = useNavigate()

  // Form Fields
  const [title, setTitle] = useState('')
  const [industry, setIndustry] = useState('')
  const [description, setDescription] = useState('')
  const [targetAudience, setTargetAudience] = useState('')
  const [competitors, setCompetitors] = useState('')
  const [problemStatement, setProblemStatement] = useState('')
  const [solutionSummary, setSolutionSummary] = useState('')
  const [file, setFile] = useState<File | null>(null)
  
  // States
  const [loading, setLoading] = useState(false)
  const [activeStep, setActiveStep] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const steps = [
    { label: 'Uploading documents...', icon: FileText },
    { label: 'Ingesting context to vector database...', icon: Database },
    { label: 'Running LangGraph agent workflow...', icon: Cpu },
    { label: 'Compiling ReportLab PDF scorecard...', icon: FileCheck }
  ]

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      if (selectedFile.type !== 'application/pdf') {
        alert('Only PDF files are supported.')
        return
      }
      setFile(selectedFile)
    }
  }

  const simulateProgress = async () => {
    setActiveStep(0)
    // Shift steps over time to match server progress
    setTimeout(() => setActiveStep(1), 2000)
    setTimeout(() => setActiveStep(2), 4000)
    setTimeout(() => setActiveStep(3), 8500)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    simulateProgress()

    const formData = new FormData()
    formData.append('title', title)
    formData.append('industry', industry)
    formData.append('description', description)
    formData.append('target_audience', targetAudience)
    formData.append('competitors', competitors)
    formData.append('problem_statement', problemStatement)
    formData.append('solution_summary', solutionSummary)
    if (file) {
      formData.append('file', file)
    }

    try {
      const response = await api.post('/api/ideas', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      navigate(`/ideas/${response.data.id}`)
    } catch (err: any) {
      console.error(err)
      setError(err.response?.data?.detail || 'An error occurred during idea validation. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen relative">
      <div className="glow-overlay w-[450px] h-[450px] bg-purpleNeon/10 rounded-full top-[20%] right-[10%]"></div>
      
      <div className="mb-8 relative z-10">
        <h2 className="text-3xl font-black text-white">New Startup Validation</h2>
        <p className="text-gray-400 mt-1">
          Submit your concept to our LangGraph multi-agent validator.
        </p>
      </div>

      {error && (
        <div className="glass-panel border-red-500/25 p-4 rounded-xl mb-6 text-red-200 text-sm max-w-3xl relative z-10">
          <p className="font-bold">Validation Error:</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      {/* VALIDATING PROGRESS OVERLAY */}
      {loading && (
        <div className="fixed inset-0 bg-brandBg/90 backdrop-blur-md flex items-center justify-center z-50 p-6">
          <div className="w-full max-w-md glass-panel p-8 rounded-3xl border-purpleNeon/30 shadow-glow flex flex-col items-center">
            <div className="w-14 h-14 border-4 border-cyanNeon border-t-transparent rounded-full animate-spin duration-700 mb-6 shadow-glowCyan"></div>
            
            <h3 className="text-xl font-bold text-white mb-6 tracking-wide">
              Analyzing Startup Idea
            </h3>

            <div className="w-full flex flex-col gap-4">
              {steps.map((step, idx) => {
                const Icon = step.icon
                const isCompleted = activeStep > idx
                const isActive = activeStep === idx
                return (
                  <div 
                    key={idx} 
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-300 ${
                      isCompleted 
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' 
                        : isActive 
                        ? 'bg-purpleNeon/10 border-purpleNeon/35 text-white shadow-glow' 
                        : 'border-white/5 text-gray-500'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${isActive ? 'animate-bounce text-cyanNeon' : ''}`} />
                    <span className="text-xs font-semibold">{step.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-w-3xl flex flex-col gap-6 relative z-10">
        
        {/* SECTION 1: GENERAL INFO */}
        <div className="glass-panel p-6 rounded-2xl border-purpleNeon/15 flex flex-col gap-4">
          <h3 className="text-lg font-bold text-white border-b border-white/5 pb-2 flex items-center gap-2">
            <Rocket className="w-5 h-5 text-cyanNeon" />
            General Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Startup Name / Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., GreenCart AI"
                className="px-4 py-3 bg-[#0c0919] border border-purpleNeon/25 rounded-xl text-white outline-none focus:border-purpleNeon text-sm"
              />
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Industry / Vertical
              </label>
              <input
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., E-commerce Logistics"
                className="px-4 py-3 bg-[#0c0919] border border-purpleNeon/25 rounded-xl text-white outline-none focus:border-purpleNeon text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              Core Concept / Description
              <span className="text-[10px] text-gray-500 capitalize font-medium">(detailed summary)</span>
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the overall business model, mechanics, and core operations of the startup..."
              className="px-4 py-3 bg-[#0c0919] border border-purpleNeon/25 rounded-xl text-white outline-none focus:border-purpleNeon text-sm resize-none"
            />
          </div>
        </div>

        {/* SECTION 2: TARGETING */}
        <div className="glass-panel p-6 rounded-2xl border-purpleNeon/15 flex flex-col gap-4">
          <h3 className="text-lg font-bold text-white border-b border-white/5 pb-2 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-cyanNeon" />
            Market Positioning
          </h3>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Target Audience / Customers
              </label>
              <input
                type="text"
                required
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Environmentally conscious Gen-Z shoppers"
                className="px-4 py-3 bg-[#0c0919] border border-purpleNeon/25 rounded-xl text-white outline-none focus:border-purpleNeon text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Key Competitors
              </label>
              <input
                type="text"
                required
                value={competitors}
                onChange={(e) => setCompetitors(e.target.value)}
                placeholder="e.g., EcoCart, GreenShipping, traditional courier APIs"
                className="px-4 py-3 bg-[#0c0919] border border-purpleNeon/25 rounded-xl text-white outline-none focus:border-purpleNeon text-sm"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: PROBLEM & SOLUTION */}
        <div className="glass-panel p-6 rounded-2xl border-purpleNeon/15 flex flex-col gap-4">
          <h3 className="text-lg font-bold text-white border-b border-white/5 pb-2 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyanNeon" />
            Problem & Solution Definition
          </h3>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Problem Statement
              </label>
              <textarea
                required
                rows={3}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="Explain the specific user pain points or market gap you have identified..."
                className="px-4 py-3 bg-[#0c0919] border border-purpleNeon/25 rounded-xl text-white outline-none focus:border-purpleNeon text-sm resize-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Solution Summary
              </label>
              <textarea
                required
                rows={3}
                value={solutionSummary}
                onChange={(e) => setSolutionSummary(e.target.value)}
                placeholder="Outline how your product solves the problem and what value is unlocked..."
                className="px-4 py-3 bg-[#0c0919] border border-purpleNeon/25 rounded-xl text-white outline-none focus:border-purpleNeon text-sm resize-none"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: FILE UPLOAD (RAG) */}
        <div className="glass-panel p-6 rounded-2xl border-purpleNeon/15 flex flex-col gap-4">
          <h3 className="text-lg font-bold text-white border-b border-white/5 pb-2 flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyanNeon" />
            PDF Business Pitch (Optional RAG Indexing)
          </h3>

          <div className="border border-dashed border-[#9333ea]/30 rounded-2xl p-6 bg-[#0c0919]/55 hover:bg-[#0c0919]/80 transition-all flex flex-col items-center justify-center relative">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <Upload className="w-8 h-8 text-[#9333ea] mb-3" />
            
            {file ? (
              <div className="text-center">
                <p className="text-sm font-bold text-emerald-400">PDF File Selected</p>
                <p className="text-xs text-gray-400 mt-1">{file.name}</p>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm text-gray-300 font-semibold">Select PDF Document</p>
                <p className="text-[10px] text-gray-500 mt-1">Upload pitching briefs, whitepapers or plans (Max 10MB)</p>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="py-4 bg-gradient-to-r from-purpleNeon via-indigoNeon to-purpleNeon hover:from-purpleNeon/90 hover:to-indigoNeon/90 text-white rounded-2xl font-extrabold text-sm transition-all duration-300 shadow-glow hover:shadow-[0_0_25px_rgba(124,58,237,0.7)] flex items-center justify-center gap-2"
        >
          <Cpu className="w-5 h-5 text-cyanNeon" />
          Analyze Startup Concept
        </button>

      </form>
    </div>
  )
}
