"use client";

import * as React from "react";
import { CheckCircle2, FileWarning, Loader2, UploadCloud } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";

export interface UploadProgressItem {
  id: string;
  fileName: string;
  size: number;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

interface UploadDropzoneProps {
  targetLabel: string;
  onFilesSelected: (files: File[]) => void;
  uploads: UploadProgressItem[];
  disabled?: boolean;
}

export function UploadDropzone({
  targetLabel,
  onFilesSelected,
  uploads,
  disabled = false,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) {
      onFilesSelected(dropped);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (selected.length > 0) {
      onFilesSelected(selected);
    }
    e.target.value = "";
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors",
          isDragging
            ? "border-emerald-500 bg-emerald-50/70"
            : "border-slate-300 bg-white hover:border-emerald-400 hover:bg-emerald-50/30",
          disabled && "cursor-not-allowed opacity-60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled}
        />
        <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="text-sm text-slate-700">
          Seret file ke sini untuk mengunggah ke{" "}
          <span className="font-semibold text-emerald-700">{targetLabel}</span>
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Atau klik area ini untuk memilih file (PDF, DOCX, XLSX, JPG/JPEG • Maks. 10 MB)
        </p>
      </div>

      {uploads.length > 0 && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
          {uploads.map((item) => (
            <div key={item.id} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-700">
                  {item.status === "uploading" && (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-600" />
                  )}
                  {item.status === "done" && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  )}
                  {item.status === "error" && (
                    <FileWarning className="h-3.5 w-3.5 shrink-0 text-red-600" />
                  )}
                  <span className="truncate">{item.fileName}</span>
                  <span className="shrink-0 text-slate-400">
                    ({formatBytes(item.size)})
                  </span>
                </span>
                <span className="shrink-0 font-medium text-slate-600">
                  {item.status === "error" ? "Gagal" : `${item.progress}%`}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={cn(
                    "h-full transition-all duration-200",
                    item.status === "error" ? "bg-red-500" : "bg-emerald-500"
                  )}
                  style={{ width: `${item.progress}%` }}
                />
              </div>
              {item.error && (
                <p className="text-[11px] text-red-600">{item.error}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
