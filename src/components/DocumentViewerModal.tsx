import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  DOC_COMPONENTS,
  DocComponentId,
  SchoolIdentity,
  TeacherProfile,
  TeacherTask,
} from '../types/school';
import { KopHeader } from './KopHeader';
import { downloadAsWordDoc, markdownToHtml } from '../utils/markdownDoc';

interface DocumentViewerModalProps {
  open: boolean;
  task: TeacherTask | null;
  school: SchoolIdentity;
  teacher?: TeacherProfile;
  onClose: () => void;
  onApproveDone: (taskId: string) => void;
  onRegenerate: (taskId: string) => void;
}

export function DocumentViewerModal({
  open,
  task,
  school,
  teacher,
  onClose,
  onApproveDone,
  onRegenerate,
}: DocumentViewerModalProps) {
  const [activeTab, setActiveTab] = useState<'all' | DocComponentId>('all');

  const availableIds = useMemo(() => {
    if (!task) return [];
    return task.selectedComponents.filter((id) =>
      Boolean(task.generatedSections[id]),
    );
  }, [task]);

  if (!open || !task) return null;

  const visibleIds: DocComponentId[] =
    activeTab === 'all'
      ? availableIds
      : availableIds.includes(activeTab)
        ? [activeTab]
        : availableIds;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e2230]/60 p-2 sm:p-4">
      <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#cfc8b8] bg-[#f3efe6] shadow-2xl print-only-sheet">
        {/* Toolbar (hidden during A4 print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#dfd8ca] bg-[#fffcf5] px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#1e2230] truncate">
              {task.title}
            </h2>
            <p className="text-xs text-[#5c554b]">
              {teacher?.name || 'Guru'} · {task.phase} · {task.gradeLevel} ·{' '}
              {availableIds.length} komponen siap cetak
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {task.status === 'review' && (
              <button
                type="button"
                onClick={() => onApproveDone(task.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#385747] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2c4438]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Setujui & Selesai
              </button>
            )}
            <button
              type="button"
              onClick={() => onRegenerate(task.id)}
              disabled={task.status === 'active'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-xs font-semibold text-[#1e2230] hover:bg-[#f7f3eb] disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Buat Ulang
            </button>
            <button
              type="button"
              onClick={() =>
                downloadAsWordDoc(
                  task,
                  school,
                  teacher,
                  activeTab === 'all' ? undefined : [activeTab],
                )
              }
              disabled={availableIds.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-xs font-semibold text-[#1e2230] hover:bg-[#f7f3eb] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Word (.doc)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={availableIds.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f2433] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2c3346] disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dokumen"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f7f3eb]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Component filter tabs */}
        <div className="no-print flex items-center gap-1.5 overflow-x-auto border-b border-[#dfd8ca] bg-[#f7f3eb] px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              activeTab === 'all'
                ? 'bg-[#1f2433] text-white'
                : 'bg-white text-[#5c554b] border border-[#dfd8ca] hover:text-[#1e2230]'
            }`}
          >
            Semua Gabungan ({availableIds.length})
          </button>
          {task.selectedComponents.map((id) => {
            const meta = DOC_COMPONENTS.find((c) => c.id === id);
            const hasContent = Boolean(task.generatedSections[id]);
            return (
              <button
                key={id}
                type="button"
                disabled={!hasContent}
                onClick={() => setActiveTab(id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  activeTab === id
                    ? 'bg-[#e8634a] text-white'
                    : hasContent
                      ? 'bg-white text-[#1e2230] border border-[#dfd8ca] hover:bg-[#f4efe4]'
                      : 'bg-[#eee9df] text-[#9c9488] border border-transparent cursor-not-allowed'
                }`}
              >
                {meta?.shortLabel || id}
              </button>
            );
          })}
        </div>

        {/* Scrollable A4 Document Sheet */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 print-only-sheet">
          <article className="mx-auto max-w-[210mm] rounded-xl border border-[#d4cdc0] bg-white p-6 sm:p-10 shadow-sm print-only-sheet">
            <KopHeader
              school={school}
              teacher={teacher}
              meta={{
                subject: task.subject,
                phase: task.phase,
                gradeLevel: task.gradeLevel,
                semester: task.semester,
                topic: task.topic,
                alokasiWaktu: task.alokasiWaktu,
                modelPembelajaran: task.modelPembelajaran,
              }}
            />

            {task.status === 'active' && (
              <div className="mb-6 rounded-lg border border-[#e8634a]/40 bg-[#fdeee9] px-4 py-3 text-xs font-semibold text-[#9a3724]">
                {task.activeStepLabel || 'Guru sedang menyusun dokumen di meja kerja...'}
              </div>
            )}

            {task.status === 'error' && (
              <div className="mb-6 rounded-lg border border-[#d97706] bg-[#fff5df] px-4 py-3 text-xs font-medium text-[#7a4d0e]">
                Terjadi kendala saat menyusun perangkat ajar: {task.errorMessage}
              </div>
            )}

            {visibleIds.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#5c554b]">
                <FileText className="mx-auto mb-2 h-8 w-8 text-[#9c9488]" />
                Dokumen belum dibuat atau masih dalam proses penyusunan.
              </div>
            ) : (
              <div className="space-y-8">
                {visibleIds.map((id) => {
                  const meta = DOC_COMPONENTS.find((c) => c.id === id);
                  const md = task.generatedSections[id] || '';
                  return (
                    <section key={id} className="border-t border-[#e5dfd2] pt-5 first:border-t-0 first:pt-0">
                      <div className="mb-3 rounded-lg bg-[#f7f3eb] px-3.5 py-2 border border-[#e5dfd2]">
                        <h2 className="font-display text-base font-bold text-[#1e2230]">
                          {meta?.label || id.toUpperCase()}
                        </h2>
                      </div>
                      <div
                        className="doc-prose"
                        dangerouslySetInnerHTML={{ __html: markdownToHtml(md) }}
                      />
                    </section>
                  );
                })}
              </div>
            )}

            {/* Official Signature Block synced with SchoolIdentity */}
            {visibleIds.length > 0 && (
              <div className="mt-10 grid grid-cols-2 gap-8 border-t border-[#d4cdc0] pt-8 text-center text-[12.5px] text-[#1e2230] break-inside-avoid">
                <div>
                  <p>Mengetahui,</p>
                  <p>Kepala {school.namaSekolah}</p>
                  <div className="h-16" />
                  <p className="font-bold underline">{school.kepalaSekolah}</p>
                  <p className="font-mono text-[11px]">NIP. {school.nipKepalaSekolah}</p>
                </div>
                <div>
                  <p>
                    {school.kota}, {school.tanggalPenetapan}
                  </p>
                  <p>{teacher?.role || 'Guru Mata Pelajaran'}</p>
                  <div className="h-16" />
                  <p className="font-bold underline">{teacher?.name || '-'}</p>
                  <p className="font-mono text-[11px]">
                    NIP. {teacher?.nip || '-'}
                  </p>
                </div>
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
