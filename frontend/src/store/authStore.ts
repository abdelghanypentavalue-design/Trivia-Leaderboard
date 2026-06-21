import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthState, AdminUser } from '../types';

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      adminUser: null,
      setAuth: (user: AdminUser) =>
        set({ isAuthenticated: true, adminUser: user }),
      clearAuth: () => set({ isAuthenticated: false, adminUser: null }),
    }),
    {
      name: 'trivia-auth',
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        adminUser: state.adminUser,
      }),
    }
  )
);
