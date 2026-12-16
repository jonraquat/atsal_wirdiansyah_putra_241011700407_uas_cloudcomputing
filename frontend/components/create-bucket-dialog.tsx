"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "@/lib/api";
import type { ApiResponse, Bucket } from "@/types";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const createBucketSchema = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Nama bucket minimal 3 karakter")
    .max(50, "Nama bucket maksimal 50 karakter")
    .regex(
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
      "Gunakan huruf kecil, angka, dan tanda hubung (-) saja"
    ),
  description: z.string().trim().max(255, "Maksimal 255 karakter").optional(),
});

type CreateBucketForm = z.infer<typeof createBucketSchema>;

interface CreateBucketDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (bucket: Bucket) => void;
}

export function CreateBucketDialog({
  open,
  onClose,
  onCreated,
}: CreateBucketDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateBucketForm>({
    resolver: zodResolver(createBucketSchema),
    defaultValues: { name: "", description: "" },
  });

  React.useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const onSubmit = async (values: CreateBucketForm) => {
    try {
      const response = await api.post<ApiResponse<{ bucket: Bucket }>>(
        "/buckets",
        {
          name: values.name,
          description: values.description || undefined,
        }
      );
      const created = response.data.data?.bucket;
      if (!created) throw new Error("Bucket gagal dibuat");
      toast.success(`Bucket "${created.name}" berhasil dibuat`);
      onCreated(created);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Gagal membuat bucket"));
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Buat Bucket Baru"
      description="Bucket digunakan untuk mengelompokkan folder dan dokumen akademik."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="bucket-name"
            className="block text-sm font-medium text-slate-700"
          >
            Nama Bucket (slug)
          </label>
          <Input
            id="bucket-name"
            placeholder="contoh: bucket-skripsi"
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs text-red-600">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="bucket-description"
            className="block text-sm font-medium text-slate-700"
          >
            Deskripsi (opsional)
          </label>
          <Input
            id="bucket-description"
            placeholder="Dokumen tugas akhir mahasiswa"
            {...register("description")}
          />
          {errors.description && (
            <p className="text-xs text-red-600">{errors.description.message}</p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              "Buat Bucket"
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
