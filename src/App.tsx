import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Building2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Moon,
  Move,
  Pause,
  Play,
  Plus,
  RotateCw,
  ShieldCheck,
  Shirt,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Trash2,
  Trees,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DEFAULT_CAMPUS_ITEMS,
  DEFAULT_SCHOOL_IDENTITY,
  DEFAULT_SCHOOL_INSTANCES,
  DEFAULT_TEACHERS,
  INITIAL_LOGS,
  INITIAL_TASKS,
} from './data/defaultSchool';
import {
  ActivityLogEntry,
  CameraMode,
  CampusCatalogEntry,
  CampusItem,
  DOC_COMPONENTS,
  DocComponentId,
  SchoolIdentity,
  SchoolInstance,
  TeacherProfile,
  TeacherTask,
  TimeOfDayMode,
} from './types/school';
import {
  SchoolOffice3D,
  SchoolOffice3DHandle,
  SimulationCommand,
} from './components/SchoolOffice3D';
import { SchoolIdentityModal } from './components/SchoolIdentityModal';
import { FloorPlanEditorModal } from './components/FloorPlanEditorModal';
import { CampusPaletteModal } from './components/CampusPaletteModal';
import { NewTaskPayload, TaskBuilderModal } from './components/TaskBuilderModal';
import { DocumentViewerModal } from './components/DocumentViewerModal';
import { TaskArchiveModal } from './components/TaskArchiveModal';
import { SchoolAdminModal } from './components/SchoolAdminModal';
import { UniformSettingsModal } from './components/UniformSettingsModal';
import { AccountLoginModal, ActiveSession } from './components/AccountLoginModal';
import { TeacherReviewModal } from './components/TeacherReviewModal';

const STORAGE_KEYS = {
  school: 'sekolah_ai_identity_v1',
  schools: 'sekolah_ai_schools_v1',
  activeSchoolId: 'sekolah_ai_active_school_v1',
  session: 'sekolah_ai_session_v1',
  campus: 'sekolah_ai_campus_v5',
  teachers: 'sekolah_ai_teachers_v6',
  tasks: 'sekolah_ai_tasks_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getPeriodMeta(hour: number): {
  label: 'Pagi' | 'Siang' | 'Sore' | 'Malam';
  isNight: boolean;
} {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 11) return { label: 'Pagi', isNight: false };
  if (h >= 11 && h < 15.5) return { label: 'Siang', isNight: false };
  if (h >= 15.5 && h < 18.5) return { label: 'Sore', isNight: false };
  return { label: 'Malam', isNight: true };
}

function formatClockHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export default function App() {
  const [school, setSchool] = useState<SchoolIdentity>(() =>
    loadJson(STORAGE_KEYS.school, DEFAULT_SCHOOL_IDENTITY),
  );
  const [schools, setSchools] = useState<SchoolInstance[]>(() =>
    loadJson(STORAGE_KEYS.schools, DEFAULT_SCHOOL_INSTANCES),
  );
  const [activeSchoolId, setActiveSchoolId] = useState<string>(() =>
    loadJson(STORAGE_KEYS.activeSchoolId, DEFAULT_SCHOOL_INSTANCES[0].id),
  );
  const [session, setSession] = useState<ActiveSession>(() =>
    loadJson(STORAGE_KEYS.session, {
      mode: 'admin',
      displayName: 'Admin Sekolah',
      roleLabel: 'Superadmin Sekolah',
    }),
  );
  const [campusItems, setCampusItems] = useState<CampusItem[]>(() =>
    loadJson(STORAGE_KEYS.campus, DEFAULT_CAMPUS_ITEMS),
  );
  const [teachers, setTeachers] = useState<TeacherProfile[]>(() =>
    loadJson(STORAGE_KEYS.teachers, DEFAULT_TEACHERS),
  );
  const [tasks, setTasks] = useState<TeacherTask[]>(() =>
    loadJson(STORAGE_KEYS.tasks, INITIAL_TASKS),
  );
  const [logs, setLogs] = useState<ActivityLogEntry[]>(INITIAL_LOGS);

  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [selectedCampusItemId, setSelectedCampusItemId] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState(false);
  const [autoCutaway, setAutoCutaway] = useState(false);
  const [manualRoofOverride, setManualRoofOverride] = useState<'auto' | 'transparent' | 'solid'>('auto');
  const [hideLabels, setHideLabels] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('free');
  const [paused, setPaused] = useState(false);
  const [simCommand, setSimCommand] = useState<SimulationCommand>('routine');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showLogDrawer, setShowLogDrawer] = useState(false);

  // Automatic Clock & Day/Night Atmosphere
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>('realtime');
  const [clockHour, setClockHour] = useState<number>(() => {
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  });
  const [showTimePopover, setShowTimePopover] = useState(false);

  // Modals
  const [showKopModal, setShowKopModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showUniformModal, setShowUniformModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showDenahModal, setShowDenahModal] = useState(false);
  const [showPaletteModal, setShowPaletteModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewTeacherId, setReviewTeacherId] = useState<string | null>(null);
  const [taskBuilderOpen, setTaskBuilderOpen] = useState(false);
  const [taskBuilderTeacherId, setTaskBuilderTeacherId] = useState<string | null>(null);
  const [viewerTaskId, setViewerTaskId] = useState<string | null>(null);

  const officeRef = useRef<SchoolOffice3DHandle | null>(null);

  // Update clock automatically based on selected mode
  useEffect(() => {
    const presetMap: Record<Exclude<TimeOfDayMode, 'realtime' | 'cycle'>, number> = {
      pagi: 7.5,
      siang: 12.0,
      sore: 17.35,
      malam: 20.5,
    };

    if (timeMode !== 'realtime' && timeMode !== 'cycle') {
      setClockHour(presetMap[timeMode]);
      return;
    }

    if (timeMode === 'realtime') {
      const syncRealTime = () => {
        const d = new Date();
        const nextHour = d.getHours() + d.getMinutes() / 60;
        setClockHour((prev) => (Math.abs(prev - nextHour) < 0.004 ? prev : nextHour));
      };
      syncRealTime();
      const id = window.setInterval(syncRealTime, 15000);
      return () => window.clearInterval(id);
    }

    // 'cycle' mode: smooth automatic progression through Pagi -> Siang -> Sore -> Malam
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      setClockHour((h) => (h + dt * 0.45) % 24);
    }, 100);
    return () => window.clearInterval(id);
  }, [timeMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.school, JSON.stringify(school));
    } catch {
      // ignore quota errors
    }
  }, [school]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.campus, JSON.stringify(campusItems));
    } catch {
      // ignore
    }
  }, [campusItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.teachers, JSON.stringify(teachers));
    } catch {
      // ignore
    }
  }, [teachers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
    } catch {
      // ignore
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.schools, JSON.stringify(schools));
    } catch {
      // ignore
    }
  }, [schools]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeSchoolId, JSON.stringify(activeSchoolId));
    } catch {
      // ignore
    }
  }, [activeSchoolId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
    } catch {
      // ignore
    }
  }, [session]);

  const appendLog = (teacher: TeacherProfile | undefined, message: string) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: `${hh}:${mm}`,
        teacherName: teacher?.name || 'Sistem Sekolah',
        accentColor: teacher?.outfitColor || '#385747',
        message,
      },
      ...prev.slice(0, 29),
    ]);
  };

  // Run AI generation for a task via SSE and automatically focus camera + make roofs transparent
  const runTaskWithAI = async (taskToRun: TeacherTask) => {
    const teacher = teachers.find((t) => t.id === taskToRun.teacherId);
    setLayoutMode(false);
    setAutoCutaway(true);
    setManualRoofOverride('auto');
    if (teacher) {
      setSelectedTeacherId(teacher.id);
      officeRef.current?.focusBuilding(teacher.buildingId);
    } else {
      officeRef.current?.focusTeachersRoom();
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskToRun.id
          ? {
              ...t,
              status: 'active',
              errorMessage: undefined,
              activeStepLabel: 'Menuju meja & menyiapkan materi...',
              updatedAt: new Date().toISOString(),
            }
          : t,
      ),
    );
    appendLog(teacher, `Mulai menyusun "${taskToRun.title}".`);

    try {
      const response = await fetch('/api/generate-perangkat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolIdentity: school,
          teacher: {
            name: teacher?.name || 'Guru Pengampu',
            nip: teacher?.nip || '',
            role: teacher?.role || 'Guru',
            subject: taskToRun.subject,
          },
          task: {
            title: taskToRun.title,
            subject: taskToRun.subject,
            phase: taskToRun.phase,
            gradeLevel: taskToRun.gradeLevel,
            semester: taskToRun.semester,
            topic: taskToRun.topic,
            alokasiWaktu: taskToRun.alokasiWaktu,
            modelPembelajaran: taskToRun.modelPembelajaran,
            selectedComponents: taskToRun.selectedComponents,
            extraInstructions: taskToRun.extraInstructions,
          },
        }),
      });

      if (!response.ok || !response.body) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(
          errPayload.error || `Gagal menghubungi server AI (HTTP ${response.status}).`,
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const line = frame
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          const event = JSON.parse(line.slice(6)) as {
            type: string;
            label?: string;
            component?: DocComponentId;
            content?: string;
            error?: string;
          };

          if (event.type === 'progress' && event.label) {
            setTasks((prev) =>
              prev.map((t) =>
                t.id === taskToRun.id
                  ? { ...t, activeStepLabel: event.label }
                  : t,
              ),
            );
          } else if (event.type === 'section' && event.component && event.content) {
            const compId = event.component;
            const compContent = event.content;
            const meta = DOC_COMPONENTS.find((c) => c.id === compId);
            setTasks((prev) =>
              prev.map((t) =>
                t.id === taskToRun.id
                  ? {
                      ...t,
                      generatedSections: {
                        ...t.generatedSections,
                        [compId]: compContent,
                      },
                      activeStepLabel: `Selesai ${meta?.shortLabel || compId}`,
                    }
                  : t,
              ),
            );
          } else if (event.type === 'error') {
            throw new Error(event.error || 'Terjadi kesalahan pada AI.');
          }
        }
      }

      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskToRun.id
            ? {
                ...t,
                status: 'review',
                activeStepLabel: undefined,
                updatedAt: new Date().toISOString(),
              }
            : t,
        ),
      );
      appendLog(teacher, `Selesai menyusun "${taskToRun.title}" (siap direview).`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyusun perangkat ajar.';
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskToRun.id
            ? {
                ...t,
                status: 'error',
                activeStepLabel: undefined,
                errorMessage: message,
                updatedAt: new Date().toISOString(),
              }
            : t,
        ),
      );
      appendLog(teacher, `Gagal menyusun "${taskToRun.title}": ${message}`);
    }
  };

  const handleCreateTask = (payload: NewTaskPayload) => {
    const newTask: TeacherTask = {
      id: `task-${Date.now()}`,
      teacherId: payload.teacherId,
      title: payload.title,
      subject: payload.subject,
      phase: payload.phase,
      gradeLevel: payload.gradeLevel,
      semester: payload.semester,
      topic: payload.topic,
      alokasiWaktu: payload.alokasiWaktu,
      modelPembelajaran: payload.modelPembelajaran,
      selectedComponents: payload.selectedComponents,
      extraInstructions: payload.extraInstructions,
      status: 'queued',
      generatedSections: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setTasks((prev) => [newTask, ...prev]);

    const teacher = teachers.find((t) => t.id === payload.teacherId);
    if (payload.runNow) {
      void runTaskWithAI(newTask);
    } else {
      appendLog(teacher, `Menambahkan "${newTask.title}" ke antrean.`);
    }
  };

  const handleStartExistingTask = (taskId: string) => {
    const found = tasks.find((t) => t.id === taskId);
    if (found) {
      void runTaskWithAI(found);
    }
  };

  const handleApproveDone = (taskId: string, note?: string) => {
    const target = tasks.find((t) => t.id === taskId);
    const teacher = teachers.find((t) => t.id === target?.teacherId);
    const nowIso = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'done',
              ...(note !== undefined ? { reviewNote: note } : {}),
              reviewedBy: session.displayName,
              reviewedAt: nowIso,
              updatedAt: nowIso,
            }
          : t,
      ),
    );
    if (target) {
      appendLog(teacher, `Menyetujui perangkat ajar "${target.title}".`);
    }
  };

  const handleSaveReviewNote = (taskId: string, note: string) => {
    const nowIso = new Date().toISOString();
    const target = tasks.find((t) => t.id === taskId);
    const teacher = teachers.find((t) => t.id === target?.teacherId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              reviewNote: note,
              reviewedBy: session.displayName,
              reviewedAt: nowIso,
              updatedAt: nowIso,
            }
          : t,
      ),
    );
    if (target) {
      appendLog(teacher, `Menyimpan catatan review untuk "${target.title}".`);
    }
  };

  const handleRequestRevision = (taskId: string, note: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const teacher = teachers.find((t) => t.id === target.teacherId);
    const nowIso = new Date().toISOString();
    const updatedInstructions = note
      ? [target.extraInstructions.trim(), `Catatan Revisi Penilai: ${note}`]
          .filter(Boolean)
          .join('\n')
      : target.extraInstructions;

    const revisedTask: TeacherTask = {
      ...target,
      reviewNote: note,
      reviewedBy: session.displayName,
      reviewedAt: nowIso,
      extraInstructions: updatedInstructions,
      updatedAt: nowIso,
    };

    setTasks((prev) => prev.map((t) => (t.id === taskId ? revisedTask : t)));
    appendLog(teacher, `Meminta revisi perangkat ajar "${target.title}".`);
    void runTaskWithAI(revisedTask);
  };

  const handleAddCampusItem = (entry: CampusCatalogEntry, customLabel?: string) => {
    const countSame = campusItems.filter((c) => c.kind === entry.kind).length;
    const autoLabel =
      customLabel ||
      (entry.kind === 'kelas'
        ? `Kelas ${countSame + 1}`
        : countSame > 0 && entry.showLabel
          ? `${entry.label} ${countSame + 1}`
          : entry.label);

    const newItem: CampusItem = {
      id: `item-${Date.now()}`,
      kind: entry.kind,
      label: autoLabel,
      x: Math.round(((Math.random() - 0.5) * 12) * 2) / 2,
      z: Math.round((4 + Math.random() * 6) * 2) / 2,
      rotation: 0,
      width: entry.defaultWidth,
      depth: entry.defaultDepth,
      showLabel: entry.showLabel,
    };

    setCampusItems((prev) => [...prev, newItem]);
    setLayoutMode(true);
    setSelectedTeacherId(null);
    setSelectedCampusItemId(newItem.id);
    appendLog(undefined, `Menambahkan "${autoLabel}" ke halaman sekolah.`);
  };

  const handleMoveCampusItem = (itemId: string, x: number, z: number) => {
    setCampusItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, x, z } : item)),
    );
  };

  const openTaskModalWithFocus = (teacherId: string | null) => {
    setTaskBuilderTeacherId(teacherId);
    setTaskBuilderOpen(true);
    setAutoCutaway(true);
    const target = teachers.find((t) => t.id === teacherId);
    if (target) {
      officeRef.current?.focusBuilding(target.buildingId);
    } else {
      officeRef.current?.focusTeachersRoom();
    }
  };

  const activeCount = tasks.filter((t) => t.status === 'active').length;
  const reviewCount = tasks.filter((t) => t.status === 'review').length;

  // Roof transparency: solid in campus overview unless user clicks Rutinitas / Kerja / RPP task / selects teacher / overrides manually
  const transparentRoofs =
    manualRoofOverride === 'transparent'
      ? true
      : manualRoofOverride === 'solid'
        ? false
        : autoCutaway || activeCount > 0 || Boolean(selectedTeacherId) || taskBuilderOpen;

  const activeSchool = useMemo(
    () => schools.find((s) => s.id === activeSchoolId) || schools[0],
    [schools, activeSchoolId],
  );
  const visibleTeachers = useMemo(
    () => teachers.filter((t) => !t.schoolId || t.schoolId === activeSchool.id),
    [teachers, activeSchool.id],
  );

  const handleSelectSchool = (nextId: string) => {
    setActiveSchoolId(nextId);
    const target = schools.find((s) => s.id === nextId);
    if (target) {
      setSchool((prev) => ({
        ...prev,
        namaSekolah: target.namaSekolah,
        npsn: target.npsn,
      }));
      appendLog(undefined, `Beralih ke instansi "${target.namaSekolah}".`);
    }
  };

  const handleAddSchool = (created: SchoolInstance) => {
    setSchools((prev) => [...prev, created]);
    setActiveSchoolId(created.id);
    setSchool((prev) => ({
      ...prev,
      namaSekolah: created.namaSekolah,
      npsn: created.npsn,
    }));
    appendLog(undefined, `Menambahkan instansi baru "${created.namaSekolah}".`);
  };

  const handleUpdateSchool = (schoolId: string, patch: Partial<SchoolInstance>) => {
    setSchools((prev) =>
      prev.map((s) => (s.id === schoolId ? { ...s, ...patch } : s)),
    );
    if (schoolId === activeSchool.id && (patch.namaSekolah || patch.npsn)) {
      setSchool((prev) => ({
        ...prev,
        ...(patch.namaSekolah ? { namaSekolah: patch.namaSekolah } : {}),
        ...(patch.npsn ? { npsn: patch.npsn } : {}),
      }));
    }
  };

  const selectedCampusItem =
    campusItems.find((c) => c.id === selectedCampusItemId) || null;
  const selectedTeacher = visibleTeachers.find((t) => t.id === selectedTeacherId) || null;
  const selectedTeacherBuilding = selectedTeacher
    ? campusItems.find((c) => c.id === selectedTeacher.buildingId)
    : undefined;
  const selectedTeacherActiveTask = selectedTeacher
    ? tasks.find(
        (t) =>
          t.teacherId === selectedTeacher.id &&
          (t.status === 'active' || t.status === 'review' || t.status === 'done'),
      )
    : undefined;

  const viewerTask = tasks.find((t) => t.id === viewerTaskId) || null;
  const viewerTeacher = viewerTask
    ? visibleTeachers.find((t) => t.id === viewerTask.teacherId)
    : undefined;

  const period = getPeriodMeta(clockHour);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#daf0f7] text-[#1e2230]">
      {/* Fullscreen 3D School Campus Viewport */}
      <main className="h-full w-full no-print">
        <SchoolOffice3D
          ref={officeRef}
          schoolName={activeSchool.namaSekolah}
          campusItems={campusItems}
          teachers={visibleTeachers}
          tasks={tasks}
          selectedTeacherId={selectedTeacherId}
          selectedCampusItemId={selectedCampusItemId}
          layoutMode={layoutMode}
          transparentRoofs={transparentRoofs}
          hideLabels={hideLabels}
          clockHour={clockHour}
          cameraMode={cameraMode}
          paused={paused}
          simCommand={simCommand}
          studentCount={activeSchool.studentCount}
          uniformTeacher={activeSchool.uniformTeacher}
          uniformPjok={activeSchool.uniformPjok}
          logoDinasUrl={activeSchool.logoDinasUrl}
          logoSekolahUrl={activeSchool.logoSekolahUrl}
          onSelectTeacher={(id) => {
            setSelectedTeacherId(id);
            if (id) {
              setAutoCutaway(true);
              const t = visibleTeachers.find((g) => g.id === id);
              if (t) officeRef.current?.focusBuilding(t.buildingId);
            } else {
              setCameraMode('free');
            }
          }}
          onSelectCampusItem={(id) => setSelectedCampusItemId(id)}
          onMoveCampusItem={handleMoveCampusItem}
          onOpenTask={(taskId) => setViewerTaskId(taskId)}
          onOpenTeacherTaskModal={(teacherId) => openTaskModalWithFocus(teacherId)}
          onExitFollow={() => setCameraMode('free')}
        />
      </main>

      {/* Top 3-Zone Navigation Bar */}
      <header className="no-print fixed left-4 right-4 top-3 z-30 flex items-center justify-between gap-4 rounded-xl border border-[#cfc8b8] bg-[#fffcf5] px-5 py-2.5 shadow-sm">
        {/* Zone 1: Single-line brand wordmark */}
        <span className="font-display text-lg font-bold tracking-tight text-[#1e2230] whitespace-nowrap shrink-0">
          Ruang Guru AI
        </span>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-3.5 lg:gap-4 text-xs lg:text-sm font-medium text-[#5c554b]">
          <button
            type="button"
            onClick={() => setShowKopModal(true)}
            className="hover:text-[#1e2230] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Kop & Identitas
          </button>
          <button
            type="button"
            onClick={() => setShowAdminModal(true)}
            className="hover:text-[#1e2230] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Kelola Sekolah
          </button>
          <button
            type="button"
            onClick={() => setShowUniformModal(true)}
            className="hover:text-[#1e2230] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Pakaian Guru
          </button>
          <button
            type="button"
            onClick={() => {
              setReviewTeacherId(selectedTeacherId);
              setShowReviewModal(true);
            }}
            className="hover:text-[#1e2230] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            Review Guru ({reviewCount})
          </button>
          <button
            type="button"
            onClick={() => setShowArchiveModal(true)}
            className="hover:text-[#1e2230] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            Arsip Modul ({tasks.length})
          </button>
          <button
            type="button"
            onClick={() => setShowLogDrawer((v) => !v)}
            className={`hover:text-[#1e2230] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              showLogDrawer ? 'text-[#1e2230] font-semibold underline' : ''
            }`}
          >
            Aktivitas ({activeCount > 0 ? `${activeCount} aktif` : `${reviewCount} review`})
          </button>
        </nav>

        {/* Zone 3: Account Switcher, Clock / Sky Selector + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLoginModal(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold whitespace-nowrap ${
              session.mode === 'admin'
                ? 'border-[#385747] bg-[#e8f3ec] text-[#224733]'
                : 'border-[#cfc8b8] bg-[#f7f3eb] text-[#1e2230] hover:bg-[#efe8da]'
            }`}
            title="Ganti akun Admin Sekolah atau Guru"
          >
            {session.mode === 'admin' ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <UserCheck className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {session.mode === 'admin' ? 'Admin' : session.displayName.split(',')[0].slice(0, 14)}
            </span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTimePopover((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfc8b8] bg-[#f7f3eb] px-3 py-2 text-xs font-semibold text-[#1e2230] hover:bg-[#efe8da] whitespace-nowrap tabular-nums"
            >
              {period.label === 'Pagi' && <Sunrise className="h-3.5 w-3.5 text-[#d97706]" />}
              {period.label === 'Siang' && <Sun className="h-3.5 w-3.5 text-[#ca8a04]" />}
              {period.label === 'Sore' && <Sunset className="h-3.5 w-3.5 text-[#ea580c]" />}
              {period.label === 'Malam' && <Moon className="h-3.5 w-3.5 text-[#334155]" />}
              <span className="font-mono">{formatClockHour(clockHour)}</span>
              <span className="text-[#5c554b]">· {period.label}</span>
            </button>

            {showTimePopover && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-64 rounded-xl border border-[#cfc8b8] bg-[#fffcf5] p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#1e2230] flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#385747]" />
                    Jam & Suasana Langit
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTimePopover(false)}
                    className="rounded p-0.5 text-[#5c554b] hover:bg-[#f3efe6]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'realtime', label: 'Otomatis (Jam HP)' },
                      { id: 'cycle', label: 'Siklus 24 Jam' },
                      { id: 'pagi', label: 'Pagi · 07:30' },
                      { id: 'siang', label: 'Siang · 12:00' },
                      { id: 'sore', label: 'Sore · 17:20' },
                      { id: 'malam', label: 'Malam · 20:30' },
                    ] as { id: TimeOfDayMode; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTimeMode(opt.id);
                        setShowTimePopover(false);
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                        timeMode === opt.id
                          ? 'border-[#385747] bg-[#385747] text-white'
                          : 'border-[#dfd8ca] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#5c554b] leading-snug">
                  Lampu taman & cahaya jendela sekolah menyala otomatis saat sore menjelang malam.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => openTaskModalWithFocus(selectedTeacherId)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8634a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#d25139] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Buat Perangkat Ajar
          </button>
        </div>
      </header>

      {/* Mobile quick actions strip */}
      <div className="no-print fixed left-4 right-4 top-[68px] z-20 flex md:hidden items-center gap-2 overflow-x-auto rounded-lg border border-[#cfc8b8] bg-[#fffcf5] px-3 py-1.5 shadow-sm">
        <button
          type="button"
          onClick={() => setShowAdminModal(true)}
          className="text-xs font-semibold text-[#385747] whitespace-nowrap shrink-0 px-2 py-1"
        >
          Kelola Sekolah
        </button>
        <span className="text-[#cfc8b8]">·</span>
        <button
          type="button"
          onClick={() => setShowUniformModal(true)}
          className="text-xs font-medium text-[#1e2230] whitespace-nowrap shrink-0 px-2 py-1"
        >
          Pakaian
        </button>
        <span className="text-[#cfc8b8]">·</span>
        <button
          type="button"
          onClick={() => setShowKopModal(true)}
          className="text-xs font-medium text-[#1e2230] whitespace-nowrap shrink-0 px-2 py-1"
        >
          Kop Sekolah
        </button>
        <span className="text-[#cfc8b8]">·</span>
        <button
          type="button"
          onClick={() => setShowPaletteModal(true)}
          className="text-xs font-medium text-[#385747] whitespace-nowrap shrink-0 px-2 py-1"
        >
          + Bangunan
        </button>
        <span className="text-[#cfc8b8]">·</span>
        <button
          type="button"
          onClick={() => {
            setReviewTeacherId(selectedTeacherId);
            setShowReviewModal(true);
          }}
          className="text-xs font-semibold text-[#385747] whitespace-nowrap shrink-0 px-2 py-1"
        >
          Review ({reviewCount})
        </button>
        <span className="text-[#cfc8b8]">·</span>
        <button
          type="button"
          onClick={() => setShowArchiveModal(true)}
          className="text-xs font-medium text-[#1e2230] whitespace-nowrap shrink-0 px-2 py-1"
        >
          Arsip ({tasks.length})
        </button>
      </div>

      {/* Drag & Drop Selected Building Action Bar */}
      {layoutMode && (
        <div className="no-print fixed left-1/2 top-20 z-30 -translate-x-1/2 flex flex-wrap items-center gap-2 rounded-xl border border-[#e8634a] bg-[#fffcf5] px-4 py-2 shadow-md max-w-[95vw]">
          <span className="text-xs font-bold text-[#e8634a] whitespace-nowrap">
            Mode Tata Letak:
          </span>
          {selectedCampusItem ? (
            <>
              <input
                type="text"
                value={selectedCampusItem.label}
                onChange={(e) =>
                  setCampusItems((prev) =>
                    prev.map((c) =>
                      c.id === selectedCampusItem.id ? { ...c, label: e.target.value } : c,
                    ),
                  )
                }
                aria-label="Ubah nama objek kampus"
                className="w-32 rounded-md border border-[#cfc8b8] bg-white px-2 py-1 text-xs font-semibold text-[#1e2230]"
              />
              <label className="inline-flex items-center gap-1 rounded-md border border-[#cfc8b8] bg-white px-2 py-1 text-[11px] font-medium text-[#1e2230]">
                <span>Panjang</span>
                <input
                  type="range"
                  min={0.6}
                  max={22}
                  step={0.2}
                  value={selectedCampusItem.width}
                  onChange={(e) => {
                    const nextW = Number(e.target.value);
                    setCampusItems((prev) =>
                      prev.map((c) =>
                        c.id === selectedCampusItem.id ? { ...c, width: nextW } : c,
                      ),
                    );
                  }}
                  className="w-16 accent-[#385747]"
                />
                <span className="font-mono text-[10px] w-7 text-right">
                  {selectedCampusItem.width.toFixed(1)}m
                </span>
              </label>
              <label className="inline-flex items-center gap-1 rounded-md border border-[#cfc8b8] bg-white px-2 py-1 text-[11px] font-medium text-[#1e2230]">
                <span>Lebar</span>
                <input
                  type="range"
                  min={0.4}
                  max={18}
                  step={0.2}
                  value={selectedCampusItem.depth}
                  onChange={(e) => {
                    const nextD = Number(e.target.value);
                    setCampusItems((prev) =>
                      prev.map((c) =>
                        c.id === selectedCampusItem.id ? { ...c, depth: nextD } : c,
                      ),
                    );
                  }}
                  className="w-16 accent-[#385747]"
                />
                <span className="font-mono text-[10px] w-7 text-right">
                  {selectedCampusItem.depth.toFixed(1)}m
                </span>
              </label>
              <button
                type="button"
                onClick={() =>
                  setCampusItems((prev) =>
                    prev.map((c) =>
                      c.id === selectedCampusItem.id
                        ? { ...c, rotation: (c.rotation + 90) % 360 }
                        : c,
                    ),
                  )
                }
                className="inline-flex items-center gap-1 rounded-md border border-[#cfc8b8] bg-white px-2.5 py-1 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Putar 90°
              </button>
              <button
                type="button"
                onClick={() => {
                  const clone: CampusItem = {
                    ...selectedCampusItem,
                    id: `item-${Date.now()}`,
                    label: `${selectedCampusItem.label} (Salinan)`,
                    x: Math.min(26, selectedCampusItem.x + 3.5),
                    z: Math.min(18, selectedCampusItem.z + 3.5),
                  };
                  setCampusItems((prev) => [...prev, clone]);
                  setSelectedCampusItemId(clone.id);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#cfc8b8] bg-white px-2.5 py-1 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5" />
                Duplikat
              </button>
              <button
                type="button"
                onClick={() => {
                  setCampusItems((prev) =>
                    prev.filter((c) => c.id !== selectedCampusItem.id),
                  );
                  setSelectedCampusItemId(null);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#ebd0ca] bg-[#fdeee9] px-2.5 py-1 text-xs font-medium text-[#8b3a2b] hover:bg-[#f9dcd3] whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            </>
          ) : (
            <span className="text-xs text-[#5c554b]">
              Klik & seret objek di layar 3D untuk memindahkan atau mengubah panjang & lebarnya.
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setLayoutMode(false);
              setSelectedCampusItemId(null);
            }}
            className="ml-1 rounded-md bg-[#1f2433] px-3 py-1 text-xs font-semibold text-white hover:bg-[#2c3346] whitespace-nowrap"
          >
            Selesai
          </button>
        </div>
      )}

      {/* Selected Teacher Quick Sheet */}
      {selectedTeacher && !layoutMode && (
        <aside className="no-print fixed right-4 top-20 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[#cfc8b8] bg-[#fffcf5] p-4 shadow-md">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono text-[#5c554b]">
                {selectedTeacherBuilding?.label || 'Sekolah'} · {selectedTeacher.role}
              </p>
              <h3 className="font-display text-base font-bold text-[#1e2230]">
                {selectedTeacher.name}
              </h3>
              <p className="text-xs text-[#5c554b]">
                {selectedTeacher.subject} · {selectedTeacher.phase} ({selectedTeacher.gradeLevel})
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedTeacherId(null);
                setCameraMode('free');
              }}
              aria-label="Tutup detail guru"
              className="rounded-lg p-1.5 text-[#5c554b] hover:bg-[#f3efe6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 border-t border-[#e5dfd2] pt-3">
            {selectedTeacherActiveTask ? (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-[#5c554b]">
                  Tugas Terbaru
                </p>
                <p className="text-xs font-bold text-[#1e2230]">
                  {selectedTeacherActiveTask.title}
                </p>
                {selectedTeacherActiveTask.status === 'active' && (
                  <p className="text-xs font-medium text-[#e8634a]">
                    {selectedTeacherActiveTask.activeStepLabel ||
                      'Sedang menyusun perangkat ajar...'}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setViewerTaskId(selectedTeacherActiveTask.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1f2433] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2c3346]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Buka Dokumen
                  </button>
                  <button
                    type="button"
                    onClick={() => openTaskModalWithFocus(selectedTeacher.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-3 py-2 text-xs font-semibold text-[#1e2230] hover:bg-[#f3efe6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Baru
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openTaskModalWithFocus(selectedTeacher.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#e8634a] px-3 py-2 text-xs font-semibold text-white hover:bg-[#d25139]"
              >
                <FileText className="h-3.5 w-3.5" />
                Beri Tugas Perangkat Ajar
              </button>
            )}
          </div>

          <div className="mt-3 flex items-center gap-1.5 border-t border-[#e5dfd2] pt-3">
            <button
              type="button"
              onClick={() => {
                setReviewTeacherId(selectedTeacher.id);
                setShowReviewModal(true);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[#385747] bg-[#e8f3ec] px-2 py-1.5 text-xs font-semibold text-[#224733] hover:bg-[#d8ebdf]"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Review
            </button>
            <button
              type="button"
              onClick={() =>
                setCameraMode((m) => (m === 'eyes' ? 'free' : 'eyes'))
              }
              className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium ${
                cameraMode === 'eyes'
                  ? 'border-[#1f2433] bg-[#1f2433] text-white'
                  : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
              }`}
            >
              Sudut Mata
            </button>
            <button
              type="button"
              onClick={() =>
                setCameraMode((m) => (m === 'chase' ? 'free' : 'chase'))
              }
              className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium ${
                cameraMode === 'chase'
                  ? 'border-[#1f2433] bg-[#1f2433] text-white'
                  : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
              }`}
            >
              Ikuti Guru
            </button>
          </div>
        </aside>
      )}

      {/* Activity Log Drawer */}
      {showLogDrawer && (
        <aside className="no-print fixed left-4 top-20 z-30 w-80 max-w-[calc(100vw-2rem)] max-h-[60vh] flex flex-col overflow-hidden rounded-xl border border-[#cfc8b8] bg-[#fffcf5] shadow-md">
          <div className="flex items-center justify-between border-b border-[#e5dfd2] px-4 py-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#1e2230]">
                Aktivitas Sekolah
              </h3>
              <p className="text-[11px] text-[#5c554b]">
                {school.namaSekolah} · {campusItems.length} Objek Kampus
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLogDrawer(false)}
              aria-label="Tutup log"
              className="rounded-lg p-1 text-[#5c554b] hover:bg-[#f3efe6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="overflow-y-auto p-3 space-y-2">
            {logs.map((entry) => (
              <div
                key={entry.id}
                className="border-b border-[#ece6da] pb-2 last:border-b-0 text-xs"
              >
                <div className="flex items-center gap-2 text-[11px] text-[#5c554b]">
                  <span className="font-mono tabular-nums">{entry.time}</span>
                  <span>·</span>
                  <span className="font-semibold text-[#1e2230] truncate">
                    {entry.teacherName}
                  </span>
                </div>
                <p className="mt-0.5 text-[#2c3346] leading-snug">
                  {entry.message}
                </p>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="no-print fixed bottom-4 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center max-w-[96vw]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-[#cfc8b8] bg-[#fffcf5] px-3 py-1 text-[11px] font-semibold text-[#1e2230] shadow-sm hover:bg-[#f3efe6] whitespace-nowrap"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Tampilkan Kontrol
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Sembunyikan Kontrol
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#cfc8b8] bg-[#fffcf5] px-3 py-2 shadow-md">
            {/* Campus Layout Builder Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setLayoutMode((m) => !m);
                  setSelectedTeacherId(null);
                  setCameraMode('free');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  layoutMode
                    ? 'border-[#e8634a] bg-[#e8634a] text-white'
                    : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                }`}
              >
                <Move className="h-3.5 w-3.5" />
                {layoutMode ? 'Mode Geser Aktif' : 'Geser Bangunan'}
              </button>
              <button
                type="button"
                onClick={() => setShowPaletteModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#385747] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2c4438] whitespace-nowrap"
              >
                <Trees className="h-3.5 w-3.5" />
                + Bangunan / Taman
              </button>
            </div>

            <div className="h-5 w-px bg-[#dfd8ca] hidden sm:block" />

            {/* Simulation Controls (Rutinitas & Kerja automatically focus teachers + make roofs transparent!) */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  paused
                    ? 'border-[#1f2433] bg-[#1f2433] text-white'
                    : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                }`}
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {paused ? 'Lanjut' : 'Jeda'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimCommand('routine');
                  setManualRoofOverride('auto');
                  setAutoCutaway(true);
                  setLayoutMode(false);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  simCommand === 'routine'
                    ? 'border-[#385747] bg-[#e8f3ec] text-[#224733]'
                    : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                }`}
              >
                Rutinitas
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimCommand('meeting');
                  setManualRoofOverride('auto');
                  setAutoCutaway(false);
                  setLayoutMode(false);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  simCommand === 'meeting'
                    ? 'border-[#385747] bg-[#e8f3ec] text-[#224733]'
                    : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                }`}
              >
                Upacara
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimCommand('break');
                  setManualRoofOverride('auto');
                  setAutoCutaway(false);
                  setLayoutMode(false);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  simCommand === 'break'
                    ? 'border-[#385747] bg-[#e8f3ec] text-[#224733]'
                    : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                }`}
              >
                Istirahat
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimCommand('work');
                  setManualRoofOverride('auto');
                  setAutoCutaway(true);
                  setLayoutMode(false);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  simCommand === 'work'
                    ? 'border-[#385747] bg-[#e8f3ec] text-[#224733]'
                    : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                }`}
              >
                Kerja
              </button>
            </div>

            <div className="h-5 w-px bg-[#dfd8ca] hidden sm:block" />

            {/* Roof Cutaway Toggle, Camera & Shortcuts */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setManualRoofOverride((prev) => {
                    if (prev === 'auto') return transparentRoofs ? 'solid' : 'transparent';
                    return prev === 'transparent' ? 'solid' : 'transparent';
                  });
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  transparentRoofs
                    ? 'border-[#2f4a6b] bg-[#eef4fa] text-[#1e354f]'
                    : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                }`}
              >
                {transparentRoofs ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
                {transparentRoofs ? 'Atap Transparan' : 'Atap Penuh'}
              </button>
              <button
                type="button"
                onClick={() => setHideLabels((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  hideLabels
                    ? 'border-[#385747] bg-[#e8f3ec] text-[#224733]'
                    : 'border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                {hideLabels ? 'Tampilkan Label' : 'Sembunyikan Label'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoCutaway(true);
                  setManualRoofOverride('auto');
                  officeRef.current?.focusTeachersRoom();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
              >
                <Building2 className="h-3.5 w-3.5" />
                Ruang Guru
              </button>
              <button
                type="button"
                onClick={() => officeRef.current?.zoomIn()}
                aria-label="Perbesar kamera"
                className="rounded-lg border border-[#cfc8b8] bg-white p-1.5 text-[#1e2230] hover:bg-[#f3efe6]"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => officeRef.current?.zoomOut()}
                aria-label="Perkecil kamera"
                className="rounded-lg border border-[#cfc8b8] bg-white p-1.5 text-[#1e2230] hover:bg-[#f3efe6]"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => officeRef.current?.rotateStep()}
                aria-label="Putar kamera"
                className="rounded-lg border border-[#cfc8b8] bg-white p-1.5 text-[#1e2230] hover:bg-[#f3efe6]"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoCutaway(false);
                  setManualRoofOverride('auto');
                  setSelectedTeacherId(null);
                  officeRef.current?.resetView();
                }}
                className="rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowDenahModal(true)}
                className="hidden xl:inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Denah
              </button>
              <button
                type="button"
                onClick={() => setShowUniformModal(true)}
                className="hidden xl:inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
              >
                <Shirt className="h-3.5 w-3.5" />
                Pakaian
              </button>
              <button
                type="button"
                onClick={() => setShowKopModal(true)}
                className="hidden xl:inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Kop
              </button>
              <button
                type="button"
                onClick={() => {
                  setReviewTeacherId(selectedTeacherId);
                  setShowReviewModal(true);
                }}
                className="hidden xl:inline-flex items-center gap-1 rounded-lg border border-[#385747] bg-[#e8f3ec] px-2.5 py-1.5 text-xs font-semibold text-[#224733] hover:bg-[#d8ebdf] whitespace-nowrap"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                Review
              </button>
              <button
                type="button"
                onClick={() => setShowArchiveModal(true)}
                className="hidden xl:inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
              >
                <Layers className="h-3.5 w-3.5" />
                Tugas
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <SchoolIdentityModal
        open={showKopModal}
        school={school}
        onChange={(nextIdentity) => {
          setSchool(nextIdentity);
          if (
            nextIdentity.namaSekolah !== activeSchool.namaSekolah ||
            nextIdentity.npsn !== activeSchool.npsn
          ) {
            handleUpdateSchool(activeSchool.id, {
              namaSekolah: nextIdentity.namaSekolah,
              npsn: nextIdentity.npsn,
            });
          }
        }}
        onClose={() => setShowKopModal(false)}
      />

      <SchoolAdminModal
        open={showAdminModal}
        schools={schools}
        activeSchoolId={activeSchool.id}
        campusItems={campusItems}
        teachers={teachers}
        onClose={() => setShowAdminModal(false)}
        onSelectSchool={handleSelectSchool}
        onAddSchool={handleAddSchool}
        onUpdateSchool={handleUpdateSchool}
        onUpdateTeachers={setTeachers}
      />

      <UniformSettingsModal
        open={showUniformModal}
        uniformTeacher={activeSchool.uniformTeacher}
        uniformPjok={activeSchool.uniformPjok}
        onChange={(patch) => handleUpdateSchool(activeSchool.id, patch)}
        onClose={() => setShowUniformModal(false)}
      />

      <AccountLoginModal
        open={showLoginModal}
        session={session}
        teachers={visibleTeachers}
        onSwitchSession={(next) => {
          setSession(next);
          if (next.teacherId) {
            setSelectedTeacherId(next.teacherId);
            const t = visibleTeachers.find((g) => g.id === next.teacherId);
            if (t) officeRef.current?.focusBuilding(t.buildingId);
          }
          appendLog(undefined, `Masuk sebagai ${next.displayName} (${next.roleLabel}).`);
        }}
        onClose={() => setShowLoginModal(false)}
      />

      <CampusPaletteModal
        open={showPaletteModal}
        onClose={() => setShowPaletteModal(false)}
        onAddItem={handleAddCampusItem}
      />

      <FloorPlanEditorModal
        open={showDenahModal}
        campusItems={campusItems}
        teachers={visibleTeachers}
        onClose={() => setShowDenahModal(false)}
        onUpdateCampusItems={setCampusItems}
        onUpdateTeachers={setTeachers}
        onResetDefaults={() => {
          setCampusItems(DEFAULT_CAMPUS_ITEMS);
          setTeachers(DEFAULT_TEACHERS);
          setSelectedCampusItemId(null);
        }}
      />

      <TaskBuilderModal
        open={taskBuilderOpen}
        teachers={visibleTeachers}
        school={school}
        initialTeacherId={taskBuilderTeacherId || (session.mode === 'teacher' ? session.teacherId ?? null : null)}
        onClose={() => setTaskBuilderOpen(false)}
        onSubmit={handleCreateTask}
      />

      <TaskArchiveModal
        open={showArchiveModal}
        tasks={tasks}
        teachers={visibleTeachers}
        onClose={() => setShowArchiveModal(false)}
        onCreateNew={() => openTaskModalWithFocus(selectedTeacherId)}
        onStartTask={handleStartExistingTask}
        onViewDocument={(id) => setViewerTaskId(id)}
        onDeleteTask={(id) => setTasks((prev) => prev.filter((t) => t.id !== id))}
      />

      <TeacherReviewModal
        open={showReviewModal}
        school={school}
        teachers={visibleTeachers}
        campusItems={campusItems}
        tasks={tasks}
        reviewerName={session.displayName}
        initialTeacherId={reviewTeacherId}
        onClose={() => setShowReviewModal(false)}
        onApproveDone={handleApproveDone}
        onSaveReviewNote={handleSaveReviewNote}
        onRequestRevision={handleRequestRevision}
        onOpenDocument={(id) => setViewerTaskId(id)}
        onCreateTaskForTeacher={(tId) => openTaskModalWithFocus(tId)}
        onFocusTeacher3D={(tId) => {
          setSelectedTeacherId(tId);
          setAutoCutaway(true);
          setManualRoofOverride('auto');
          const t = visibleTeachers.find((g) => g.id === tId);
          if (t) officeRef.current?.focusBuilding(t.buildingId);
        }}
      />

      <DocumentViewerModal
        open={Boolean(viewerTask)}
        task={viewerTask}
        school={school}
        teacher={viewerTeacher}
        onClose={() => setViewerTaskId(null)}
        onApproveDone={handleApproveDone}
        onRegenerate={handleStartExistingTask}
      />
    </div>
  );
}
