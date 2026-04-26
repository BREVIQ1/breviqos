import { create } from 'zustand';

let toastIdCounter = 0;

const useUiStore = create((set) => ({
  // Sidebar
  sidebarCollapsed: false,
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  // Active timer
  activeTimer: null, // { taskId, taskTitle, startTime }
  setTimer: (timer) => set({ activeTimer: timer }),
  clearTimer: () => set({ activeTimer: null }),

  // Toasts
  toasts: [],
  addToast: (type, message) =>
    set((state) => ({
      toasts: [
        ...state.toasts,
        { id: ++toastIdCounter, type, message },
      ],
    })),
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export default useUiStore;
