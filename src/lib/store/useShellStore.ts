import { create } from "zustand";

/**
 * LifeOS shell store — shared client-side UI state only.
 *
 * Responsible for shell UI state that is shared across components but
 * does not belong to any feature domain. No business data, no API
 * responses, no persistence to localStorage.
 *
 * State:
 *   - mobileNavOpen: visibility of the mobile navigation Sheet drawer.
 *   - desktopSidebarCollapsed: collapse state of the desktop sidebar.
 *
 * These two states are independent: mobile drawer visibility is unrelated
 * to desktop sidebar collapse.
 */
interface ShellState {
  mobileNavOpen: boolean;
  desktopSidebarCollapsed: boolean;

  setMobileNavOpen: (open: boolean) => void;
  setDesktopSidebarCollapsed: (collapsed: boolean) => void;

  toggleMobileNav: () => void;
  toggleDesktopSidebarCollapse: () => void;
}

export const useShellStore = create<ShellState>((set) => ({
  mobileNavOpen: false,
  desktopSidebarCollapsed: false,

  setMobileNavOpen: (open: boolean) => {
    set({ mobileNavOpen: open });
  },

  setDesktopSidebarCollapsed: (collapsed: boolean) => {
    set({ desktopSidebarCollapsed: collapsed });
  },

  toggleMobileNav: () => {
    set((state) => ({ mobileNavOpen: !state.mobileNavOpen }));
  },

  toggleDesktopSidebarCollapse: () => {
    set((state) => ({
      desktopSidebarCollapsed: !state.desktopSidebarCollapsed,
    }));
  },
}));
