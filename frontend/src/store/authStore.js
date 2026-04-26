import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      setUser: (user) => set({ user: user?.data ? user.data : user }),
      setAccessToken: (token) => set({ accessToken: token }),
      login: (user, accessToken) => {
        const u = user?.data ? user.data : user;
        set({ user: u, accessToken });
      },
      logout: () => set({ user: null, accessToken: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (s) => ({ accessToken: s.accessToken, user: s.user }),
    }
  )
);

export default useAuthStore;
