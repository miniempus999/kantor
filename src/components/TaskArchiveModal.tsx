import {
  CheckCircle2,
  Eye,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import {
  DOC_COMPONENTS,
  TaskStatus,
  TeacherProfile,
  TeacherTask,
} from '../types/school';

interface TaskArchiveModalProps {
  open: boolean;
  tasks: TeacherTask[];
  teachers: TeacherProfile[];
  onClose: () => void;
  onCreateNew: () => void;
  onStartTask: (taskId: string) => void;
  onViewDocument: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

const STATUS_LABELS: Record<TaskStatus, { label: string; style: string }> = {
  queued: { label: 'Antrean', style: 'text-[#5c554b]' },
  active: { label: 'Sedang Menyusun', style: 'text-[#c24129] font-bold' },
  review: { label: 'Siap Direview', style: 'text-[#2c5e42] font-bold' },
  done: { label: 'Selesai', style: 'text-[#2f4a6b] font-semibold' },
  error: { label: 'Perlu Ulangi', style: 'text-[#9a5b13] font-semibold' },
};

export function TaskArchiveModal({
  open,
  tasks,
  teachers,
  onClose,
  onCreateNew,
  onStartTask,
  onViewDocument,
  onDeleteTask,
}: TaskArchiveModalProps) {
  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  if (!open) return null;

  const filtered = tasks.filter((t) => {
    if (teacherFilter !== 'all' && t.teacherId !== teacherFilter) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e2230]/55 p-4 no-print">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#cfc8b8] bg-[#fffcf5] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#e5dfd2] bg-[#f7f3eb] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1e2230]">
              Daftar Tugas Guru & Arsip Perangkat Ajar
            </h2>
            <p className="text-xs text-[#5c554b]">
              Kelola penugasan masing-masing guru dan buka dokumen CP, TP, ATP, Prota, Promes, Modul Ajar, LKPD, serta Asesmen.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateNew();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8634a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#d25139] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Tugas Baru
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup arsip"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f4efe4]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 border-b border-[#e5dfd2] bg-white px-6 py-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#5c554b]">Guru:</label>
            <select
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              className="rounded-lg border border-[#cfc8b8] bg-white px-3 py-1.5 text-xs font-medium text-[#1e2230]"
            >
              <option value="all">Semua Guru ({teachers.length})</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#5c554b]">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#cfc8b8] bg-white px-3 py-1.5 text-xs font-medium text-[#1e2230]"
            >
              <option value="all">Semua Status</option>
              <option value="queued">Antrean</option>
              <option value="active">Sedang Menyusun</option>
              <option value="review">Siap Direview</option>
              <option value="done">Selesai</option>
            </select>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#cfc8b8] bg-white p-10 text-center">
              <p className="font-display text-base font-bold text-[#1e2230]">
                Belum ada tugas sesuai filter
              </p>
              <p className="mt-1 text-xs text-[#5c554b]">
                Buat penugasan perangkat ajar untuk salah satu guru agar langsung dikerjakan di ruang kerjanya.
              </p>
            </div>
          ) : (
            filtered.map((task) => {
              const teacher = teachers.find((g) => g.id === task.teacherId);
              const statusMeta = STATUS_LABELS[task.status];
              const readyCount = task.selectedComponents.filter((id) =>
                Boolean(task.generatedSections[id]),
              ).length;
              const selectedLabels = task.selectedComponents
                .map((id) => DOC_COMPONENTS.find((c) => c.id === id)?.shortLabel || id)
                .join(' · ');

              return (
                <div
                  key={task.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#dfd8ca] bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={statusMeta.style}>{statusMeta.label}</span>
                      <span className="text-[#9c9488]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-semibold text-[#1e2230]">
                        {teacher?.name || 'Guru'}
                      </span>
                      <span className="text-[#9c9488]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#5c554b]">
                        {task.phase} / {task.gradeLevel}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#1e2230]">
                      {task.title}
                    </h3>
                    <p className="text-xs text-[#5c554b]">
                      Komponen ({readyCount}/{task.selectedComponents.length} siap):{' '}
                      <span className="font-medium text-[#1e2230]">
                        {selectedLabels}
                      </span>
                    </p>
                    {task.status === 'active' && task.activeStepLabel && (
                      <p className="text-xs font-medium text-[#e8634a]">
                        {task.activeStepLabel}
                      </p>
                    )}
                    {task.status === 'error' && task.errorMessage && (
                      <p className="text-xs text-[#9a5b13]">{task.errorMessage}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {(task.status === 'queued' || task.status === 'error') && (
                      <button
                        type="button"
                        onClick={() => {
                          onStartTask(task.id);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8634a] px-3 py-2 text-xs font-semibold text-white hover:bg-[#d25139]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Kerjakan Sekarang
                      </button>
                    )}
                    {readyCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onViewDocument(task.id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f2433] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2c3346]"
                      >
                        {task.status === 'done' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        Buka Dokumen
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Hapus ${task.title}`}
                      className="rounded-lg border border-[#dfd8ca] p-2 text-[#8b3a2b] hover:bg-[#fdeee9]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
