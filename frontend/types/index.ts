export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface Bucket {
  id: string;
  name: string;
  description: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
  fileCount: number;
  folderCount: number;
  totalSize: number;
}

export interface BucketStats {
  bucketId: string;
  name: string;
  totalFiles: number;
  totalFolders: number;
  totalSize: number;
  lastUpdatedAt: string;
}

export interface FolderItem {
  id: string;
  name: string;
  bucketId: string;
  parentFolderId: string | null;
  createdAt: string;
  updatedAt: string;
  fileCount?: number;
  subfolderCount?: number;
}

export interface FileItem {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  extension: string;
  size: number;
  storagePath: string;
  bucketId: string;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
  folder?: {
    id: string;
    name: string;
  } | null;
  bucket?: {
    id: string;
    name: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}
