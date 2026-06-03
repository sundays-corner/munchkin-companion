import { create } from 'zustand';
import { AuthUser } from '../types/game';

interface AuthState {
  user: AuthUser | null;
  initData: string;
  isAuthenticated: boolean;
  setAuth: (user: AuthUser, initData: string) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initData: '',
  isAuthenticated: false,
  setAuth: (user, initData) => set({ user, initData, isAuthenticated: true }),
}));
