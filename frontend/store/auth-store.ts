"use client";

import { create } from "zustand";
import {
  clearAuthStorage,
  getStoredToken,
  setAuthCookie,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from "@/lib/auth";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  token: string | null;
  hydrated: boolean;
  setAuth: (token: string, user: User) => void;
  setUser: (user: User) => void;
  logout: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  hydrated: false,

  setAuth: (token, user) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      setAuthCookie(token);
    }
    set({ token, user, hydrated: true });
  },

  setUser: (user) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    }
    set({ user });
  },

  logout: () => {
    clearAuthStorage();
    set({ token: null, user: null, hydrated: true });
  },

  hydrate: () => {
    if (typeof window === "undefined") {
      set({ hydrated: true });
      return;
    }
    const token = getStoredToken();
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    let user: User | null = null;
    if (rawUser) {
      try {
        user = JSON.parse(rawUser) as User;
      } catch {
        user = null;
      }
    }
    if (token) {
      setAuthCookie(token);
    }
    set({ token, user, hydrated: true });
  },
}));
