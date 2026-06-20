import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Lightbulb, 
  MessageSquare, 
  Shield, 
  LogOut, 
  User, 
  Rocket 
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'

export const Sidebar: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    {
      name: 'Dashboard',
      path: '/',
      icon: LayoutDashboard
    },
    {
      name: 'New Idea',
      path: '/new-idea',
      icon: Lightbulb
    }
  ]

  // Add Admin item if user is admin
  if (user?.is_admin) {
    navItems.push({
      name: 'Admin Panel',
      path: '/admin',
      icon: Shield
    })
  }

  return (
    <aside className="w-64 min-h-screen bg-[#090616] border-r border-[#9333ea]/15 flex flex-col justify-between p-6 z-10">
      <div className="flex flex-col gap-8">
        {/* LOGO */}
        <Link to="/" className="flex items-center gap-3 px-2">
          <div className="p-2 bg-purpleNeon/20 border border-purpleNeon/45 rounded-lg shadow-glow">
            <Rocket className="w-6 h-6 text-cyanNeon" />
          </div>
          <div>
            <h1 className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-300 to-cyan-400 text-sm tracking-wider">
              VAL-PRO AI
            </h1>
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">
              SaaS Validator
            </span>
          </div>
        </Link>

        {/* NAVIGATION LINKS */}
        <nav className="flex flex-col gap-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                  isActive 
                    ? 'bg-purpleNeon/15 border border-purpleNeon/30 text-white font-medium shadow-glow' 
                    : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-cyanNeon' : 'text-gray-400'}`} />
                <span className="text-sm">{item.name}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* USER PROFILE INFO & LOGOUT */}
      <div className="flex flex-col gap-4 border-t border-[#9333ea]/10 pt-4">
        {user && (
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-indigoNeon/30 border border-indigoNeon/40 flex items-center justify-center text-cyanNeon font-bold uppercase">
              {user.full_name ? user.full_name.substring(0, 2) : user.email.substring(0, 2)}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-gray-200 truncate">
                {user.full_name || 'Founder'}
              </p>
              <p className="text-[10px] text-gray-500 truncate">{user.email}</p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl w-full text-gray-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent transition-all duration-300"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-sm font-medium">Logout</span>
        </button>
      </div>
    </aside>
  )
}
