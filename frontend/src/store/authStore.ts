import { create } from 'zustand';
import { AuthUser } from '../types/game';

interface AuthState {
  user: AuthUser | null;
  token: string;
  isAuthenticated: boolean;
  setAuth: (user: AuthUser, token: string) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: '',
  isAuthenticated: false,
  setAuth: (user, token) => set({ user, token, isAuthenticated: true }),
}));
