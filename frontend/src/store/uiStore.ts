import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UIState } from '../types';

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      language: 'en',
      sidebarOpen: true,
      setLanguage: (l) => {
        set({ language: l });
        document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.lang = l;
      },
      setSidebarOpen: (v) => set({ sidebarOpen: v }),
    }),
    {
      name: 'trivia-ui',
    }
  )
);
