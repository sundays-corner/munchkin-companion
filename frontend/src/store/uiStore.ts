import { create } from 'zustand';

type Tab = 'dashboard' | 'dice' | 'combat' | 'log' | 'rules';

interface UIStore {
  activeTab: Tab;
  isEditing: boolean;
  setActiveTab: (tab: Tab) => void;
  setEditing: (v: boolean) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  activeTab: 'dashboard',
  isEditing: false,
  setActiveTab: (tab) => set({ activeTab: tab }),
  setEditing: (v) => set({ isEditing: v }),
}));
