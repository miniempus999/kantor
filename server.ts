import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type DocComponentId =
  | 'cp'
  | 'tp'
  | 'atp'
  | 'prota'
  | 'promes'
  | 'modul_ajar'
  | 'bahan_ajar'
  | 'lkpd'
  | 'asesmen';

interface GenerateRequestBody {
  schoolIdentity: {
    namaSekolah: string;
    kota: string;
    kepalaSekolah: string;
    nipKepalaSekolah: string;
    tahunAjaran: string;
  };
  teacher: {
    name: string;
    nip: string;
    role: string;
    subject: string;
  };
  task: {
    title: string;
    subject: string;
    phase: string;
    gradeLevel: string;
    semester: string;
    topic: string;
    alokasiWaktu: string;
    modelPembelajaran: string;
    selectedComponents: DocComponentId[];
    extraInstructions?: string;
  };
}

const COMPONENT_PROMPTS: Record<DocComponentId, { label: string; spec: string }> = {
  cp: {
    label: 'Capaian Pembelajaran (CP)',
    spec: `Susun dokumen **Capaian Pembelajaran (CP)** secara lengkap dan mendalam (bukan ringkas):
- Cantumkan Rasional Mata Pelajaran & Karakteristik Fase.
- Uraikan Capaian Pembelajaran Umum pada Fase tersebut sesuai Kurikulum Merdeka (BSKAP terbaru).
- Buat tabel pemetaan CP per Elemen (Elemen, Deskripsi Capaian Pembelajaran, Kompetensi Kunci, Lingkup Materi Esensial).`,
  },
  tp: {
    label: 'Tujuan Pembelajaran (TP)',
    spec: `Susun **Tujuan Pembelajaran (TP)** yang rinci dan operasional:
- Rumuskan minimal 6–10 butir Tujuan Pembelajaran bernomor kode (TP.1, TP.2, dst.) yang memuat unsur Kompetensi + Lingkup Materi + Konteks.
- Sertakan tabel pemetaan Elemen -> Kode TP -> Tujuan Pembelajaran -> Indikator Ketercapaian Tujuan Pembelajaran (IKTP) dengan kriteria ketercapaian konkret.`,
  },
  atp: {
    label: 'Alur Tujuan Pembelajaran (ATP)',
    spec: `Susun **Alur Tujuan Pembelajaran (ATP)** secara lengkap dan sistematis:
- Jelaskan prinsip penyusunan alur (dari konkret ke abstrak / sederhana ke kompleks).
- Buat **Tabel ATP lengkap** dengan kolom: No | Kode ATP | Elemen | Tujuan Pembelajaran | Materi Pokok | Alokasi Waktu (JP) | Dimensi Profil Pelajar Pancasila | Media/Sumber Belajar.
- Sertakan catatan penyesuaian alur untuk semester Ganjil & Genap.`,
  },
  prota: {
    label: 'Program Tahunan (Prota)',
    spec: `Susun **Program Tahunan (Prota)** lengkap untuk 1 Tahun Ajaran penuh:
- Cantumkan perhitungan minggu efektif (Semester 1 & Semester 2) serta jam tatap muka per minggu.
- Buat **Tabel Prota lengkap** Semester 1 & Semester 2 dengan kolom: No | Semester | Unit / Bab / Lingkup Materi | Tujuan Pembelajaran Terkait | Alokasi Waktu (JP) | Keterangan / Bulan Pelaksanaan.
- Tampilkan rekapitulasi total JP intrakurikuler dan asesmen sumatif.`,
  },
  promes: {
    label: 'Program Semester (Promes)',
    spec: `Susun **Program Semester (Promes)** rinci per bulan dan minggu efektif:
- Buat daftar perhitungan minggu efektif & minggu tidak efektif (STS, SAS, libur semester, kegiatan sekolah).
- Buat **Tabel Distribusi Mingguan Promes** lengkap (kolom: No | Materi / Tujuan Pembelajaran | JP | Bulan 1 [M1-M4] | Bulan 2 [M1-M4] | Bulan 3 [M1-M4] | Bulan 4 [M1-M4] | Bulan 5 [M1-M4] | Bulan 6 [M1-M4]) dengan penandaan JP di minggu terkait dan jadwal STS/SAS.`,
  },
  modul_ajar: {
    label: 'Modul Ajar Lengkap',
    spec: `Susun **Modul Ajar Kurikulum Merdeka LENGKAP DAN MENDALAM (multi-bagian siap mengajar beberapa pertemuan, jangan disingkat menjadi 1 lembar)**:
1. **Informasi Umum**: Kompetensi Awal, Dimensi Profil Pelajar Pancasila (jelaskan implementasi nyatanya), Sarana dan Prasarana, Target Peserta Didik (reguler, kesulitan belajar, pencapaian tinggi), Model & Metode Pembelajaran, Moda Pembelajaran.
2. **Komponen Inti**: Tujuan Pembelajaran, Pemahaman Bermakna (minimal 2 poin kontekstual), Pertanyaan Pemantik (3–5 pertanyaan kritis), Persiapan Pembelajaran guru sebelum masuk kelas.
3. **Kegiatan Pembelajaran Terperinci per Pertemuan** (buat rincian Pertemuan 1, Pertemuan 2, dan jika perlu Pertemuan 3 sesuai alokasi waktu!):
   - Setiap pertemuan wajib punya **Pendahuluan**, **Kegiatan Inti** (ikuti langkah sintaks model pembelajaran yang dipilih, sebutkan dialog/instruksi guru dan aktivitas siswa, plus **Pembelajaran Berdiferensiasi** konten/proses/produk), dan **Penutup**, lengkap dengan estimasi menit dalam tabel rapi.
4. **Asesmen Ringkas & Tindak Lanjut**: Jenis asesmen (diagnostik, formatif, sumatif), **Pengayaan** konkret untuk siswa cepat, dan **Remedial** konkret untuk siswa butuh bimbingan.
5. **Refleksi Pendidik & Refleksi Peserta Didik** (pertanyaan reflektif terstruktur), **Glosarium** (minimal 6 istilah penting), dan **Daftar Pustaka**.`,
  },
  bahan_ajar: {
    label: 'Bahan Ajar / Materi Mendalam',
    spec: `Susun **Bahan Ajar / Handout Siswa & Pegangan Guru yang LENGKAP (siap cetak banyak halaman, bukan ringkasan)**:
- Pendahuluan & Peta Konsep materi dalam format struktur teks jelas.
- Uraian materi mendalam yang terbagi menjadi beberapa sub-bab (Konsep Dasar, Penjelasan Mendalam, Contoh Nyata dalam Kehidupan Sehari-hari di Indonesia, Studi Kasus Mini / Ilustrasi Konkret).
- Kotak "Tahukah Kamu?" / Fakta Penting & Tips Belajar.
- Rangkuman Materi poin per poin serta daftar istilah kunci.`,
  },
  lkpd: {
    label: 'Lembar Kerja Peserta Didik (LKPD)',
    spec: `Susun **LKPD (Lembar Kerja Peserta Didik) SIAP CETAK** yang lengkap dan aplikatif:
- Kolom pengisian Identitas Siswa (Nama/Kelompok, Kelas, Tanggal).
- Judul LKPD yang menarik, Tujuan Kegiatan, Alat dan Bahan (jika praktik/eksplorasi), serta Petunjuk Pengerjaan yang jelas bagi siswa.
- **Aktivitas 1 (Stimulasi / Pengamatan)**: Stimulus bacaan/kasus nyata + pertanyaan pemandu.
- **Aktivitas 2 (Eksplorasi / Percobaan / Pemecahan Masalah Terbimbing)**: Langkah kerja berurutan, tabel pengamatan/data kosong untuk diisi siswa.
- **Aktivitas 3 (Analisis, Diskusi & Proyek Mini)**: Soal latihan bertingkat (mudah → menantang) beserta ruang/garis panduan jawaban dan bagian **Kesimpulan Siswa** serta **Penilaian Diri Siswa**.`,
  },
  asesmen: {
    label: 'Asesmen & Kisi-kisi Soal',
    spec: `Susun **Paket Asesmen Lengkap beserta Kisi-kisi, Soal, Kunci Jawaban & Rubrik Penilaian**:
1. **Asesmen Diagnostik Awal** (3–5 pertanyaan pemetaan kesiapan belajar non-kognitif & kognitif).
2. **Asesmen Formatif** (Lembar Observasi Sikap Profil Pelajar Pancasila & Rubrik Penilaian Keterampilan/Presentasi dalam tabel skala 1–4 lengkap dengan deskriptor).
3. **Kisi-Kisi Soal Asesmen Sumatif** dalam **Tabel Kisi-Kisi Lengkap** (kolom: No | Tujuan Pembelajaran | Lingkup Materi | Indikator Soal | Level Kognitif [C1–C6] | Bentuk Soal | Nomor Soal).
4. **Naskah Soal Asesmen Sumatif Lengkap**:
   - Bagian A: 10 Soal Pilihan Ganda (opsi A, B, C, D lengkap, kontekstual, sebagian HOTS).
   - Bagian B: 5 Soal Uraian/Esai HOTS berbasis kasus.
5. **Kunci Jawaban, Pembahasan Singkat & Pedoman Penskoran** (rumus nilai akhir & kriteria ketuntasan KKTP).`,
  },
};

