import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

interface ProtectedRouteProps {
  children: React.ReactNode
  requireAdmin?: boolean
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requireAdmin }) => {
  const { isAuthenticated, loading, user } = useAuthStore()

  if (loading) {
    return (
      <div className="min-h-screen bg-brandBg flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-purpleNeon border-t-transparent rounded-full animate-spin duration-1000 mb-4 shadow-glow"></div>
        <p className="text-gray-400 font-medium tracking-wide">Securing session...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (requireAdmin && user && !user.is_admin) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
