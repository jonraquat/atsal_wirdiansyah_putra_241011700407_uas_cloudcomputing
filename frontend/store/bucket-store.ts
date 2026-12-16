"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import type { ApiResponse, Bucket } from "@/types";

interface BucketState {
  buckets: Bucket[];
  loading: boolean;
  error: string | null;
  fetchBuckets: () => Promise<Bucket[]>;
  addBucket: (bucket: Bucket) => void;
  removeBucket: (id: string) => void;
  reset: () => void;
}

export const useBucketStore = create<BucketState>((set) => ({
  buckets: [],
  loading: false,
  error: null,

  fetchBuckets: async () => {
    set({ loading: true, error: null });
    try {
      const res = await api.get<ApiResponse<{ buckets: Bucket[] }>>("/buckets");
      const list = res.data.data?.buckets ?? [];
      set({ buckets: list, loading: false });
      return list;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memuat daftar bucket";
      set({ loading: false, error: message });
      return [];
    }
  },

  addBucket: (bucket) =>
    set((state) => ({
      buckets: [...state.buckets, bucket],
    })),

  removeBucket: (id) =>
    set((state) => ({
      buckets: state.buckets.filter((b) => b.id !== id),
    })),

  reset: () => set({ buckets: [], loading: false, error: null }),
}));
