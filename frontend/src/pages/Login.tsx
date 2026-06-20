import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Rocket, Mail, Lock, User, AlertCircle, KeyRound } from 'lucide-react'
import { useAuthStore, api } from '../store/authStore'

export const Login: React.FC = () => {
  const navigate = useNavigate()
  const loginStore = useAuthStore()

  // Form states
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (isRegister) {
        // Handle Registration
        const registerRes = await api.post('/api/auth/register', {
          email,
          password,
          full_name: fullName || null
        })
        
        // Log in automatically after registration
        const loginRes = await api.post('/api/auth/login', {
          email,
          password
        })
        
        loginStore.login(loginRes.data.access_token, registerRes.data)
      } else {
        // Handle Login
        const loginRes = await api.post('/api/auth/login', {
          email,
          password
        })
        
        const token = loginRes.data.access_token
        
        // Fetch current user details
        const meRes = await api.get('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })
        
        loginStore.login(token, meRes.data)
      }
      navigate('/')
    } catch (err: any) {
      console.error(err)
      const errMsg = err.response?.data?.detail || 'Authentication failed. Please verify credentials.'
      setError(typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen bg-brandBg flex items-center justify-center p-6 overflow-hidden">
      {/* GLOWING AMBIENT BACKGROUND DECORATIONS */}
      <div className="glow-overlay w-[400px] h-[400px] bg-purpleNeon/25 rounded-full top-[10%] left-[20%]"></div>
      <div className="glow-overlay w-[350px] h-[350px] bg-indigoNeon/20 rounded-full bottom-[15%] right-[20%]"></div>
      <div className="glow-overlay w-[300px] h-[300px] bg-cyanNeon/15 rounded-full top-[40%] right-[30%]"></div>

      <div className="w-full max-w-md glass-panel p-8 rounded-3xl z-10 border-[#9333ea]/20 shadow-glow relative">
        
        {/* LOGO */}
        <div className="flex flex-col items-center gap-2 mb-8">
          <div className="p-3 bg-purpleNeon/20 border border-purpleNeon/45 rounded-2xl shadow-glow">
            <Rocket className="w-8 h-8 text-cyanNeon" />
          </div>
          <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-300 to-cyan-400 tracking-wide mt-2">
            Startup Validator Pro
          </h2>
          <p className="text-xs text-gray-400 font-medium">
            AI Multi-Agent Assessment Platform
          </p>
        </div>

        {/* TAB SWITCHER */}
        <div className="flex bg-[#0f0c22]/80 p-1 rounded-xl mb-6 border border-[#9333ea]/15">
          <button
            type="button"
            onClick={() => { setIsRegister(false); setError(null); }}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-300 ${
              !isRegister ? 'bg-purpleNeon/25 text-white border border-purpleNeon/35' : 'text-gray-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setIsRegister(true); setError(null); }}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-300 ${
              isRegister ? 'bg-purpleNeon/25 text-white border border-purpleNeon/35' : 'text-gray-400 hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* ERROR BOX */}
        {error && (
          <div className="flex items-center gap-3 bg-red-950/40 border border-red-500/35 p-4 rounded-xl mb-6 text-red-200 text-sm">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <p className="leading-5">{error}</p>
          </div>
        )}

        {/* AUTH FORM */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          
          {isRegister && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jane Doe"
                  required
                  className="w-full pl-11 pr-4 py-3 bg-[#0d091a]/95 border border-[#9333ea]/20 rounded-xl focus:border-purpleNeon focus:ring-1 focus:ring-purpleNeon text-white placeholder-gray-600 text-sm outline-none transition-all duration-300"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full pl-11 pr-4 py-3 bg-[#0d091a]/95 border border-[#9333ea]/20 rounded-xl focus:border-purpleNeon focus:ring-1 focus:ring-purpleNeon text-white placeholder-gray-600 text-sm outline-none transition-all duration-300"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider ml-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full pl-11 pr-4 py-3 bg-[#0d091a]/95 border border-[#9333ea]/20 rounded-xl focus:border-purpleNeon focus:ring-1 focus:ring-purpleNeon text-white placeholder-gray-600 text-sm outline-none transition-all duration-300"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-purpleNeon via-indigoNeon to-purpleNeon hover:from-purpleNeon/90 hover:to-indigoNeon/90 text-white rounded-xl font-bold text-sm transition-all duration-300 mt-2 shadow-glow flex items-center justify-center gap-2 hover:shadow-[0_0_20px_rgba(124,58,237,0.6)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                {isRegister ? 'Create Account' : 'Sign In'}
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center text-xs text-gray-500 border-t border-[#9333ea]/10 pt-4">
          <p>Local-First Architecture • Optimized for laptops</p>
        </div>
      </div>
    </div>
  )
}
