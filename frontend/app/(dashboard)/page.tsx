"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Database, Loader2, Plus } from "lucide-react";
import { useBucketStore } from "@/store/bucket-store";
import { Button } from "@/components/ui/button";
import { CreateBucketDialog } from "@/components/create-bucket-dialog";

export default function DashboardHomePage() {
  const router = useRouter();
  const { buckets, loading, addBucket } = useBucketStore();
  const [createOpen, setCreateOpen] = React.useState(false);

  React.useEffect(() => {
    if (!loading && buckets.length > 0) {
      const firstBucket = buckets[0];
      if (firstBucket) {
        router.replace(`/buckets/${firstBucket.id}`);
      }
    }
  }, [loading, buckets, router]);

  if (loading || buckets.length > 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        <p className="mt-2 text-sm">Membuka bucket...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
        <Database className="h-7 w-7" />
      </div>
      <h2 className="text-xl font-bold text-slate-900">
        Belum Ada Bucket Tersedia
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        Buat bucket pertama Anda untuk mulai menyimpan dokumen akademik di Kampus
        Cloud Storage.
      </p>
      <Button className="mt-6" onClick={() => setCreateOpen(true)}>
        <Plus className="h-4 w-4" />
        Buat Bucket Pertama
      </Button>

      <CreateBucketDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(bucket) => {
          addBucket(bucket);
          router.push(`/buckets/${bucket.id}`);
        }}
      />
    </div>
  );
}
