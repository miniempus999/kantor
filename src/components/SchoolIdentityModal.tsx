import React from 'react';
import { Upload, X } from 'lucide-react';
import { LogoPresetId, SchoolIdentity } from '../types/school';
import { KopHeader } from './KopHeader';

interface SchoolIdentityModalProps {
  open: boolean;
  school: SchoolIdentity;
  onChange: (next: SchoolIdentity) => void;
  onClose: () => void;
}

export function SchoolIdentityModal({
  open,
  school,
  onChange,
  onClose,
}: SchoolIdentityModalProps) {
  if (!open) return null;

  const update = (patch: Partial<SchoolIdentity>) => {
    onChange({ ...school, ...patch });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400_000) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update({ logoPreset: 'custom', customLogoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e2230]/55 p-4 no-print">
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[#cfc8b8] bg-[#fffcf5] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#e5dfd2] bg-[#f7f3eb] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1e2230]">
              Kop Surat & Identitas Sekolah
            </h2>
            <p className="text-xs text-[#5c554b]">
              Data di sini otomatis tersinkron ke seluruh Modul Ajar, LKPD, Prota, Promes, dan file ekspor Word/PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f2433] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2c3346]"
          >
            Simpan & Tutup
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Two-column Editor + Live Kop Preview */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Form Left */}
          <div className="space-y-4 border-b border-[#e5dfd2] p-6 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Kop Baris 1 (Pemda / Yayasan)
                </label>
                <input
                  type="text"
                  value={school.kopBaris1}
                  onChange={(e) => update({ kopBaris1: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Kop Baris 2 (Dinas / Kementerian)
                </label>
                <input
                  type="text"
                  value={school.kopBaris2}
                  onChange={(e) => update({ kopBaris2: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Nama Satuan Pendidikan / Sekolah
                </label>
                <input
                  type="text"
                  value={school.namaSekolah}
                  onChange={(e) => update({ namaSekolah: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  NPSN
                </label>
                <input
                  type="text"
                  value={school.npsn}
                  onChange={(e) => update({ npsn: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Kota / Kabupaten Tanda Tangan
                </label>
                <input
                  type="text"
                  value={school.kota}
                  onChange={(e) => update({ kota: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Alamat Lengkap Sekolah
                </label>
                <input
                  type="text"
                  value={school.alamat}
                  onChange={(e) => update({ alamat: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Telepon / Email / Website
                </label>
                <input
                  type="text"
                  value={school.kontak}
                  onChange={(e) => update({ kontak: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Nama Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={school.kepalaSekolah}
                  onChange={(e) => update({ kepalaSekolah: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  NIP Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={school.nipKepalaSekolah}
                  onChange={(e) => update({ nipKepalaSekolah: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Tahun Ajaran
                </label>
                <input
                  type="text"
                  value={school.tahunAjaran}
                  onChange={(e) => update({ tahunAjaran: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2230] mb-1">
                  Tanggal Penetapan
                </label>
                <input
                  type="text"
                  value={school.tanggalPenetapan}
                  onChange={(e) => update({ tanggalPenetapan: e.target.value })}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Logo Sekolah */}
            <div className="pt-2 border-t border-[#e5dfd2]">
              <label className="block text-xs font-semibold text-[#1e2230] mb-2">
                Logo Kop Surat Sekolah
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['tutwuri', 'Emblem Pendidikan'],
                    ['buku', 'Logo Literasi'],
                    ['gedung', 'Logo Sekolah'],
                  ] as [LogoPresetId, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => update({ logoPreset: id })}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      school.logoPreset === id
                        ? 'border-[#385747] bg-[#e8f3ec] text-[#224733]'
                        : 'border-[#cfc8b8] bg-white text-[#5c554b]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cfc8b8] bg-white px-3 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f4efe4]">
                  <Upload className="h-3.5 w-3.5" />
                  Unggah Logo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Live Preview Right */}
          <div className="bg-[#f3efe6] p-6 lg:col-span-7">
            <p className="mb-3 text-xs font-semibold text-[#5c554b]">
              Pratinjau Langsung di Dokumen Modul Ajar
            </p>
            <div className="rounded-xl border border-[#d4cdc0] bg-white p-8 shadow-sm">
              <KopHeader
                school={school}
                meta={{
                  subject: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
                  phase: 'Fase B',
                  gradeLevel: 'Kelas 4 SD',
                  semester: school.semesterDefault,
                  topic: 'Contoh Sinkronisasi Otomatis',
                  alokasiWaktu: '4 JP (2 Pertemuan)',
                  modelPembelajaran: 'Problem Based Learning (PBL)',
                }}
              />
              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-dashed border-[#dfd8ca] pt-6 text-center text-xs text-[#1e2230]">
                <div>
                  <p>Mengetahui,</p>
                  <p>Kepala {school.namaSekolah}</p>
                  <div className="h-12" />
                  <p className="font-bold underline">{school.kepalaSekolah}</p>
                  <p className="font-mono text-[11px]">NIP. {school.nipKepalaSekolah}</p>
                </div>
                <div>
                  <p>
                    {school.kota}, {school.tanggalPenetapan}
                  </p>
                  <p>Guru Kelas / Mata Pelajaran</p>
                  <div className="h-12" />
                  <p className="font-bold underline">(Nama Guru Pengampu)</p>
                  <p className="font-mono text-[11px]">NIP. (Terisi Otomatis)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
