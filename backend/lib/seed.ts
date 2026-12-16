export interface DefaultBucketSeed {
  name: string;
  description: string;
  folders: readonly string[];
}

export const DEFAULT_BUCKETS_SEED: readonly DefaultBucketSeed[] = [
  {
    name: "bucket-akademik",
    description: "Data mahasiswa",
    folders: [
      "Data_Mahasiswa",
      "Data_Nilai",
      "Kartu_Rencana_Studi",
      "Transkrip_Nilai",
    ],
  },
  {
    name: "bucket-dosen",
    description: "Data dosen",
    folders: ["Data_Dosen", "RPS", "Materi_Pengajaran"],
  },
  {
    name: "bucket-materi",
    description: "Materi perkuliahan",
    folders: ["Modul", "Slide", "Video"],
  },
  {
    name: "bucket-administrasi",
    description: "Dokumen administrasi",
    folders: ["Surat_Menyurat", "Keuangan", "SK"],
  },
  {
    name: "bucket-arsip",
    description: "Arsip akademik",
    folders: ["Arsip_Akademik", "Arsip_Lain"],
  },
];
