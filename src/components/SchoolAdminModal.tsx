import React, { useEffect, useState } from 'react';
import { Building2, Clock, Image as ImageIcon, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import {
  CampusItem,
  SchoolInstance,
  SchoolJenjang,
  TeacherProfile,
} from '../types/school';
import { hashPassword } from '../utils/auth';

interface SchoolAdminModalProps {
  open: boolean;
  schools: SchoolInstance[];
  activeSchoolId: string;
  campusItems: CampusItem[];
  teachers: TeacherProfile[];
  onClose: () => void;
  onSelectSchool: (schoolId: string) => void;
  onAddSchool: (school: SchoolInstance) => void;
  onUpdateSchool: (schoolId: string, patch: Partial<SchoolInstance>) => void;
  onUpdateTeachers: (next: TeacherProfile[]) => void;
}

export function SchoolAdminModal({
  open,
  schools,
  activeSchoolId,
  campusItems,
  teachers,
  onClose,
  onSelectSchool,
  onAddSchool,
  onUpdateSchool,
  onUpdateTeachers,
}: SchoolAdminModalProps) {
  const activeSchool =
    schools.find((s) => s.id === activeSchoolId) || schools[0];

  // New school form state
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newNpsn, setNewNpsn] = useState('');
  const [newJenjang, setNewJenjang] = useState<SchoolJenjang>('SD');
  const [schoolError, setSchoolError] = useState('');

  // Edit active/selected school form state
  const [editingSchoolId, setEditingSchoolId] = useState<string>(activeSchool?.id || '');
  const [editSchoolName, setEditSchoolName] = useState(activeSchool?.namaSekolah || '');
  const [editSchoolNpsn, setEditSchoolNpsn] = useState(activeSchool?.npsn || '');
  const [editSchoolJenjang, setEditSchoolJenjang] = useState<SchoolJenjang>(activeSchool?.jenjang || 'SD');
  const [editSchoolError, setEditSchoolError] = useState('');
  const [editSchoolNotice, setEditSchoolNotice] = useState('');

  // Teacher account form state (create or edit)
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [tugas, setTugas] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [hijab, setHijab] = useState(false);
  const [hasGlasses, setHasGlasses] = useState(true);
  const [accountRole, setAccountRole] = useState<'guru' | 'kepsek' | 'admin'>('guru');
  const [buildingId, setBuildingId] = useState('b-ruang-guru');
  const [userError, setUserError] = useState('');
  const [userNotice, setUserNotice] = useState('');

  // School operations settings
  const [workStart, setWorkStart] = useState(activeSchool?.workStart || '06:30');
  const [workEnd, setWorkEnd] = useState(activeSchool?.workEnd || '16:00');
  const [studentCount, setStudentCount] = useState<number>(activeSchool?.studentCount ?? 24);
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    if (!activeSchool) return;
    setWorkStart(activeSchool.workStart);
    setWorkEnd(activeSchool.workEnd);
    setStudentCount(activeSchool.studentCount);
    setEditingSchoolId(activeSchool.id);
    setEditSchoolName(activeSchool.namaSekolah);
    setEditSchoolNpsn(activeSchool.npsn);
    setEditSchoolJenjang(activeSchool.jenjang);
    setEditSchoolError('');
  }, [activeSchool]);

  if (!open || !activeSchool) return null;

  const teacherBuildings = campusItems.filter((c) =>
    ['ruang_guru', 'ruang_kepsek', 'kelas', 'perpustakaan', 'uks', 'aula'].includes(c.kind),
  );

  const schoolTeachers = teachers.filter(
    (t) => !t.schoolId || t.schoolId === activeSchool.id,
  );

  const resetUserForm = () => {
    setEditingTeacherId(null);
    setFullName('');
    setUsername('');
    setPassword('');
    setTugas('');
    setGender('male');
    setHijab(false);
    setHasGlasses(true);
    setAccountRole('guru');
    setBuildingId(teacherBuildings[0]?.id || 'b-ruang-guru');
    setUserError('');
  };

  const handleAddSchoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSchoolName.trim();
    const cleanNpsn = newNpsn.replace(/\D/g, '').slice(0, 8);
    if (!trimmed) {
      setSchoolError('Nama sekolah wajib diisi.');
      return;
    }
    if (cleanNpsn.length !== 8) {
      setSchoolError('NPSN harus terdiri dari 8 digit angka.');
      return;
    }
    setSchoolError('');
    const created: SchoolInstance = {
      id: `school-${Date.now()}`,
      namaSekolah: trimmed,
      npsn: cleanNpsn,
      jenjang: newJenjang,
      workStart: '06:30',
      workEnd: '16:00',
      studentCount: 24,
      uniformTeacher: 'auto',
      uniformPjok: 'pjok',
    };
    onAddSchool(created);
    setNewSchoolName('');
    setNewNpsn('');
  };

  const handleEditSchoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = editingSchoolId || activeSchool.id;
    const trimmed = editSchoolName.trim();
    const cleanNpsn = editSchoolNpsn.replace(/\D/g, '').slice(0, 8);
    if (!trimmed) {
      setEditSchoolError('Nama instansi / sekolah wajib diisi.');
      return;
    }
    if (cleanNpsn.length !== 8) {
      setEditSchoolError('NPSN harus terdiri dari 8 digit angka.');
      return;
    }
    setEditSchoolError('');
    onUpdateSchool(targetId, {
      namaSekolah: trimmed,
      npsn: cleanNpsn,
      jenjang: editSchoolJenjang,
    });
    setEditSchoolNotice('Nama instansi diperbarui dan otomatis tampil di gerbang & papan nama sekolah.');
    window.setTimeout(() => setEditSchoolNotice(''), 2800);
  };

  const startEditTeacher = (t: TeacherProfile) => {
    setEditingTeacherId(t.id);
    setFullName(t.name);
    setUsername(t.username || '');
    setPassword('');
    setTugas(t.role);
    setGender(t.gender);
    setHijab(t.hijab);
    setHasGlasses(t.hasGlasses ?? true);
    setAccountRole(
      t.accountRole || (/kepala\s*sekolah/i.test(t.role) ? 'kepsek' : 'guru'),
    );
    setBuildingId(t.buildingId);
    setUserError('');
    setUserNotice('');
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError('');
    setUserNotice('');

    const cleanName = fullName.trim();
    const cleanUser = username.trim().toLowerCase().replace(/\s+/g, '');
    const cleanTugas = tugas.trim() || (accountRole === 'kepsek' ? 'Kepala Sekolah' : 'Guru Kelas');

    if (!cleanName) {
      setUserError('Nama lengkap wajib diisi.');
      return;
    }
    if (!cleanUser || cleanUser.length < 3) {
      setUserError('Username minimal 3 karakter.');
      return;
    }

    const duplicate = teachers.find(
      (t) =>
        t.id !== editingTeacherId &&
        (t.username || '').toLowerCase() === cleanUser,
    );
    if (duplicate) {
      setUserError('Username sudah dipakai akun lain.');
      return;
    }

    if (!editingTeacherId && password.length < 8) {
      setUserError('Password akun baru minimal 8 karakter.');
      return;
    }
    if (editingTeacherId && password.length > 0 && password.length < 8) {
      setUserError('Jika diubah, password baru minimal 8 karakter.');
      return;
    }

    const nextHash = password.length >= 8 ? await hashPassword(password) : undefined;
    const isPjok = /pjok|olahraga/i.test(cleanTugas);
    const derivedUniform: TeacherProfile['uniformStyle'] =
      accountRole === 'kepsek'
        ? 'kepsek'
        : isPjok
          ? 'pjok'
          : gender === 'female'
            ? hijab
              ? 'pgri'
              : 'korpri'
            : 'khaki';

    const words = cleanName
      .replace(/,.*$/, '')
      .split(/\s+/)
      .filter((w) => w.length > 0 && !/^(Bu|Pak|Ustadzah|Ustadz|Drs\.|H\.)$/i.test(w));
    const initials =
      words
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'GR';

    if (editingTeacherId) {
      onUpdateTeachers(
        teachers.map((t) => {
          if (t.id !== editingTeacherId) return t;
          return {
            ...t,
            name: cleanName,
            initials,
            username: cleanUser,
            passwordHash: nextHash ?? t.passwordHash,
            role: cleanTugas,
            gender,
            hijab: gender === 'female' ? hijab : false,
            hasGlasses,
            accountRole,
            buildingId,
            uniformStyle: derivedUniform,
          };
        }),
      );
      setUserNotice(`Akun "${cleanName}" diperbarui.`);
      resetUserForm();
    } else {
      const sameRoomCount = teachers.filter((t) => t.buildingId === buildingId).length;
      const offsetX = ((sameRoomCount % 3) - 1) * 1.5;
      const offsetZ = sameRoomCount % 2 === 0 ? -0.7 : 1.0;

      const created: TeacherProfile = {
        id: `guru-${Date.now()}`,
        name: cleanName,
        initials,
        nip: '',
        gender,
        hijab: gender === 'female' ? hijab : false,
        role: cleanTugas,
        subject: isPjok ? 'Pendidikan Jasmani, Olahraga & Kesehatan' : 'Pembelajaran Terpadu',
        phase: 'Fase B',
        gradeLevel: 'Kelas 4 SD',
        buildingId,
        deskX: offsetX,
        deskZ: offsetZ,
        deskFacing: offsetZ < 0 ? 1 : -1,
        outfitColor:
          derivedUniform === 'korpri'
            ? '#254c8a'
            : derivedUniform === 'pgri'
              ? '#f2efe8'
              : derivedUniform === 'pjok'
                ? '#1d385c'
                : '#b5986d',
        hairColor: '#362419',
        uniformStyle: derivedUniform,
        hasGlasses,
        schoolId: activeSchool.id,
        username: cleanUser,
        passwordHash: nextHash,
        accountRole,
      };
      onUpdateTeachers([...teachers, created]);
      setUserNotice(`Akun guru "${cleanName}" berhasil ditambahkan.`);
      resetUserForm();
    }
  };

  const handleLogoFile = (
    side: 'dinas' | 'sekolah',
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 650_000) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (side === 'dinas') {
          onUpdateSchool(activeSchool.id, { logoDinasUrl: reader.result });
        } else {
          onUpdateSchool(activeSchool.id, { logoSekolahUrl: reader.result });
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = () => {
    const clampedStudents = Math.max(0, Math.min(60, Math.round(Number(studentCount) || 0)));
    setStudentCount(clampedStudents);
    onUpdateSchool(activeSchool.id, {
      workStart,
      workEnd,
      studentCount: clampedStudents,
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e2230]/55 p-4 no-print">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#cfc8b8] bg-[#fffcf5] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#e5dfd2] bg-[#f7f3eb] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1e2230]">
              Kelola instansi dan guru
            </h2>
            <p className="text-xs text-[#5c554b]">
              Atur profil sekolah, buat & edit akun guru oleh Admin Sekolah, logo gerbang, jam kerja, serta jumlah siswa 3D.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kelola instansi"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#2c4f8a] text-white hover:bg-[#213e6e]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Section 1: INSTANSI */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1e2230]">
              <Building2 className="h-3.5 w-3.5 text-[#385747]" />
              Instansi
            </h3>

            <div className="space-y-2">
              {schools.map((sch) => {
                const countAdmin = teachers.filter(
                  (t) => (!t.schoolId || t.schoolId === sch.id) && t.accountRole === 'admin',
                ).length;
                const countGuru = teachers.filter(
                  (t) => !t.schoolId || t.schoolId === sch.id,
                ).length;
                const isActive = sch.id === activeSchool.id;
                return (
                  <div
                    key={sch.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors ${
                      isActive
                        ? 'border-[#2563eb] bg-[#f5f9ff]'
                        : 'border-[#dfd8ca] bg-white hover:bg-[#f7f3eb]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSchool(sch.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-sm font-bold text-[#1e2230] truncate">{sch.namaSekolah}</p>
                      <p className="mt-0.5 text-xs text-[#5c554b]">
                        {sch.jenjang} · NPSN {sch.npsn} · admin {countAdmin}/1 · guru {countGuru}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSchool(sch.id);
                        setEditingSchoolId(sch.id);
                        setEditSchoolName(sch.namaSekolah);
                        setEditSchoolNpsn(sch.npsn);
                        setEditSchoolJenjang(sch.jenjang);
                        setEditSchoolError('');
                        setEditSchoolNotice('');
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1e2230] hover:bg-[#f3efe6]"
                    >
                      <Pencil className="h-3 w-3" />
                      Ubah Nama
                    </button>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleEditSchoolSubmit}
              className="rounded-xl border border-[#dfd8ca] bg-[#f9f7f2] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#1e2230]">
                  Edit Nama Instansi Terpilih
                </p>
                <span className="text-[11px] text-[#5c554b]">
                  Tampil di Gerbang & Papan Sekolah 3D
                </span>
              </div>
              <input
                type="text"
                value={editSchoolName}
                onChange={(e) => setEditSchoolName(e.target.value)}
                placeholder="Nama sekolah / instansi"
                className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm font-semibold text-[#1e2230]"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={editSchoolNpsn}
                  onChange={(e) => setEditSchoolNpsn(e.target.value.replace(/\D/g, ''))}
                  placeholder="NPSN (8 digit)"
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm font-mono text-[#1e2230]"
                />
                <select
                  value={editSchoolJenjang}
                  onChange={(e) => setEditSchoolJenjang(e.target.value as SchoolJenjang)}
                  className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm text-[#1e2230]"
                >
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                  <option value="SMK">SMK</option>
                </select>
              </div>
              {editSchoolError && (
                <p className="text-xs font-medium text-[#b91c1c]">{editSchoolError}</p>
              )}
              {editSchoolNotice && (
                <p className="text-xs font-medium text-[#224733]">{editSchoolNotice}</p>
              )}
              <button
                type="submit"
                className="w-full rounded-lg bg-[#385747] px-4 py-2 text-xs font-bold text-white hover:bg-[#2c4438] transition-colors"
              >
                Simpan Nama Instansi
              </button>
            </form>

            <form onSubmit={handleAddSchoolSubmit} className="space-y-2.5 pt-1">
              <p className="text-xs font-bold text-[#5c554b]">Tambah Instansi Baru</p>
              <input
                type="text"
                value={newSchoolName}
                onChange={(e) => setNewSchoolName(e.target.value)}
                placeholder="Nama sekolah"
                className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm text-[#1e2230]"
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={newNpsn}
                onChange={(e) => setNewNpsn(e.target.value.replace(/\D/g, ''))}
                placeholder="NPSN (8 digit)"
                className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm font-mono text-[#1e2230]"
              />
              <select
                value={newJenjang}
                onChange={(e) => setNewJenjang(e.target.value as SchoolJenjang)}
                className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm text-[#1e2230]"
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="SMK">SMK</option>
              </select>
              {schoolError && (
                <p className="text-xs font-medium text-[#b91c1c]">{schoolError}</p>
              )}
              <button
                type="submit"
                className="w-full rounded-lg bg-[#f3c42f] px-4 py-2.5 text-sm font-bold text-[#1e2230] hover:bg-[#e5b620] transition-colors"
              >
                Tambah instansi
              </button>
            </form>
          </section>

          <hr className="border-[#e5dfd2]" />

          {/* Section 2: PENGGUNA (Akun Guru oleh Admin Sekolah) */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1e2230]">
              <Users className="h-3.5 w-3.5 text-[#385747]" />
              Pengguna & Akun Guru ({schoolTeachers.length})
            </h3>

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {schoolTeachers.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#dfd8ca] bg-[#f9f7f2] px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1e2230]">
                      {t.name}
                    </p>
                    <p className="truncate text-xs text-[#5c554b]">
                      {t.username || t.initials.toLowerCase()} ·{' '}
                      {t.accountRole === 'admin'
                        ? 'admin sekolah'
                        : t.accountRole === 'kepsek'
                          ? 'kepala sekolah'
                          : 'guru'}{' '}
                      · {t.gender === 'female' ? 'perempuan' : 'laki-laki'} · {t.role}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditTeacher(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1 text-xs font-semibold text-[#1e2230] hover:bg-[#f3efe6]"
                    >
                      <Pencil className="h-3 w-3" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (teachers.length <= 1) return;
                        onUpdateTeachers(teachers.filter((g) => g.id !== t.id));
                        if (editingTeacherId === t.id) resetUserForm();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#ebd0ca] bg-white px-2.5 py-1 text-xs font-semibold text-[#b91c1c] hover:bg-[#fdeee9]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleTeacherSubmit} className="space-y-2.5 pt-1">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama lengkap (beserta gelar)"
                className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm text-[#1e2230]"
              />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm font-mono text-[#1e2230]"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  editingTeacherId
                    ? 'Password baru (kosongkan jika tetap)'
                    : 'Password (min. 8 karakter)'
                }
                className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm text-[#1e2230]"
              />
              <input
                type="text"
                value={tugas}
                onChange={(e) => setTugas(e.target.value)}
                placeholder="Tugas (mis. Wali kelas 3, PJOK, Operator)"
                className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3.5 py-2 text-sm text-[#1e2230]"
              />

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                  className="rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm text-[#1e2230]"
                >
                  <option value="male">Laki-laki</option>
                  <option value="female">Perempuan</option>
                </select>
                <select
                  value={accountRole}
                  onChange={(e) =>
                    setAccountRole(e.target.value as 'guru' | 'kepsek' | 'admin')
                  }
                  className="rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm text-[#1e2230]"
                >
                  <option value="guru">Guru</option>
                  <option value="kepsek">Kepala Sekolah</option>
                  <option value="admin">Admin Sekolah</option>
                </select>
                <select
                  value={buildingId}
                  onChange={(e) => setBuildingId(e.target.value)}
                  className="rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm text-[#1e2230]"
                >
                  {teacherBuildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-0.5 text-xs text-[#1e2230]">
                {gender === 'female' && (
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hijab}
                      onChange={(e) => setHijab(e.target.checked)}
                      className="h-4 w-4 accent-[#385747]"
                    />
                    Berhijab (tampilan LEGO)
                  </label>
                )}
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasGlasses}
                    onChange={(e) => setHasGlasses(e.target.checked)}
                    className="h-4 w-4 accent-[#385747]"
                  />
                  Berkacamata
                </label>
              </div>

              {userError && (
                <p className="text-xs font-medium text-[#b91c1c]">{userError}</p>
              )}
              {userNotice && (
                <p className="text-xs font-medium text-[#224733]">{userNotice}</p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#f3c42f] px-4 py-2.5 text-sm font-bold text-[#1e2230] hover:bg-[#e5b620] transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {editingTeacherId ? 'Simpan perubahan akun' : 'Tambah guru'}
                </button>
                {editingTeacherId && (
                  <button
                    type="button"
                    onClick={resetUserForm}
                    className="rounded-lg border border-[#cfc8b8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1e2230] hover:bg-[#f3efe6]"
                  >
                    Batal ubah
                  </button>
                )}
              </div>
            </form>
          </section>

          <hr className="border-[#e5dfd2]" />

          {/* Section 3: LOGO GERBANG DAN PAPAN NAMA */}
          <section className="space-y-3">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1e2230]">
                <ImageIcon className="h-3.5 w-3.5 text-[#385747]" />
                Logo Gerbang dan Papan Nama
              </h3>
              <p className="mt-0.5 text-xs text-[#5c554b]">
                Logo dinas tampil di kiri, logo instansi di kanan papan hijau gerbang dan papan nama sekolah 3D. Format PNG, JPG, atau WebP.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#d4a23c] bg-white">
                  {activeSchool.logoDinasUrl ? (
                    <img
                      src={activeSchool.logoDinasUrl}
                      alt="Logo dinas"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-[11px] font-bold text-[#5c554b]">DINAS</span>
                  )}
                </div>
                <p className="text-xs font-bold text-[#1e2230]">Logo dinas (kiri)</p>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleLogoFile('dinas', e)}
                  className="block w-full text-xs text-[#5c554b] file:mr-2 file:rounded-md file:border file:border-[#cfc8b8] file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#1e2230]"
                />
                {activeSchool.logoDinasUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateSchool(activeSchool.id, { logoDinasUrl: undefined })}
                    className="rounded-lg border border-[#cfc8b8] bg-white px-3 py-1 text-xs font-semibold text-[#1e2230] hover:bg-[#f3efe6]"
                  >
                    Hapus
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#d4a23c] bg-white">
                  {activeSchool.logoSekolahUrl ? (
                    <img
                      src={activeSchool.logoSekolahUrl}
                      alt="Logo instansi"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-[11px] font-bold text-[#5c554b]">SEKOLAH</span>
                  )}
                </div>
                <p className="text-xs font-bold text-[#1e2230]">Logo instansi (kanan)</p>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleLogoFile('sekolah', e)}
                  className="block w-full text-xs text-[#5c554b] file:mr-2 file:rounded-md file:border file:border-[#cfc8b8] file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#1e2230]"
                />
                {activeSchool.logoSekolahUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateSchool(activeSchool.id, { logoSekolahUrl: undefined })}
                    className="rounded-lg border border-[#cfc8b8] bg-white px-3 py-1 text-xs font-semibold text-[#1e2230] hover:bg-[#f3efe6]"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>
          </section>

          <hr className="border-[#e5dfd2]" />

          {/* Section 4: JAM KERJA DAN SISWA */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1e2230]">
              <Clock className="h-3.5 w-3.5 text-[#385747]" />
              Jam Kerja dan Siswa
            </h3>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1e2230]">
                Mulai
                <input
                  type="time"
                  value={workStart}
                  onChange={(e) => setWorkStart(e.target.value)}
                  className="rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-mono"
                />
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1e2230]">
                Selesai
                <input
                  type="time"
                  value={workEnd}
                  onChange={(e) => setWorkEnd(e.target.value)}
                  className="rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-mono"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1e2230]">
                Jumlah siswa yang tampil (0–60)
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={studentCount}
                  onChange={(e) => setStudentCount(Number(e.target.value))}
                  className="w-20 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-mono"
                />
              </label>
              {settingsSaved && (
                <span className="text-xs font-semibold text-[#224733]">
                  Pengaturan disimpan.
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveSettings}
              className="w-full rounded-lg bg-[#f3c42f] px-4 py-2.5 text-sm font-bold text-[#1e2230] hover:bg-[#e5b620] transition-colors"
            >
              Simpan pengaturan
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
