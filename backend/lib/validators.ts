import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string({ required_error: "Nama wajib diisi" })
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  email: z
    .string({ required_error: "Email wajib diisi" })
    .trim()
    .toLowerCase()
    .email("Format email tidak valid"),
  password: z
    .string({ required_error: "Password wajib diisi" })
    .min(6, "Password minimal 6 karakter")
    .max(100, "Password maksimal 100 karakter"),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: "Email wajib diisi" })
    .trim()
    .toLowerCase()
    .email("Format email tidak valid"),
  password: z
    .string({ required_error: "Password wajib diisi" })
    .min(1, "Password wajib diisi"),
});

export const createBucketSchema = z.object({
  name: z
    .string({ required_error: "Nama bucket wajib diisi" })
    .trim()
    .toLowerCase()
    .min(3, "Nama bucket minimal 3 karakter")
    .max(50, "Nama bucket maksimal 50 karakter")
    .regex(
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
      "Nama bucket hanya boleh huruf kecil, angka, dan tanda hubung (-), serta tidak boleh diawali/diakhiri (-)"
    ),
  description: z
    .string()
    .trim()
    .max(255, "Deskripsi maksimal 255 karakter")
    .optional(),
});

export const createFolderSchema = z.object({
  name: z
    .string({ required_error: "Nama folder wajib diisi" })
    .trim()
    .min(1, "Nama folder tidak boleh kosong")
    .max(100, "Nama folder maksimal 100 karakter")
    .refine(
      (val) => !/[\\/:*?"<>|]/.test(val) && !val.includes(".."),
      "Nama folder mengandung karakter tidak valid"
    ),
  parentFolderId: z.string().uuid("parentFolderId harus berupa UUID valid").nullable().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateBucketInput = z.infer<typeof createBucketSchema>;
export type CreateFolderInput = z.infer<typeof createFolderSchema>;
