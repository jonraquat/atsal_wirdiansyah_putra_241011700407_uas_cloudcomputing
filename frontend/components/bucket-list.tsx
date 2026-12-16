"use client";

import Link from "next/link";
import { Database } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Bucket } from "@/types";

interface BucketListProps {
  buckets: Bucket[];
  activeBucketId?: string;
  loading?: boolean;
  onSelect?: () => void;
}

export function BucketList({
  buckets,
  activeBucketId,
  loading = false,
  onSelect,
}: BucketListProps) {
  if (loading && buckets.length === 0) {
    return (
      <div className="space-y-2 px-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-10 animate-pulse rounded-lg bg-slate-100"
          />
        ))}
      </div>
    );
  }

  if (buckets.length === 0) {
    return (
      <p className="px-2 py-4 text-center text-xs text-slate-500">
        Belum ada bucket. Klik &ldquo;Buat bucket&rdquo; untuk memulai.
      </p>
    );
  }

  return (
    <nav aria-label="Daftar bucket" className="space-y-1">
      {buckets.map((bucket) => {
        const isActive = bucket.id === activeBucketId;
        return (
          <Link
            key={bucket.id}
            href={`/buckets/${bucket.id}`}
            onClick={onSelect}
            className={cn(
              "group flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors",
              isActive
                ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-900"
                : "border-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Database
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive
                    ? "text-emerald-600"
                    : "text-slate-400 group-hover:text-slate-600"
                )}
              />
              <span className="truncate">{bucket.name}</span>
            </span>
            <span
              className={cn(
                "ml-2 shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
                isActive
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {bucket.fileCount}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
