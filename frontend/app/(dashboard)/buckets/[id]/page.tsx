"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronRight,
  FolderPlus,
  Globe,
  Home,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/utils";
import { useBucketStore } from "@/store/bucket-store";
import type {
  ApiResponse,
  BucketStats,
  FileItem,
  FolderItem,
} from "@/types";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/search-bar";
import {
  UploadDropzone,
  type UploadProgressItem,
} from "@/components/upload-dropzone";
import { FileGrid } from "@/components/file-grid";
import { CreateFolderDialog } from "@/components/create-folder-dialog";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";

type DeleteTarget =
  | { type: "bucket"; id: string; name: string }
  | { type: "folder"; id: string; name: string }
  | { type: "file"; id: string; name: string }
  | null;

export default function BucketDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const bucketId = params.id;

  const { buckets, fetchBuckets, removeBucket } = useBucketStore();
  const activeBucket = buckets.find((b) => b.id === bucketId);

  const [allFolders, setAllFolders] = React.useState<FolderItem[]>([]);
  const [files, setFiles] = React.useState<FileItem[]>([]);
  const [stats, setStats] = React.useState<BucketStats | null>(null);
  const [currentFolderId, setCurrentFolderId] = React.useState<string | null>(null);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [globalSearch, setGlobalSearch] = React.useState(false);

  const [loadingContent, setLoadingContent] = React.useState(true);
  const [createFolderOpen, setCreateFolderOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<DeleteTarget>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [downloadingFileId, setDownloadingFileId] = React.useState<string | null>(
    null
  );
  const [uploads, setUploads] = React.useState<UploadProgressItem[]>([]);

  const toolbarFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const loadBucketData = React.useCallback(
    async (folderId: string | null, query: string, isGlobal: boolean) => {
      setLoadingContent(true);
      try {
        const foldersPromise = api.get<ApiResponse<{ folders: FolderItem[] }>>(
          `/buckets/${bucketId}/folders`
        );
        const statsPromise = api.get<ApiResponse<BucketStats>>(
          `/buckets/${bucketId}/stats`
        );

        const trimmedQuery = query.trim();
        const filesPromise =
          trimmedQuery && isGlobal
            ? api.get<ApiResponse<{ files: FileItem[] }>>("/files/search", {
                params: { q: trimmedQuery },
              })
            : api.get<ApiResponse<{ files: FileItem[] }>>(
                `/buckets/${bucketId}/files`,
                {
                  params: trimmedQuery
                    ? { q: trimmedQuery }
                    : { folderId: folderId ?? "null" },
                }
              );

        const [foldersRes, statsRes, filesRes] = await Promise.all([
          foldersPromise,
          statsPromise,
          filesPromise,
        ]);

        setAllFolders(foldersRes.data.data?.folders ?? []);
        setStats(statsRes.data.data ?? null);
        setFiles(filesRes.data.data?.files ?? []);
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Gagal memuat isi bucket"));
      } finally {
        setLoadingContent(false);
      }
    },
    [bucketId]
  );

  React.useEffect(() => {
    setCurrentFolderId(null);
    setSearchQuery("");
  }, [bucketId]);

  React.useEffect(() => {
    void loadBucketData(currentFolderId, searchQuery, globalSearch);
  }, [loadBucketData, currentFolderId, searchQuery, globalSearch]);

  // Bangun breadcrumb dari currentFolderId ke root
  const breadcrumbs = React.useMemo(() => {
    const chain: FolderItem[] = [];
    const folderMap = new Map(allFolders.map((f) => [f.id, f]));
    let cursorId: string | null = currentFolderId;
    const guard = new Set<string>();

    while (cursorId && !guard.has(cursorId)) {
      guard.add(cursorId);
      const found = folderMap.get(cursorId);
      if (!found) break;
      chain.unshift(found);
      cursorId = found.parentFolderId;
    }
    return chain;
  }, [allFolders, currentFolderId]);

  const visibleFolders = React.useMemo(() => {
    if (searchQuery.trim()) {
      return [];
    }
    return allFolders.filter(
      (f) => (f.parentFolderId ?? null) === currentFolderId
    );
  }, [allFolders, currentFolderId, searchQuery]);

  const targetPathLabel = React.useMemo(() => {
    const base = activeBucket?.name || stats?.name || "bucket";
    if (breadcrumbs.length === 0) return `${base}/`;
    return `${base}/${breadcrumbs.map((b) => b.name).join("/")}/`;
  }, [activeBucket?.name, stats?.name, breadcrumbs]);

  const handleUploadFiles = async (selectedFiles: File[]) => {
    const allowedExt = new Set(["pdf", "docx", "xlsx", "jpg", "jpeg"]);
    const maxBytes = 10 * 1024 * 1024;

    const batchItems: UploadProgressItem[] = selectedFiles.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      fileName: file.name,
      size: file.size,
      progress: 0,
      status: "uploading",
    }));

    setUploads((prev) => [...batchItems, ...prev].slice(0, 8));

    let successCount = 0;

    await Promise.all(
      selectedFiles.map(async (file, idx) => {
        const itemId = batchItems[idx]?.id ?? "";
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

        if (!allowedExt.has(ext)) {
          const msg = "Format wajib PDF, DOCX, XLSX, atau JPG/JPEG";
          setUploads((prev) =>
            prev.map((u) =>
              u.id === itemId ? { ...u, status: "error", error: msg } : u
            )
          );
          toast.error(`${file.name}: ${msg}`);
          return;
        }

        if (file.size > maxBytes) {
          const msg = "Ukuran melebihi batas 10 MB";
          setUploads((prev) =>
            prev.map((u) =>
              u.id === itemId ? { ...u, status: "error", error: msg } : u
            )
          );
          toast.error(`${file.name}: ${msg}`);
          return;
        }

        const formData = new FormData();
        formData.append("file", file);
        if (currentFolderId) {
          formData.append("folderId", currentFolderId);
        }

        try {
          await api.post(`/buckets/${bucketId}/files`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
            onUploadProgress: (progressEvent) => {
              const total = progressEvent.total || file.size || 1;
              const pct = Math.min(
                100,
                Math.round((progressEvent.loaded * 100) / total)
              );
              setUploads((prev) =>
                prev.map((u) =>
                  u.id === itemId ? { ...u, progress: pct } : u
                )
              );
            },
          });

          successCount += 1;
          setUploads((prev) =>
            prev.map((u) =>
              u.id === itemId ? { ...u, progress: 100, status: "done" } : u
            )
          );
        } catch (error) {
          const msg = getApiErrorMessage(error, "Upload gagal");
          setUploads((prev) =>
            prev.map((u) =>
              u.id === itemId ? { ...u, status: "error", error: msg } : u
            )
          );
          toast.error(`${file.name}: ${msg}`);
        }
      })
    );

    if (successCount > 0) {
      toast.success(`${successCount} file berhasil diunggah`);
      await Promise.all([
        loadBucketData(currentFolderId, searchQuery, globalSearch),
        fetchBuckets(),
      ]);
    }
  };

  const handleDownloadFile = async (file: FileItem) => {
    setDownloadingFileId(file.id);
    try {
      const response = await api.get<Blob>(`/files/${file.id}/download`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.originalName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Mengunduh "${file.originalName}"`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Gagal mengunduh file"));
    } finally {
      setDownloadingFileId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "bucket") {
        await api.delete(`/buckets/${deleteTarget.id}`);
        removeBucket(deleteTarget.id);
        toast.success(`Bucket "${deleteTarget.name}" berhasil dihapus`);
        setDeleteTarget(null);
        router.replace("/");
        return;
      }

      if (deleteTarget.type === "folder") {
        await api.delete(`/folders/${deleteTarget.id}`);
        toast.success(`Folder "${deleteTarget.name}" berhasil dihapus`);
        if (currentFolderId === deleteTarget.id) {
          setCurrentFolderId(null);
        }
      } else if (deleteTarget.type === "file") {
        await api.delete(`/files/${deleteTarget.id}`);
        toast.success(`File "${deleteTarget.name}" berhasil dihapus`);
      }

      setDeleteTarget(null);
      await Promise.all([
        loadBucketData(currentFolderId, searchQuery, globalSearch),
        fetchBuckets(),
      ]);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Gagal menghapus item"));
    } finally {
      setDeleting(false);
    }
  };

  const bucketDisplayName = activeBucket?.name || stats?.name || "Memuat...";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header & Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="truncate text-2xl font-bold tracking-tight text-slate-900">
              {bucketDisplayName}
            </h2>
            {stats && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                {stats.totalFiles} file • {formatBytes(stats.totalSize)}
              </span>
            )}
          </div>

          {activeBucket?.description && (
            <p className="text-xs text-slate-500">{activeBucket.description}</p>
          )}

          {/* Breadcrumb navigasi folder */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1 pt-1 text-xs text-slate-600"
          >
            <button
              type="button"
              onClick={() => {
                setCurrentFolderId(null);
                setSearchQuery("");
              }}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium hover:bg-slate-100 hover:text-emerald-700"
            >
              <Home className="h-3.5 w-3.5" />
              <span>{bucketDisplayName}</span>
            </button>
            {breadcrumbs.map((crumb) => (
              <React.Fragment key={crumb.id}>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => {
                    setCurrentFolderId(crumb.id);
                    setSearchQuery("");
                  }}
                  className="rounded px-1.5 py-0.5 font-medium hover:bg-slate-100 hover:text-emerald-700"
                >
                  {crumb.name}
                </button>
              </React.Fragment>
            ))}
          </nav>
        </div>

        {/* Toolbar kanan */}
        <div className="flex flex-wrap items-center gap-2">
          <SearchBar
            value={searchQuery}
            onChange={(q) => setSearchQuery(q)}
            placeholder="Cari nama..."
          />

          <Button
            variant={globalSearch ? "primary" : "outline"}
            size="md"
            onClick={() => setGlobalSearch((prev) => !prev)}
            title="Cari di seluruh bucket"
          >
            <Globe className="h-4 w-4" />
            <span className="hidden sm:inline">
              {globalSearch ? "Semua Bucket" : "Bucket Ini"}
            </span>
          </Button>

          <Button
            variant="outline"
            onClick={() => setCreateFolderOpen(true)}
          >
            <FolderPlus className="h-4 w-4" />
            Folder baru
          </Button>

          <input
            ref={toolbarFileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
            onChange={(e) => {
              const selected = e.target.files ? Array.from(e.target.files) : [];
              if (selected.length > 0) {
                void handleUploadFiles(selected);
              }
              e.target.value = "";
            }}
            className="hidden"
          />

          <Button onClick={() => toolbarFileInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Unggah file
          </Button>

          <Button
            variant="dangerOutline"
            onClick={() =>
              setDeleteTarget({
                type: "bucket",
                id: bucketId,
                name: bucketDisplayName,
              })
            }
          >
            <Trash2 className="h-4 w-4" />
            Hapus bucket
          </Button>
        </div>
      </div>

      {/* Dropzone */}
      <UploadDropzone
        targetLabel={targetPathLabel}
        onFilesSelected={(selected) => void handleUploadFiles(selected)}
        uploads={uploads}
      />

      {searchQuery.trim() && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900">
          <span>
            Menampilkan hasil pencarian{" "}
            <strong className="font-semibold">&ldquo;{searchQuery}&rdquo;</strong>{" "}
            ({globalSearch ? "lintas semua bucket" : `di ${bucketDisplayName}`})
          </span>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="font-semibold text-emerald-700 hover:underline"
          >
            Reset pencarian
          </button>
        </div>
      )}

      {/* Grid folder & file */}
      <FileGrid
        folders={visibleFolders}
        files={files}
        loading={loadingContent}
        isSearchMode={Boolean(searchQuery.trim())}
        onOpenFolder={(folder) => {
          setSearchQuery("");
          setCurrentFolderId(folder.id);
        }}
        onDeleteFolder={(folder) =>
          setDeleteTarget({ type: "folder", id: folder.id, name: folder.name })
        }
        onDownloadFile={(file) => void handleDownloadFile(file)}
        onDeleteFile={(file) =>
          setDeleteTarget({
            type: "file",
            id: file.id,
            name: file.originalName,
          })
        }
        downloadingFileId={downloadingFileId}
      />

      {/* Modals */}
      <CreateFolderDialog
        open={createFolderOpen}
        bucketId={bucketId}
        parentFolderId={currentFolderId}
        onClose={() => setCreateFolderOpen(false)}
        onCreated={() => {
          void loadBucketData(currentFolderId, searchQuery, globalSearch);
          void fetchBuckets();
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === "bucket"
            ? "Hapus Bucket?"
            : deleteTarget?.type === "folder"
            ? "Hapus Folder?"
            : "Hapus File?"
        }
        description={
          deleteTarget?.type === "bucket"
            ? `Bucket "${deleteTarget.name}" beserta seluruh folder dan file di dalamnya akan dihapus permanen.`
            : deleteTarget?.type === "folder"
            ? `Folder "${deleteTarget.name}" beserta seluruh subfolder dan file di dalamnya akan dihapus permanen.`
            : `File "${deleteTarget?.name ?? ""}" akan dihapus permanen dari penyimpanan.`
        }
        confirmLabel={
          deleteTarget?.type === "bucket"
            ? "Ya, Hapus Bucket"
            : deleteTarget?.type === "folder"
            ? "Ya, Hapus Folder"
            : "Ya, Hapus File"
        }
        loading={deleting}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
