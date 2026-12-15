import React, { useState } from 'react';
import { LogIn, ShieldCheck, UserCheck, X } from 'lucide-react';
import { TeacherProfile } from '../types/school';
import { hashPassword } from '../utils/auth';

export interface ActiveSession {
  mode: 'admin' | 'teacher';
  teacherId?: string;
  displayName: string;
  roleLabel: string;
}

interface AccountLoginModalProps {
  open: boolean;
  session: ActiveSession;
  teachers: TeacherProfile[];
  onSwitchSession: (next: ActiveSession) => void;
  onClose: () => void;
}

export function AccountLoginModal({
  open,
  session,
  teachers,
  onSwitchSession,
  onClose,
}: AccountLoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser) {
      setError('Masukkan username akun.');
      return;
    }

    if (cleanUser === 'admin') {
      onSwitchSession({
        mode: 'admin',
        displayName: 'Admin Sekolah',
        roleLabel: 'Superadmin Sekolah',
      });
      setUsername('');
      setPassword('');
      onClose();
      return;
    }

    const found = teachers.find(
      (t) => (t.username || '').toLowerCase() === cleanUser,
    );
    if (!found) {
      setError('Username tidak ditemukan. Pastikan sudah dibuat oleh Admin Sekolah.');
      return;
    }

    if (found.passwordHash) {
      if (password.length < 8) {
        setError('Masukkan password akun (minimal 8 karakter).');
        return;
      }
      const hashed = await hashPassword(password);
      if (hashed !== found.passwordHash) {
        setError('Password tidak sesuai.');
        return;
      }
    }

    onSwitchSession({
      mode: found.accountRole === 'admin' ? 'admin' : 'teacher',
      teacherId: found.id,
      displayName: found.name,
      roleLabel: found.role,
    });
    setUsername('');
    setPassword('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e2230]/55 p-4 no-print">
      <div className="w-full max-w-md rounded-xl border border-[#cfc8b8] bg-[#fffcf5] p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1e2230]">
              Akun Sekolah & Masuk Guru
            </h2>
            <p className="text-xs text-[#5c554b]">
              Aktif sekarang: <span className="font-semibold text-[#1e2230]">{session.displayName}</span> · {session.roleLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog akun"
            className="rounded-lg p-1 text-[#5c554b] hover:bg-[#f3efe6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#1e2230] mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: sari.wali4 atau admin"
              className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1e2230] mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter (jika diatur Admin)"
              className="w-full rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-sm"
            />
          </div>
          {error && <p className="text-xs font-medium text-[#b91c1c]">{error}</p>}
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1f2433] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2c3346]"
          >
            <LogIn className="h-3.5 w-3.5" />
            Masuk dengan Akun
          </button>
        </form>

        <div className="border-t border-[#e5dfd2] pt-3 space-y-2">
          <p className="text-[11px] font-semibold text-[#5c554b]">
            Akses Cepat Pratinjau Sekolah
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                onSwitchSession({
                  mode: 'admin',
                  displayName: 'Admin Sekolah',
                  roleLabel: 'Superadmin Sekolah',
                });
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#385747] bg-[#e8f3ec] px-3 py-1.5 text-xs font-semibold text-[#224733]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Sekolah
            </button>
            {teachers.slice(0, 4).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onSwitchSession({
                    mode: t.accountRole === 'admin' ? 'admin' : 'teacher',
                    teacherId: t.id,
                    displayName: t.name,
                    roleLabel: t.role,
                  });
                  onClose();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6]"
              >
                <UserCheck className="h-3 w-3 text-[#5c554b]" />
                {t.username || t.initials}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