const VALID_IDS: DocComponentId[] = [
  'cp',
  'tp',
  'atp',
  'prota',
  'promes',
  'modul_ajar',
  'bahan_ajar',
  'lkpd',
  'asesmen',
];

function sendSse(res: Response, payload: Record<string, unknown>) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

async function generateBatch(
  ai: GoogleGenAI,
  body: GenerateRequestBody,
  batchIds: DocComponentId[],
): Promise<Partial<Record<DocComponentId, string>>> {
  const { schoolIdentity, teacher, task } = body;

  const properties: Record<string, { type: Type; description: string }> = {};
  for (const id of batchIds) {
    properties[id] = {
      type: Type.STRING,
      description: `Konten Markdown lengkap untuk komponen ${COMPONENT_PROMPTS[id].label}. Gunakan heading ## / ###, daftar bernomor, dan tabel Markdown yang rapi.`,
    };
  }

  const componentSpecs = batchIds
    .map((id, idx) => `### ${idx + 1}. Kunci JSON: "${id}" (${COMPONENT_PROMPTS[id].label})\n${COMPONENT_PROMPTS[id].spec}`)
    .join('\n\n');

  const prompt = `Anda adalah pakar kurikulum pendidikan Indonesia dan guru profesional senior (${teacher.role} — ${teacher.name}).
Buatlah perangkat ajar Kurikulum Merdeka yang LENGKAP, MENDALAM, SIAP PAKAI DI KELAS, dan BUKAN ringkasan singkat 1 halaman.

KONTEKS SEKOLAH & GURU (JANGAN mengulang kop surat/tabel identitas panjang di awal tiap bagian karena kop & tabel identitas sudah otomatis disinkronkan oleh sistem aplikasi):
- Sekolah: ${schoolIdentity.namaSekolah} (${schoolIdentity.kota})
- Tahun Ajaran: ${schoolIdentity.tahunAjaran} · Semester: ${task.semester}
- Guru Pengampu: ${teacher.name} (NIP: ${teacher.nip || '-'})
- Mata Pelajaran: ${task.subject}
- Fase / Kelas: ${task.phase} / ${task.gradeLevel}
- Topik / Materi Pokok: ${task.topic}
- Judul Penugasan: ${task.title}
- Alokasi Waktu: ${task.alokasiWaktu}
- Model Pembelajaran: ${task.modelPembelajaran}
- Catatan Tambahan Guru: ${task.extraInstructions || 'Tidak ada catatan khusus; buat sedetail mungkin agar siap langsung dicetak dan digunakan mengajar.'}

KOMPONEN YANG HARUS DIBUAT PADA BATCH INI:
${componentSpecs}

ATURAN FORMAT OUTPUT:
- Tulis seluruh isi dalam Bahasa Indonesia baku pendidikan yang jelas, terstruktur, dan kaya materi.
- Gunakan Markdown murni yang rapi (heading \`##\`, \`###\`, bold, bullet/numbered list, dan tabel Markdown standar \`| ... |\`).
- Jangan menulis "sesuai dengan kebijakan masing-masing" atau memotong materi dengan "...dst". Berikan isi konkret yang lengkap dan siap pakai.
- Kembalikan HANYA JSON sesuai skema dengan kunci persis: ${batchIds.join(', ')}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'Anda adalah asisten perancang perangkat ajar Kurikulum Merdeka Indonesia yang menghasilkan dokumen pendidikan komprehensif, mendalam, dan siap cetak dengan tabel dan rubrik lengkap.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties,
        required: batchIds,
      },
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Record<string, string>;
  const result: Partial<Record<DocComponentId, string>> = {};
  for (const id of batchIds) {
    if (typeof parsed[id] === 'string' && parsed[id].trim()) {
      result[id] = parsed[id].trim();
    }
  }
  return result;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/generate-perangkat', async (req: Request, res: Response) => {
    const body = req.body as GenerateRequestBody;
    const selected = Array.isArray(body?.task?.selectedComponents)
      ? body.task.selectedComponents.filter((c): c is DocComponentId => VALID_IDS.includes(c))
      : [];

    if (!selected.length) {
      res.status(400).json({ error: 'Pilih minimal satu komponen perangkat ajar yang ingin dibuat.' });
      return;
    }

    if (!body?.task?.topic?.trim() || !body?.task?.subject?.trim()) {
      res.status(400).json({ error: 'Mata pelajaran dan topik materi wajib diisi.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY belum terkonfigurasi di panel Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    try {
      // Group into focused batches so selecting all 9 items generates rich, un-truncated content
      const groups: { label: string; ids: DocComponentId[] }[] = [
        {
          label: 'Menyusun Perencanaan (CP, TP, ATP, Prota, Promes)...',
          ids: selected.filter((id) => ['cp', 'tp', 'atp', 'prota', 'promes'].includes(id)),
        },
        {
          label: 'Menyusun Modul Ajar & Bahan Ajar Lengkap...',
          ids: selected.filter((id) => ['modul_ajar', 'bahan_ajar'].includes(id)),
        },
        {
          label: 'Menyusun LKPD, Kisi-Kisi & Asesmen...',
          ids: selected.filter((id) => ['lkpd', 'asesmen'].includes(id)),
        },
      ].filter((g) => g.ids.length > 0);

      for (const group of groups) {
        sendSse(res, {
          type: 'progress',
          label: group.label,
          components: group.ids,
        });

        const sections = await generateBatch(ai, body, group.ids);
        for (const id of group.ids) {
          if (sections[id]) {
            sendSse(res, {
              type: 'section',
              component: id,
              content: sections[id],
            });
          }
        }
      }

      sendSse(res, { type: 'done' });
      res.end();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.';
      sendSse(res, { type: 'error', error: msg });
      res.end();
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
