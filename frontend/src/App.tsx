import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Sidebar } from './components/Sidebar'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { IdeaForm } from './pages/IdeaForm'
import { IdeaDetails } from './pages/IdeaDetails'
import { AIAdvisor } from './pages/AIAdvisor'
import { AdminDashboard } from './pages/AdminDashboard'

export const App: React.FC = () => {
  const initializeAuth = useAuthStore((state) => state.initialize)
  const loading = useAuthStore((state) => state.loading)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  useEffect(() => {
    initializeAuth()
  }, [initializeAuth])

  if (loading) {
    return (
      <div className="min-h-screen bg-brandBg flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-purpleNeon border-t-transparent rounded-full animate-spin shadow-glow"></div>
        <p className="text-gray-400 mt-4 font-medium tracking-wide">Initializing session environment...</p>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* PUBLIC ROUTE */}
        <Route 
          path="/login" 
          element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} 
        />

        {/* PROTECTED WORKSPACE ROUTES */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <div className="flex min-h-screen bg-brandBg overflow-hidden">
                <Sidebar />
                <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/new-idea" element={<IdeaForm />} />
                    <Route path="/ideas/:id" element={<IdeaDetails />} />
                    <Route path="/ideas/:id/chat" element={<AIAdvisor />} />
                    <Route 
                      path="/admin" 
                      element={
                        <ProtectedRoute requireAdmin={true}>
                          <AdminDashboard />
                        </ProtectedRoute>
                      } 
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </div>
              </div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
