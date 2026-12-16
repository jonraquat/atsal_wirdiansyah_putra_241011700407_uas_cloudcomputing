"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Cloud, LogOut, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth-store";
import { useBucketStore } from "@/store/bucket-store";
import { formatBytes, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { BucketList } from "@/components/bucket-list";

interface SidebarProps {
  activeBucketId?: string;
  onOpenCreateBucket: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  activeBucketId,
  onOpenCreateBucket,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const buckets = useBucketStore((s) => s.buckets);
  const loading = useBucketStore((s) => s.loading);
  const resetBuckets = useBucketStore((s) => s.reset);

  const totalUsedBytes = React.useMemo(
    () => buckets.reduce((acc, b) => acc + (b.totalSize || 0), 0),
    [buckets]
  );

  const handleLogout = () => {
    logout();
    resetBuckets();
    toast.success("Anda telah keluar");
    router.replace("/login");
  };

  const sidebarContent = (
    <aside className="flex h-full w-72 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900">
                Bucket Storage
              </h1>
              <p className="text-[11px] font-medium text-emerald-700">
                Kampus Cloud Storage
              </p>
            </div>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
              aria-label="Tutup menu"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <Button
          onClick={() => {
            onOpenCreateBucket();
            onCloseMobile?.();
          }}
          className="mt-4 w-full"
        >
          <Plus className="h-4 w-4" />
          Buat bucket
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Daftar Bucket
          </span>
          <span className="text-[11px] text-slate-400">
            {buckets.length} bucket
          </span>
        </div>
        <BucketList
          buckets={buckets}
          activeBucketId={activeBucketId}
          loading={loading}
          onSelect={onCloseMobile}
        />
      </div>

      <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          Total terpakai:{" "}
          <span className="font-semibold text-slate-900">
            {formatBytes(totalUsedBytes)}
          </span>{" "}
          di{" "}
          <span className="font-semibold text-slate-900">
            {buckets.length} bucket
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-800">
              {user?.name || "Pengguna"}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {user?.email || ""}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            title="Keluar"
            className="shrink-0 text-slate-600 hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>

        <p className="text-[10px] leading-tight text-slate-400">
          Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing
        </p>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:h-screen lg:sticky lg:top-0">
        {sidebarContent}
      </div>

      {/* Drawer mobile */}
      <div
        className={cn(
          "fixed inset-0 z-40 lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <div
          className={cn(
            "fixed inset-0 bg-slate-900/40 transition-opacity",
            mobileOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={onCloseMobile}
        />
        <div
          className={cn(
            "fixed inset-y-0 left-0 z-50 transition-transform duration-200",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {sidebarContent}
        </div>
      </div>
    </>
  );
}
