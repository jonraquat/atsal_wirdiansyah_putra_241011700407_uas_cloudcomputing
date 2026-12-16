"use client";

import * as React from "react";
import {
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  File as FileGenericIcon,
  Folder,
  FolderOpen,
  Trash2,
} from "lucide-react";
import { formatBytes, formatDate } from "@/lib/utils";
import type { FileItem, FolderItem } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface FileGridProps {
  folders: FolderItem[];
  files: FileItem[];
  loading?: boolean;
  isSearchMode?: boolean;
  onOpenFolder: (folder: FolderItem) => void;
  onDeleteFolder: (folder: FolderItem) => void;
  onDownloadFile: (file: FileItem) => void;
  onDeleteFile: (file: FileItem) => void;
  downloadingFileId?: string | null;
}

function getFileTypeMeta(extension: string) {
  const ext = extension.toLowerCase();
  if (ext === "pdf") {
    return {
      icon: FileText,
      iconBg: "bg-red-50 text-red-600",
      badgeVariant: "red" as const,
      label: "PDF",
    };
  }
  if (ext === "docx") {
    return {
      icon: FileText,
      iconBg: "bg-blue-50 text-blue-600",
      badgeVariant: "blue" as const,
      label: "DOCX",
    };
  }
  if (ext === "xlsx") {
    return {
      icon: FileSpreadsheet,
      iconBg: "bg-emerald-50 text-emerald-600",
      badgeVariant: "emerald" as const,
      label: "XLSX",
    };
  }
  if (ext === "jpg" || ext === "jpeg") {
    return {
      icon: FileImage,
      iconBg: "bg-amber-50 text-amber-600",
      badgeVariant: "amber" as const,
      label: ext.toUpperCase(),
    };
  }
  return {
    icon: FileGenericIcon,
    iconBg: "bg-slate-100 text-slate-600",
    badgeVariant: "default" as const,
    label: ext.toUpperCase() || "FILE",
  };
}

export function FileGrid({
  folders,
  files,
  loading = false,
  isSearchMode = false,
  onOpenFolder,
  onDeleteFolder,
  onDownloadFile,
  onDeleteFile,
  downloadingFileId,
}: FileGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    );
  }

  const isEmpty = folders.length === 0 && files.length === 0;
  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <FolderOpen className="h-6 w-6" />
        </div>
        <p className="text-sm font-medium text-slate-700">
          {isSearchMode
            ? "Tidak ada file yang cocok dengan kata kunci pencarian."
            : "Folder ini kosong. Unggah file atau buat folder baru."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {folders.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Folder ({folders.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {folders.map((folder) => (
              <div
                key={folder.id}
                className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition-all hover:border-emerald-300 hover:shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => onOpenFolder(folder)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <Folder className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 group-hover:text-emerald-700">
                      {folder.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {folder.fileCount ?? 0} file
                      {typeof folder.subfolderCount === "number" &&
                      folder.subfolderCount > 0
                        ? ` • ${folder.subfolderCount} subfolder`
                        : ""}
                    </p>
                  </div>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDeleteFolder(folder)}
                  title={`Hapus folder ${folder.name}`}
                  className="ml-2 shrink-0 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {files.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            File ({files.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {files.map((file) => {
              const meta = getFileTypeMeta(file.extension);
              const IconComponent = meta.icon;
              const isDownloading = downloadingFileId === file.id;

              return (
                <div
                  key={file.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${meta.iconBg}`}
                    >
                      <IconComponent className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-sm font-semibold text-slate-800"
                        title={file.originalName}
                      >
                        {file.originalName}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                        <span className="text-xs text-slate-500">
                          {formatBytes(file.size)}
                        </span>
                      </div>
                      {isSearchMode && (file.bucket || file.folder) && (
                        <p className="mt-1 truncate text-[11px] text-emerald-700">
                          Lokasi: {file.bucket ? `${file.bucket.name}/` : ""}
                          {file.folder ? file.folder.name : "root"}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-[11px] text-slate-400">
                      {formatDate(file.createdAt)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onDownloadFile(file)}
                        disabled={isDownloading}
                        title={`Unduh ${file.originalName}`}
                      >
                        <Download className="h-3.5 w-3.5" />
                        {isDownloading ? "..." : "Unduh"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeleteFile(file)}
                        title={`Hapus ${file.originalName}`}
                        className="text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
