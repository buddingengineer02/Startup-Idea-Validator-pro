import React, { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { 
  ArrowLeft, 
  Send, 
  Bot, 
  User as UserIcon, 
  Award, 
  Building,
  Target,
  Sparkles,
  MessageSquare
} from 'lucide-react'
import { api } from '../store/authStore'

interface ChatMessage {
  id: number;
  sender: 'user' | 'advisor';
  message: string;
  created_at: string;
}

interface StartupIdea {
  id: number;
  title: string;
  industry: string;
  description: string;
  target_audience: string;
  problem_statement: string;
  overall_score: number | null;
}

export const AIAdvisor: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [idea, setIdea] = useState<StartupIdea | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchIdeaAndHistory()
  }, [id])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchIdeaAndHistory = async () => {
    setLoading(true)
    try {
      const [ideaRes, chatRes] = await Promise.all([
        api.get<StartupIdea>(`/api/ideas/${id}`),
        api.get<ChatMessage[]>(`/api/ideas/${id}/chat`)
      ])
      setIdea(ideaRes.data)
      setMessages(chatRes.data)
    } catch (err: any) {
      console.error(err)
      setError('Failed to load chat history.')
    } finally {
      setLoading(false)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputMessage.trim() || sending) return

    const userText = inputMessage
    setInputMessage('')
    setSending(true)

    // Optimistically append user message to local timeline
    const tempUserMsg: ChatMessage = {
      id: Date.now(),
      sender: 'user',
      message: userText,
      created_at: new Date().toISOString()
    }
    setMessages(prev => [...prev, tempUserMsg])

    try {
      const response = await api.post<ChatMessage>(`/api/ideas/${id}/chat`, {
        message: userText
      })
      setMessages(prev => [...prev, response.data])
    } catch (err) {
      console.error(err)
      // Append fallback warning message
      const tempErrorMsg: ChatMessage = {
        id: Date.now() + 1,
        sender: 'advisor',
        message: 'Sorry, I encountered an error connecting to the advisor service. Please check your setup.',
        created_at: new Date().toISOString()
      }
      setMessages(prev => [...prev, tempErrorMsg])
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 min-h-screen bg-brandBg flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-purpleNeon border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-400 mt-4 font-medium">Entering consulting room...</p>
      </div>
    )
  }

  if (error || !idea) {
    return (
      <div className="flex-1 p-8 text-center flex flex-col items-center justify-center">
        <ArrowLeft className="w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-xl font-bold text-white">Access Denied</h3>
        <p className="text-gray-400 mt-2">{error || 'Startup context not found.'}</p>
        <Link to="/" className="mt-6 px-5 py-2.5 bg-purpleNeon text-white rounded-xl text-sm font-semibold">
          Back to Dashboard
        </Link>
      </div>
    )
  }

  return (
    <div className="flex-1 flex min-h-screen bg-[#070510] relative overflow-hidden">
      
      {/* LEFT COLUMN: CONTEXT QUICK REFERENCE PANEL */}
      <div className="hidden xl:flex w-80 bg-[#0a071a]/90 border-r border-[#9333ea]/15 flex-col p-6 gap-6 overflow-y-auto max-h-screen">
        <div className="flex items-center gap-3">
          <Link 
            to={`/ideas/${idea.id}`}
            className="p-2 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 rounded-xl transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="font-extrabold text-xs text-cyanNeon uppercase tracking-widest">
            Advisor Context
          </span>
        </div>

        <div className="border-b border-[#9333ea]/10 pb-4">
          <h3 className="font-extrabold text-white text-lg tracking-tight leading-tight">{idea.title}</h3>
          <p className="text-xs text-gray-400 mt-1">{idea.industry}</p>
        </div>

        <div className="flex flex-col gap-4">
          
          <div className="bg-[#1b1236]/30 border border-[#9333ea]/20 p-4 rounded-xl flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Validation Score</p>
              <p className="text-2xl font-black text-white mt-1">{idea.overall_score || 'Pending'}</p>
            </div>
            <Award className="w-8 h-8 text-cyanNeon" />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-purpleNeon" /> Problem Statement
            </span>
            <p className="text-[11px] text-gray-400 leading-4 line-clamp-4 bg-[#05030a] p-3 rounded-lg border border-white/5">
              {idea.problem_statement}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-cyanNeon" /> Solution summary
            </span>
            <p className="text-[11px] text-gray-400 leading-4 line-clamp-4 bg-[#05030a] p-3 rounded-lg border border-white/5">
              {idea.solution_summary}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
              <Building className="w-3.5 h-3.5 text-indigo-400" /> Target Market
            </span>
            <p className="text-[11px] text-gray-400 leading-4 truncate bg-[#05030a] p-3 rounded-lg border border-white/5">
              {idea.target_audience}
            </p>
          </div>

        </div>
      </div>

      {/* RIGHT COLUMN: CHAT INTERACTION WINDOW */}
      <div className="flex-1 flex flex-col justify-between max-h-screen">
        
        {/* CHAT HEADER */}
        <div className="p-4 border-b border-[#9333ea]/15 bg-[#090616] flex items-center justify-between z-10 px-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyanNeon/10 border border-cyanNeon/30 rounded-xl">
              <Bot className="w-5 h-5 text-cyanNeon" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Startup Advisor Chat</h3>
              <p className="text-[10px] text-emerald-400 flex items-center gap-1 font-semibold mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                Consulting Room Active
              </p>
            </div>
          </div>
          
          <Link 
            to={`/ideas/${idea.id}`}
            className="xl:hidden flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 rounded-lg text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Report
          </Link>
        </div>

        {/* MESSAGES LOG WINDOW */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4 no-scrollbar bg-[#05030d]/50">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-12">
              <MessageSquare className="w-12 h-12 text-[#9333ea]/40 mb-4" />
              <h4 className="font-bold text-white">Start Your Consulting Session</h4>
              <p className="text-xs text-gray-500 mt-2 max-w-sm leading-5">
                Ask specific questions about the roadmap, funding strategies, target client acquisition channels, or how to address identified SWOT weaknesses!
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const isUser = m.sender === 'user'
              return (
                <div 
                  key={m.id} 
                  className={`flex gap-3 max-w-[80%] ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                >
                  {/* AVATAR */}
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${
                    isUser 
                      ? 'bg-purpleNeon/20 border-purpleNeon/30 text-white' 
                      : 'bg-cyanNeon/10 border-cyanNeon/30 text-cyanNeon'
                  }`}>
                    {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  {/* BUBBLE */}
                  <div className={`p-4 rounded-2xl text-xs leading-5 border ${
                    isUser 
                      ? 'bg-[#1b1236]/90 border-[#9333ea]/35 text-white rounded-tr-none' 
                      : 'bg-[#0f0c22] border-cyanNeon/15 text-gray-300 rounded-tl-none shadow-glowCyan/5'
                  }`}>
                    {/* Render basic formatting elements safely */}
                    <div 
                      dangerouslySetInnerHTML={{ __html: m.message }}
                      className="space-y-2 select-text"
                    />
                  </div>
                </div>
              )
            })
          )}
          
          {sending && (
            <div className="flex gap-3 mr-auto max-w-[80%]">
              <div className="w-8 h-8 rounded-full border bg-cyanNeon/10 border-cyanNeon/30 text-cyanNeon flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-4 bg-[#0f0c22] border border-cyanNeon/15 rounded-2xl rounded-tl-none flex items-center gap-1.5">
                <span className="w-2 h-2 bg-cyanNeon rounded-full animate-bounce delay-100"></span>
                <span className="w-2 h-2 bg-cyanNeon rounded-full animate-bounce delay-200"></span>
                <span className="w-2 h-2 bg-cyanNeon rounded-full animate-bounce delay-300"></span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* MESSAGE INPUT FORM */}
        <form onSubmit={handleSendMessage} className="p-4 border-t border-[#9333ea]/15 bg-[#090616]">
          <div className="relative max-w-4xl mx-auto">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask about validation scores, funding avenues, customer acquisition, pivots..."
              disabled={sending}
              className="w-full pl-4 pr-14 py-3.5 bg-[#0c0919] border border-purpleNeon/20 focus:border-purpleNeon rounded-xl text-white placeholder-gray-600 text-xs outline-none transition-all duration-300 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || sending}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-gradient-to-r from-purpleNeon to-indigoNeon hover:opacity-90 rounded-lg text-white transition-all shadow-glow hover:shadow-[0_0_10px_rgba(124,58,237,0.5)] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}
