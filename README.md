# Kampus Cloud Storage — `Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing`

Aplikasi web simulasi **Bucket Storage** untuk institusi pendidikan (**Kampus Cloud Storage**) yang memisahkan **Frontend (Next.js 14 App Router)** dan **Backend (Next.js 14 API-only Route Handlers — tanpa Express)** dengan database **PostgreSQL** dan **Prisma ORM**.

---

## Daftar Isi
1. [Arsitektur Sistem](#arsitektur-sistem)
2. [Prasyarat](#prasyarat)
3. [Instalasi & Menjalankan Lokal](#instalasi--menjalankan-lokal)
4. [Daftar Endpoint API](#daftar-endpoint-api)
5. [Panduan Deploy Publik (Vercel / Railway / Cloud Storage)](#panduan-deploy-publik)
6. [Laporan UAS Cloud Computing](#laporan-uas-cloud-computing)

---

## Arsitektur Sistem

```
Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing/
├── backend/   # Next.js 14 API-only (Route Handlers) + TypeScript + Prisma + PostgreSQL (port 5000)
├── frontend/  # Next.js 14 App Router + TypeScript + Tailwind CSS (port 3000)
└── README.md
```

### Diagram Arsitektur (Mermaid)

```mermaid
flowchart LR
    User["Pengguna (Browser / Mahasiswa / Dosen)"]
    FE["Frontend: Next.js 14 App Router\n(Port 3000 - Tailwind, Zustand, Axios)"]
    BE["Backend: Next.js 14 API-only\n(Port 5000 - Route Handlers, JWT, Zod, Rate-Limit)"]
    DB[("PostgreSQL 18\nDatabase: kampus_cloud_storage")]
    FS[("File Storage\nbackend/uploads/{userId}/{bucketId}/")]

    User -->|UI Interaktif| FE
    FE -->|REST API + Bearer JWT + CORS| BE
    BE -->|Prisma ORM| DB
    BE -->|Baca / Tulis / Hapus File| FS
```

### Alur Registrasi & Provisioning Bucket Default
Saat pengguna mendaftar melalui `POST /api/auth/register`, backend menjalankan **transaksi Prisma atomik** untuk membuat akun sekaligus **5 bucket default** dan folder awal:

| # | Nama Bucket | Fungsi | Folder Awal Otomatis |
|---|---|---|---|
| 1 | `bucket-akademik` | Data mahasiswa | `Data_Mahasiswa`, `Data_Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai` |
| 2 | `bucket-dosen` | Data dosen | `Data_Dosen`, `RPS`, `Materi_Pengajaran` |
| 3 | `bucket-materi` | Materi perkuliahan | `Modul`, `Slide`, `Video` |
| 4 | `bucket-administrasi` | Dokumen administrasi | `Surat_Menyurat`, `Keuangan`, `SK` |
| 5 | `bucket-arsip` | Arsip akademik | `Arsip_Akademik`, `Arsip_Lain` |

---

## Prasyarat

- **Node.js** v18+ (disarankan v20+) & **npm**
- **PostgreSQL** aktif di `localhost:5432`
- Database **`kampus_cloud_storage`** sudah dibuat di PostgreSQL:
  ```bash
  createdb -U postgres kampus_cloud_storage
  ```
  atau melalui `psql`:
  ```sql
  CREATE DATABASE kampus_cloud_storage;
  ```

---

## Instalasi & Menjalankan Lokal

### 1. Setup Backend (`port 5000`)

```bash
cd backend
npm install
```

Salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial PostgreSQL dan `JWT_SECRET` acak (jangan pernah commit `.env`):

```env
DATABASE_URL="postgresql://postgres:PASSWORD_ANDA@localhost:5432/kampus_cloud_storage?schema=public"
JWT_SECRET="isi-dengan-string-acak-minimal-32-karakter"
JWT_EXPIRES_IN="7d"
FRONTEND_ORIGIN="http://localhost:3000"
UPLOAD_DIR="./uploads"
```

Sinkronisasi skema database dengan Prisma:

- Jika database `kampus_cloud_storage` sudah memiliki tabel:
  ```bash
  npx prisma db pull
  npx prisma generate
  ```
- Jika database masih kosong:
  ```bash
  npx prisma migrate dev --name init
  npx prisma generate
  ```

Jalankan server backend:

```bash
npm run dev
```

Backend berjalan di `http://localhost:5000` (cek health: `http://localhost:5000/api/health`).

### 2. Setup Frontend (`port 3000`)

Buka terminal baru:

```bash
cd frontend
npm install
```

Pastikan file `frontend/.env.local` berisi:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Jalankan server frontend:

```bash
npm run dev
```

Buka browser di `http://localhost:3000`.

---

## Daftar Endpoint API

Semua endpoint berada di prefix `/api` dan mengembalikan format JSON konsisten:
`{ "success": boolean, "message": string, "data"?: ... }`

### Auth (`/api/auth`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `POST` | `/api/auth/register` | Publik (Rate-limited) | Registrasi user + seed 5 bucket default & folder awal dalam transaksi Prisma, mengembalikan JWT |
| `POST` | `/api/auth/login` | Publik (Rate-limited) | Login email & password, mengembalikan JWT + profil user |
| `GET` | `/api/auth/me` | Bearer JWT | Mengambil profil pengguna yang sedang login |

### Buckets (`/api/buckets`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `GET` | `/api/buckets` | Bearer JWT | Daftar bucket milik user beserta jumlah file, folder, dan total ukuran |
| `POST` | `/api/buckets` | Bearer JWT | Membuat bucket baru (slug unik per user) |
| `DELETE` | `/api/buckets/:id` | Bearer JWT | Menghapus bucket, seluruh folder, record file, serta file fisik di `uploads/` |
| `GET` | `/api/buckets/:id/stats` | Bearer JWT | Statistik bucket (total file, total folder, ukuran total, waktu update terakhir) |

### Folders (`/api/buckets/:id/folders` & `/api/folders/:id`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `GET` | `/api/buckets/:id/folders` | Bearer JWT | Daftar folder dalam bucket (mendukung `?parentFolderId=`) |
| `POST` | `/api/buckets/:id/folders` | Bearer JWT | Membuat folder baru (`{ name, parentFolderId? }`) |
| `DELETE` | `/api/folders/:id` | Bearer JWT | Menghapus folder secara rekursif beserta subfolder dan file fisik |

### Files & Search (`/api/buckets/:id/files` & `/api/files/*`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `POST` | `/api/buckets/:id/files` | Bearer JWT | Upload file (`multipart/form-data`: field `file`, opsional `folderId`). Validasi `.pdf`, `.docx`, `.xlsx`, `.jpg/.jpeg` (maks 10 MB) |
| `GET` | `/api/buckets/:id/files` | Bearer JWT | Daftar file per folder (`?folderId=`) atau pencarian dalam bucket (`?q=`) |
| `GET` | `/api/files/search?q=` | Bearer JWT | Pencarian global lintas seluruh bucket milik user |
| `GET` | `/api/files/:id/download` | Bearer JWT | Stream/unduh file dengan header `Content-Disposition: attachment` |
| `DELETE` | `/api/files/:id` | Bearer JWT | Menghapus record file di DB dan file fisik di disk |

---

## Panduan Deploy Publik

### 1. Database PostgreSQL Managed
Gunakan layanan PostgreSQL cloud seperti **Neon**, **Supabase**, atau **Railway PostgreSQL**, lalu dapatkan `DATABASE_URL` produksi. Jalankan migrasi:
```bash
npx prisma migrate deploy
```

### 2. Deploy Backend
- **Opsi A — Railway / Render / VPS (Direkomendasikan untuk penyimpanan lokal `uploads/`)**:
  - Pasang **Persistent Volume** di mount path `/app/uploads` (set `UPLOAD_DIR=/app/uploads`).
  - Set Environment Variables: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `FRONTEND_ORIGIN=https://<domain-frontend-vercel>.vercel.app`, `UPLOAD_DIR=/app/uploads`.
  - Build command: `npx prisma generate && npm run build`
  - Start command: `npm run start`
- **Opsi B — Vercel Serverless (Sudah Terintegrasi `@vercel/blob`)**:
  - `backend/lib/upload.ts` sudah mendukung **Vercel Blob** secara otomatis ketika environment variable `BLOB_READ_WRITE_TOKEN` tersedia, sehingga file upload bersifat persisten di Vercel (dan otomatis fallback ke `backend/uploads/` saat dijalankan lokal).
  - Tambahkan **PostgreSQL Cloud** (mis. Neon / Supabase / Vercel Postgres) ke `DATABASE_URL` serta jalankan `npx prisma migrate deploy` (atau gunakan script `npm run vercel-build`).
  - Pastikan `FRONTEND_ORIGIN` diisi URL produksi frontend Vercel (bisa dipisah koma jika lebih dari satu origin) agar header CORS mengizinkan request dari frontend.

### 3. Deploy Frontend (Vercel)
1. Push repository ke GitHub/GitLab.
2. Import project di Vercel dengan **Root Directory** = `frontend`.
3. Tambahkan Environment Variable di Vercel:
   - `NEXT_PUBLIC_API_URL` = `https://<domain-backend-anda>/api`
4. Deploy dan pastikan domain frontend sudah didaftarkan pada `FRONTEND_ORIGIN` di backend.

---

## Laporan UAS Cloud Computing

- **Judul Proyek**: Kampus Cloud Storage — Simulasi Bucket Storage Berbasis Web
- **Identitas Proyek**: `Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing`
- **Stack Teknologi**: Next.js 14 (App Router), TypeScript Strict, PostgreSQL, Prisma ORM, JWT, Bcrypt, Zod, Tailwind CSS, Axios, Zustand, Sonner.

### Ringkasan Komponen Utama
1. **Lapisan Presentasi (`frontend/`)**: Menyediakan antarmuka autentikasi (`/login`, `/register`) dan dashboard 2 kolom (`/buckets/[id]`) dengan sidebar daftar bucket, total kapasitas terpakai, navigasi breadcrumb folder, drag-and-drop multi-file upload dengan progress bar, pencarian realtime (debounce 300ms), serta unduh/hapus file.
2. **Lapisan API & Keamanan (`backend/`)**: Dibangun murni dengan Next.js 14 Route Handlers (`app/api/**`) tanpa Express. Mengimplementasikan CORS terbatas pada `middleware.ts`, security headers (helmet-like), in-memory rate-limiting pada endpoint autentikasi, validasi skema dengan Zod, verifikasi JWT, pengecekan kepemilikan resource pada setiap query, serta validasi ekstensi/MIME/ukuran file + sanitasi path upload.
3. **Lapisan Persistensi (`PostgreSQL + Prisma`)**: Mengelola 4 tabel relasional (`users`, `buckets`, `folders` dengan self-relation bertingkat, dan `files` dengan metadata path fisik).

### Checklist Screenshot Pengujian (Dokumentasi Laporan)
- [ ] **1. Halaman Register & Login**: Tampilan kartu registrasi dan login dengan validasi input.
- [ ] **2. Seed 5 Bucket Default**: Sidebar menampilkan `bucket-akademik`, `bucket-dosen`, `bucket-materi`, `bucket-administrasi`, `bucket-arsip` beserta folder awal masing-masing.
- [ ] **3. Buat Bucket Baru**: Modal "Buat bucket" berhasil menambahkan bucket baru (misal `bucket-skripsi`).
- [ ] **4. Buat Folder & Navigasi Breadcrumb**: Modal "Folder baru" membuat subfolder dan breadcrumb navigasi berfungsi.
- [ ] **5. Upload File (Drag & Drop)**: Upload file PDF, DOCX, XLSX, dan JPG/JPEG (maks 10 MB) dengan progress bar dan pembaruan counter sidebar.
- [ ] **6. Pencarian Realtime**: Pencarian nama file di bucket aktif dan lintas seluruh bucket.
- [ ] **7. Unduh & Hapus File / Folder / Bucket**: Aksi download file berjalan dan konfirmasi penghapusan membersihkan data DB serta file fisik.
- [ ] **8. Deploy Publik**: Aplikasi frontend & backend dapat diakses melalui URL publik produksi.
