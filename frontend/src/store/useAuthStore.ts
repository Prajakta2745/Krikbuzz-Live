"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { UserDto } from "@/types/cricket";

interface AuthState {
  token: string | null;
  user: UserDto | null;
  authModalOpen: boolean;
  authModalMode: "login" | "signup";
  setAuth: (token: string, user: UserDto) => void;
  logout: () => void;
  openAuthModal: (mode?: "login" | "signup") => void;
  closeAuthModal: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      authModalOpen: false,
      authModalMode: "login",
      setAuth: (token, user) =>
        set({ token, user, authModalOpen: false }),
      logout: () => set({ token: null, user: null }),
      openAuthModal: (mode = "login") =>
        set({ authModalOpen: true, authModalMode: mode }),
      closeAuthModal: () => set({ authModalOpen: false }),
    }),
    {
      name: "krikbuzz_auth",
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);
