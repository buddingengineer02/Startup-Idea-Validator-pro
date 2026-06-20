import { create } from 'zustand'
import axios from 'axios'

export interface User {
  id: number;
  email: string;
  full_name: string | null;
  is_admin: boolean;
  created_at: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  initialize: () => Promise<void>;
}

// Configure global API Axios instance with Bearer token interceptor
export const api = axios.create({
  baseURL: '',
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('token'),
  user: null,
  isAuthenticated: !!localStorage.getItem('token'),
  loading: true,
  
  login: (token, user) => {
    localStorage.setItem('token', token)
    set({ token, user, isAuthenticated: true, loading: false })
  },
  
  logout: () => {
    localStorage.removeItem('token')
    set({ token: null, user: null, isAuthenticated: false, loading: false })
  },
  
  initialize: async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      set({ loading: false, isAuthenticated: false })
      return
    }
    
    try {
      const response = await api.get<User>('/api/auth/me')
      set({ user: response.data, isAuthenticated: true, loading: false })
    } catch (error) {
      console.warn('Session restoration failed, clearing token.', error)
      localStorage.removeItem('token')
      set({ token: null, user: null, isAuthenticated: false, loading: false })
    }
  }
}))
