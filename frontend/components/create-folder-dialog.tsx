"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "@/lib/api";
import type { ApiResponse, FolderItem } from "@/types";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const createFolderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama folder wajib diisi")
    .max(100, "Nama folder maksimal 100 karakter")
    .refine(
      (v) => !/[\\/:*?"<>|]/.test(v) && !v.includes(".."),
      "Nama folder mengandung karakter terlarang"
    ),
});

type CreateFolderForm = z.infer<typeof createFolderSchema>;

interface CreateFolderDialogProps {
  open: boolean;
  bucketId: string;
  parentFolderId: string | null;
  onClose: () => void;
  onCreated: (folder: FolderItem) => void;
}

export function CreateFolderDialog({
  open,
  bucketId,
  parentFolderId,
  onClose,
  onCreated,
}: CreateFolderDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateFolderForm>({
    resolver: zodResolver(createFolderSchema),
    defaultValues: { name: "" },
  });

  React.useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const onSubmit = async (values: CreateFolderForm) => {
    try {
      const response = await api.post<ApiResponse<{ folder: FolderItem }>>(
        `/buckets/${bucketId}/folders`,
        {
          name: values.name,
          parentFolderId,
        }
      );
      const created = response.data.data?.folder;
      if (!created) throw new Error("Folder gagal dibuat");
      toast.success(`Folder "${created.name}" berhasil dibuat`);
      onCreated(created);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Gagal membuat folder"));
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Folder Baru"
      description="Buat folder di lokasi bucket yang sedang aktif."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="folder-name"
            className="block text-sm font-medium text-slate-700"
          >
            Nama Folder
          </label>
          <Input
            id="folder-name"
            placeholder="contoh: Semester_Ganjil_2026"
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs text-red-600">{errors.name.message}</p>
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
                Membuat...
              </>
            ) : (
              "Buat Folder"
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
