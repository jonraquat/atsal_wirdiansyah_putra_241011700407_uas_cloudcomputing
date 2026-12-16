"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Cloud, Loader2, Menu } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { useBucketStore } from "@/store/bucket-store";
import type { ApiResponse, User } from "@/types";
import { Sidebar } from "@/components/sidebar";
import { CreateBucketDialog } from "@/components/create-bucket-dialog";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const activeBucketId = typeof params?.id === "string" ? params.id : undefined;

  const { token, hydrated, hydrate, setUser, logout } = useAuthStore();
  const { fetchBuckets, addBucket, reset: resetBuckets } = useBucketStore();

  const [authChecked, setAuthChecked] = React.useState(false);
  const [createBucketOpen, setCreateBucketOpen] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    hydrate();
  }, [hydrate]);

  React.useEffect(() => {
    if (!hydrated) return;

    if (!token) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    const verifySessionAndLoad = async () => {
      try {
        const res = await api.get<ApiResponse<{ user: User }>>("/auth/me");
        if (cancelled) return;
        const user = res.data.data?.user;
        if (user) {
          setUser(user);
        }
        await fetchBuckets();
        if (!cancelled) {
          setAuthChecked(true);
        }
      } catch {
        if (!cancelled) {
          logout();
          resetBuckets();
          router.replace("/login");
        }
      }
    };

    void verifySessionAndLoad();

    return () => {
      cancelled = true;
    };
  }, [hydrated, token, router, setUser, fetchBuckets, logout, resetBuckets]);

  if (!hydrated || !authChecked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        <p className="mt-3 text-sm font-medium">Memuat Kampus Cloud Storage...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        activeBucketId={activeBucketId}
        onOpenCreateBucket={() => setCreateBucketOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar khusus mobile */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
              aria-label="Buka sidebar bucket"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <Cloud className="h-5 w-5 text-emerald-600" />
              <span className="text-sm font-bold text-slate-900">
                Bucket Storage
              </span>
            </div>
          </div>
          <span className="text-[11px] font-medium text-emerald-700">
            Kampus Cloud
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <CreateBucketDialog
        open={createBucketOpen}
        onClose={() => setCreateBucketOpen(false)}
        onCreated={(bucket) => {
          addBucket(bucket);
          router.push(`/buckets/${bucket.id}`);
        }}
      />
    </div>
  );
}
