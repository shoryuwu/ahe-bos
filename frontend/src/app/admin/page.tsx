"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  Calendar as CalendarIcon,
  TrendingUp,
  Search,
  Plus,
  Filter,
  CheckCircle,
  FileCheck,
  Award,
  AlertCircle,
  ChevronRight,
  Clock,
  BookOpen,
  ArrowRight,
  Sparkles,
  Phone,
  Mail,
  UserCheck,
  CheckCircle2,
  XCircle,
  Clock3,
  CalendarCheck,
  FolderOpen,
  ClipboardList,
  FileText,
  Settings,
  Printer,
  Trash2,
  Edit,
  Save,
  MessageSquare,
  MessageCircle,
  Shield,
  Key,
  Eye,
  EyeOff,
  Star,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { AdminSidebar } from "@/components/dashboard/AdminSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardTab } from "@/components/admin/tabs/DashboardTab";
import { PendaftaranTab } from "@/components/admin/tabs/PendaftaranTab";
import { SiswaTab } from "@/components/admin/tabs/SiswaTab";
import { OrangtuaTab } from "@/components/admin/tabs/OrangtuaTab";
import { GuruTab } from "@/components/admin/tabs/GuruTab";
import { KelasTab } from "@/components/admin/tabs/KelasTab";
import { MonitoringTab } from "@/components/admin/tabs/MonitoringTab";
import { KenaikanLevelTab } from "@/components/admin/tabs/KenaikanLevelTab";
import { LaporanTab } from "@/components/admin/tabs/LaporanTab";
import { PengaturanTab } from "@/components/admin/tabs/PengaturanTab";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Sync activeTab with URL search params (?tab=...)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam) {
        setActiveTab(tabParam);
      }
    }
  }, []);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    setSearchQuery("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tabId);
      window.history.replaceState({}, "", url.toString());
    }
  };

  // Stats Data
  const [stats, setStats] = useState<any>(null);

  // Sub-data collections
  const [pendaftaranList, setPendaftaranList] = useState<any[]>([]);
  const [siswaList, setSiswaList] = useState<any[]>([]);
  const [orangtuaList, setOrangtuaList] = useState<any[]>([]);
  const [guruList, setGuruList] = useState<any[]>([]);
  const [kelasList, setKelasList] = useState<any[]>([]);
  const [sesiList, setSesiList] = useState<any[]>([]);
  const [asesmenList, setAsesmenList] = useState<any[]>([]);
  const [waitingList, setWaitingList] = useState<any[]>([]);
  const [settingsMap, setSettingsMap] = useState<Record<string, string>>({});
  const [faqList, setFaqList] = useState<any[]>([]);
  const [testimoniList, setTestimoniList] = useState<any[]>([]);
  const [galeriList, setGaleriList] = useState<any[]>([]);
  const [logList, setLogList] = useState<any[]>([]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [filterLevel, setFilterLevel] = useState("all");
  const [filterSesiKelas, setFilterSesiKelas] = useState("all");

  // Pengaturan Subtab
  const [pengaturanSubtab, setPengaturanSubtab] = useState<"profil" | "akun" | "galeri" | "faq" | "testimoni" | "log">("profil");
  const [newGaleriForm, setNewGaleriForm] = useState({
    image_url: "",
    caption: "",
    kategori: "Belajar",
  });
  const [selectedGaleriFile, setSelectedGaleriFile] = useState<File | null>(null);
  const [akunList, setAkunList] = useState<any[]>([]);
  const [filterAkunRole, setFilterAkunRole] = useState("all");
  const [filterAkunStatus, setFilterAkunStatus] = useState("all");
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [addUserForm, setAddUserForm] = useState({
    nama: "",
    email: "",
    password: "",
    role: "tutor",
  });
  const [resetUserPasswordResult, setResetUserPasswordResult] = useState<any | null>(null);

  // Modals & Forms
  const [acceptModalReg, setAcceptModalReg] = useState<any | null>(null);
  const [selectedClassIdForAccept, setSelectedClassIdForAccept] = useState("");
  const [selectedLevelForAccept, setSelectedLevelForAccept] = useState("pra-membaca");
  const [acceptResult, setAcceptResult] = useState<any | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Trial Scheduling & Observation Modals
  const [scheduleTrialModalReg, setScheduleTrialModalReg] = useState<any | null>(null);
  const [trialScheduleResult, setTrialScheduleResult] = useState<{
    nama_anak: string;
    nama_ortu: string;
    no_wa: string;
    tanggal_trial: string;
    jam_trial: string;
    guru_nama: string;
    akun_dibuat?: { email: string; password_default: string; is_new_user?: boolean };
  } | null>(null);
  const [trialScheduleForm, setTrialScheduleForm] = useState({
    tanggal_trial: "",
    jam_mulai: "09:00",
    jam_selesai: "10:00",
    guru_trial_id: "",
    catatan_admin: "",
  });
  const [observeTrialModalReg, setObserveTrialModalReg] = useState<any | null>(null);
  const [trialObserveForm, setTrialObserveForm] = useState({
    status_trial: "selesai",
    rekomendasi_level: "pra-membaca",
    hasil_observasi_trial: "",
  });

  // Waiting list credential result modal
  const [wlAcceptResult, setWlAcceptResult] = useState<{
    nama_anak: string;
    nama_ortu: string;
    no_wa_ortu: string;
    kelas_nama: string;
    akun: { email: string; password: string } | null;
  } | null>(null);

  // Status Change Student Modal
  const [statusModalStudent, setStatusModalStudent] = useState<any | null>(null);
  const [newStudentStatus, setNewStudentStatus] = useState("aktif");
  const [alasanKeluar, setAlasanKeluar] = useState("");

  // Substitute Tutor Modal
  const [substituteModalSesi, setSubstituteModalSesi] = useState<any | null>(null);
  const [selectedPenggantiId, setSelectedPenggantiId] = useState("");

  // Cancel Sesi Modal
  const [cancelModalSesi, setCancelModalSesi] = useState<any | null>(null);
  const [alasanBatalSesi, setAlasanBatalSesi] = useState("");

  // New Student Modal
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [offlineCreateResult, setOfflineCreateResult] = useState<{
    nama: string;
    akun_dibuat?: { email: string; password_default: string; is_new_user?: boolean };
  } | null>(null);
  const [newStudentParentMode, setNewStudentParentMode] = useState<"new" | "existing">("new");
  const [existingParentSearch, setExistingParentSearch] = useState("");
  const [newStudentForm, setNewStudentForm] = useState({
    nama: "",
    tempat_lahir: "Balikpapan",
    tanggal_lahir: "",
    jenis_kelamin: "L",
    level_saat_ini: "pra-membaca",
    kelas_id: "",
    orangtua_id: "",
    nama_ortu: "",
    no_wa_ortu: "",
    email_ortu: "",
    alamat_ortu: "",
    hubungan_ortu: "ibu",
  });

  // New Teacher Modal
  const [showAddTeacherModal, setShowAddTeacherModal] = useState(false);
  const [newTeacherForm, setNewTeacherForm] = useState({
    nama: "",
    email: "",
    password: "",
    no_wa: "",
    spesialisasi: ["pra-membaca", "level-1"] as string[],
  });

  // Approve Assessment Modal (mendukung pindah kelas sesuai level baru atau kelulusan)
  const [approveAsesmenModal, setApproveAsesmenModal] = useState<any | null>(null);
  const [approveAsesmenKelasId, setApproveAsesmenKelasId] = useState("");
  const [approveAsesmenCatatan, setApproveAsesmenCatatan] = useState("");

  // New FAQ Form
  const [newFaqForm, setNewFaqForm] = useState({ pertanyaan: "", jawaban: "" });

  // New Testimoni Form
  const [newTestiForm, setNewTestiForm] = useState({
    nama_ortu: "",
    nama_anak: "",
    usia_anak: "5 tahun",
    ulasan: "",
    rating: 5,
    program: "Membaca AHE",
  });

  // Program list
  const [programList, setProgramList] = useState<any[]>([]);

  // Edit Teacher Modal
  const [editTeacherModal, setEditTeacherModal] = useState<any | null>(null);
  const [editTeacherForm, setEditTeacherForm] = useState({
    nama: "",
    no_wa: "",
    spesialisasi: [] as string[],
    is_active: true,
  });

  // Edit Parent Modal & Reset Password
  const [editParentModal, setEditParentModal] = useState<any | null>(null);
  const [editParentForm, setEditParentForm] = useState({
    nama: "",
    no_wa: "",
    email: "",
    alamat: "",
    hubungan: "ibu",
  });
  const [resetPasswordResult, setResetPasswordResult] = useState<{
    email: string;
    password_baru: string;
    nama: string;
    no_wa: string;
  } | null>(null);

  // Class Management Modals
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [addClassForm, setAddClassForm] = useState({
    nama: "",
    program_id: "prg-001",
    guru_id: "",
    jadwal_hari: ["Senin", "Rabu", "Jumat"],
    jam_mulai: "08:30",
    jam_selesai: "09:30",
    kapasitas: 2,
  });

  const [editClassModal, setEditClassModal] = useState<any | null>(null);
  const [editClassForm, setEditClassForm] = useState({
    nama: "",
    program_id: "",
    guru_id: "",
    jadwal_hari: [] as string[],
    jam_mulai: "",
    jam_selesai: "",
    kapasitas: 2,
    status: "aktif",
  });

  const [classStudentsModal, setClassStudentsModal] = useState<{
    kelas: any;
    students: any[];
    loading: boolean;
  } | null>(null);

  // Student Detail & Edit Modals
  const [studentDetailModal, setStudentDetailModal] = useState<{
    student: any;
    loading: boolean;
  } | null>(null);

  // Session Detail Modal (Monitoring KBM)
  const [sessionDetailModal, setSessionDetailModal] = useState<{
    sesi: any;
    loading: boolean;
  } | null>(null);

  const [editStudentModal, setEditStudentModal] = useState<any | null>(null);
  const [editStudentForm, setEditStudentForm] = useState({
    nama: "",
    tempat_lahir: "",
    tanggal_lahir: "",
    jenis_kelamin: "L",
    level_saat_ini: "pra-membaca",
    kelas_id: "",
  });

  // Waiting List & Transfer Class States
  const [pendaftaranSubtab, setPendaftaranSubtab] = useState<"berkas" | "waiting-list">("berkas");
  const [assignWaitingListModal, setAssignWaitingListModal] = useState<any | null>(null);
  const [selectedClassForWlAssign, setSelectedClassForWlAssign] = useState("");

  const [transferClassModal, setTransferClassModal] = useState<any | null>(null);
  const [transferClassForm, setTransferClassForm] = useState({
    ke_kelas_id: "",
    alasan: "Penyesuaian jadwal orang tua",
    catatan: "",
  });

  // Action messages
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // In-Web Confirmation & Prompt Modal (replaces native browser confirm/prompt)
  const [dialogModal, setDialogModal] = useState<{
    title: string;
    message: string;
    variant?: "warning" | "danger" | "info" | "success";
    confirmText?: string;
    inputLabel?: string;
    inputPlaceholder?: string;
    onConfirm: (inputValue?: string) => void | Promise<void>;
  } | null>(null);
  const [dialogInputValue, setDialogInputValue] = useState("");

  function notify(type: "success" | "error", text: string) {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  }

  // Authenticated fetch — automatically attaches Bearer token from localStorage
  function authFetch(url: string, options: RequestInit = {}) {
    const token = localStorage.getItem("ahe_token");
    const headers: HeadersInit = {
      Accept: "application/json",
      ...(options.headers as Record<string, string> ?? {}),
    };
    if (token) (headers as Record<string, string>).Authorization = `Bearer ${token}`;
    return fetch(url, { ...options, headers });
  }


  // Load Admin Data
  async function loadAdminData() {
    setLoading(true);
    try {
      const token = localStorage.getItem("ahe_token");
      const authHeaders: HeadersInit = { Accept: "application/json" };
      if (token) authHeaders.Authorization = `Bearer ${token}`;

      const apiFetch = (url: string) =>
        fetch(url, { headers: authHeaders }).then((r) => r.json()).catch(() => ({ success: false }));

      const [stRes, regRes, sisRes, ortRes, gurRes, kelRes, sesRes, asmRes, waitRes, setRes, faqRes, tesRes, galRes, logRes, prgRes, aknRes] =
        await Promise.all([
          apiFetch("/api/dashboard/admin/stats"),
          apiFetch("/api/pendaftaran"),
          apiFetch("/api/siswa"),
          apiFetch("/api/orangtua"),
          apiFetch("/api/guru"),
          apiFetch("/api/kelas"),
          apiFetch("/api/sesi"),
          apiFetch("/api/asesmen"),
          apiFetch("/api/waiting-list"),
          apiFetch("/api/pengaturan"),
          apiFetch("/api/faq?all=true"),
          apiFetch("/api/testimoni?all=true"),
          apiFetch("/api/galeri"),
          apiFetch("/api/log-aktivitas"),
          apiFetch("/api/program"),
          apiFetch("/api/akun"),
        ]);

      // Format admin stats properly for DashboardTab
      const distLevel: Record<string, number> = {};
      if (Array.isArray(stRes.distribusi_level)) {
        stRes.distribusi_level.forEach((item: any) => {
          if (item && item.level_saat_ini) {
            distLevel[item.level_saat_ini] = item.count;
          }
        });
      } else if (stRes.distribusiLevel && typeof stRes.distribusiLevel === "object") {
        Object.assign(distLevel, stRes.distribusiLevel);
      }

      const classesData = Array.isArray(kelRes.data) ? kelRes.data : [];

      setStats({
        kpi: {
          siswaAktif: stRes.stats?.total_siswa ?? stRes.kpi?.siswaAktif ?? (Array.isArray(sisRes.data) ? sisRes.data.length : 0),
          totalSiswa: stRes.stats?.total_siswa ?? stRes.kpi?.totalSiswa ?? (Array.isArray(sisRes.data) ? sisRes.data.length : 0),
          persentaseKehadiran: stRes.stats?.persentase_kehadiran ?? stRes.kpi?.persentaseKehadiran ?? 100,
          pendaftaranMenunggu: stRes.stats?.pendaftaran_menunggu ?? stRes.kpi?.pendaftaranMenunggu ?? 0,
          asesmenMenunggu: stRes.stats?.asesmen_menunggu ?? stRes.kpi?.asesmenMenunggu ?? 0,
          totalGuru: stRes.stats?.total_guru ?? stRes.kpi?.totalGuru ?? (Array.isArray(gurRes.data) ? gurRes.data.length : 0),
          totalKelas: stRes.stats?.total_kelas ?? stRes.kpi?.totalKelas ?? (Array.isArray(kelRes.data) ? kelRes.data.length : 0),
        },
        distribusiLevel: distLevel,
        kapasitasKelas: classesData.map((k: any) => ({
          id: k.id,
          nama: k.nama,
          guru: typeof k.guru === "object" ? k.guru?.nama || "-" : k.guru_nama || k.guru || "-",
          terisi: k.siswa_count ?? (Array.isArray(k.siswa) ? k.siswa.length : 0),
          kapasitas: k.kapasitas || 2,
        })),
      });

      // Most endpoints return { data: [...] } without success:true
      const regList = Array.isArray(regRes.data) ? regRes.data : (regRes.data?.items || []);
      if (regList.length > 0 || regRes.data) setPendaftaranList(regList);

      if (sisRes.data) setSiswaList(sisRes.data.items || sisRes.data || []);
      if (ortRes.data) setOrangtuaList(ortRes.data || []);
      if (gurRes.data) setGuruList(gurRes.data || []);
      if (kelRes.data) {
        const normalizedKelas = (Array.isArray(kelRes.data) ? kelRes.data : []).map((k: any) => ({
          ...k,
          siswa_count: k.siswa_count ?? (Array.isArray(k.siswa) ? k.siswa.filter((s: any) => !s.status || s.status === "aktif").length : 0),
          guru_nama: k.guru_nama || (typeof k.guru === "object" ? k.guru?.nama : k.guru) || "-",
          program_nama: k.program_nama || (typeof k.program === "object" ? k.program?.nama : k.program) || "-",
          kapasitas: k.kapasitas || 2,
        }));
        setKelasList(normalizedKelas);
      }
      if (sesRes.data) setSesiList(sesRes.data || []);
      if (asmRes.data) setAsesmenList(asmRes.data || []);
      if (waitRes.data) setWaitingList(waitRes.data || []);
      // pengaturan may return { data: { key: value } } object
      if (setRes.data) setSettingsMap(setRes.data || {});
      // faq/testimoni may wrap in success+data
      if (faqRes.data) setFaqList(faqRes.data || []);
      if (tesRes.data) setTestimoniList(tesRes.data || []);
      if (galRes.data) setGaleriList(galRes.data || []);
      // log-aktivitas returns paginated: { data: [...], total, ... }
      if (logRes.data) setLogList(Array.isArray(logRes.data) ? logRes.data : (logRes.data || []));
      if (prgRes.data) setProgramList(prgRes.data || []);
      if (aknRes.data) setAkunList(aknRes.data || []);

    } catch {
      notify("error", "Gagal menghubungkan ke data server.");
    } finally {
      setLoading(false);
    }
  }


  useEffect(() => {
    loadAdminData();
  }, []);

  const PROG_ID_TO_SLUG: Record<string, string> = {
    "prg-001": "pra-membaca",
    "prg-002": "level-1",
    "prg-003": "level-2",
    "prg-004": "level-3",
    "prg-005": "lanjutan",
  };
  const SLUG_TO_PROG_ID: Record<string, string> = {
    "pra-membaca": "prg-001",
    "level-1": "prg-002",
    "level-2": "prg-003",
    "level-3": "prg-004",
    "lanjutan": "prg-005",
  };

  function getKelasLevelSlug(k: any): string {
    return (
      k?.program?.kode ||
      (k?.program_id ? PROG_ID_TO_SLUG[k.program_id] : "") ||
      ""
    ).toLowerCase();
  }

  function isTutorSpecialist(g: any, levelSlug: string): boolean {
    if (!levelSlug || !Array.isArray(g?.spesialisasi)) return false;
    return g.spesialisasi.some((s: string) => String(s).toLowerCase() === levelSlug.toLowerCase());
  }

  function matchesTimePref(jamMulai?: string, pref?: string | string[], kelasNama?: string): boolean {
    if (!pref) return false;
    const prefText = (Array.isArray(pref) ? pref.join(" ") : pref).toLowerCase();
    if (kelasNama && prefText.includes(kelasNama.toLowerCase())) {
      return true;
    }
    if (!jamMulai) return false;
    const hour = Number(String(jamMulai).split(":")[0]);
    if (!Number.isFinite(hour)) return false;
    if (prefText.includes("pagi") && hour < 12) return true;
    if ((prefText.includes("siang") || prefText.includes("sore")) && hour >= 12) return true;
    return false;
  }

  // Handle Approve Registration / Convert Trial to Regular
  async function handleApproveRegistration(e: React.FormEvent) {
    e.preventDefault();
    if (!acceptModalReg) return;

    setIsProcessing(true);
    try {
      const isTrialConversion =
        acceptModalReg.tipe_pendaftaran === "trial" ||
        acceptModalReg.no_registrasi?.startsWith("TRL-");

      const res = await authFetch(`/api/pendaftaran/${acceptModalReg.id}/terima`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kelas_id: selectedClassIdForAccept || undefined,
          level: selectedLevelForAccept || undefined,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setAcceptResult(json.data);
        notify(
          "success",
          isTrialConversion
            ? "Peserta Trial berhasil dikonversi menjadi siswa reguler!"
            : "Pendaftaran berhasil diterima!"
        );
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal menyetujui pendaftaran.");
      }
    } catch {
      notify("error", "Terjadi kesalahan sistem saat memproses approval.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Schedule Trial Session
  async function handleScheduleTrial(e: React.FormEvent) {
    e.preventDefault();
    if (!scheduleTrialModalReg) return;
    if (
      !trialScheduleForm.tanggal_trial ||
      !trialScheduleForm.jam_mulai ||
      !trialScheduleForm.jam_selesai ||
      !trialScheduleForm.guru_trial_id
    ) {
      notify("error", "Tanggal, jam mulai, jam selesai, dan tutor sesi trial wajib diisi.");
      return;
    }
    if (trialScheduleForm.jam_selesai <= trialScheduleForm.jam_mulai) {
      notify("error", "Jam selesai harus lebih akhir daripada jam mulai.");
      return;
    }

    const formattedJamTrial = `${trialScheduleForm.jam_mulai} - ${trialScheduleForm.jam_selesai}`;

    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/pendaftaran/${scheduleTrialModalReg.id}/jadwal-trial`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggal_trial: trialScheduleForm.tanggal_trial,
          jam_trial: formattedJamTrial,
          guru_trial_id: trialScheduleForm.guru_trial_id,
          catatan_admin: trialScheduleForm.catatan_admin,
        }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", `Jadwal Kelas Trial & akun portal untuk ${scheduleTrialModalReg.nama_anak} berhasil disiapkan!`);
        const chosenTutor = guruList.find((g) => g.id === trialScheduleForm.guru_trial_id);
        setTrialScheduleResult({
          nama_anak: scheduleTrialModalReg.nama_anak,
          nama_ortu: scheduleTrialModalReg.nama_ortu || "Bapak/Ibu",
          no_wa: scheduleTrialModalReg.no_wa_ortu || scheduleTrialModalReg.no_wa || "",
          tanggal_trial: trialScheduleForm.tanggal_trial,
          jam_trial: formattedJamTrial,
          guru_nama: chosenTutor?.nama || json.data?.guru_trial_nama || "Tutor AHE",
          akun_dibuat: json.akun_dibuat,
        });
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal menyimpan jadwal kelas trial.");
      }
    } catch {
      notify("error", "Terjadi kesalahan saat menjadwalkan trial.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Record Trial Observation & Initial Placement Level
  async function handleObserveTrial(e: React.FormEvent) {
    e.preventDefault();
    if (!observeTrialModalReg) return;

    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/pendaftaran/${observeTrialModalReg.id}/observasi-trial`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(trialObserveForm),
      });
      const json = await res.json();
      if (json.success) {
        notify(
          "success",
          trialObserveForm.status_trial === "selesai"
            ? `Observasi & asesmen awal ${observeTrialModalReg.nama_anak} tersimpan. Siap dikonversi ke reguler!`
            : `Status ketidakhadiran trial ${observeTrialModalReg.nama_anak} dicatat.`
        );
        setObserveTrialModalReg(null);
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal menyimpan hasil observasi trial.");
      }
    } catch {
      notify("error", "Terjadi kesalahan saat menyimpan observasi trial.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Reject Registration
  function handleRejectRegistration(id: string) {
    setDialogInputValue("");
    setDialogModal({
      title: "Tolak Pendaftaran Siswa",
      message: "Masukkan alasan penolakan berkas pendaftaran ini agar tercatat pada status pendaftaran:",
      variant: "danger",
      confirmText: "Konfirmasi Tolak",
      inputLabel: "Alasan Penolakan *",
      inputPlaceholder: "Contoh: Usia calon siswa belum memenuhi syarat minimal 3,5 tahun...",
      onConfirm: async (alasan) => {
        if (!alasan?.trim()) {
          notify("error", "Alasan penolakan wajib diisi.");
          return;
        }
        try {
          const res = await authFetch(`/api/pendaftaran/${id}/tolak`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ alasan_tolak: alasan.trim() }),
          });
          const json = await res.json();
          if (json.success) {
            notify("success", "Pendaftaran ditolak.");
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal memproses penolakan.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        }
      },
    });
  }

  // Handle Postpone Registration
  function handlePostponeRegistration(id: string) {
    setDialogInputValue("");
    setDialogModal({
      title: "Tunda Pendaftaran Siswa",
      message: "Masukkan catatan penundaan atau jadwal tunggu untuk calon siswa ini:",
      variant: "warning",
      confirmText: "Simpan Penundaan",
      inputLabel: "Catatan Penundaan *",
      inputPlaceholder: "Contoh: Menunggu konfirmasi jadwal orang tua bulan depan...",
      onConfirm: async (catatan) => {
        if (!catatan?.trim()) {
          notify("error", "Catatan penundaan wajib diisi.");
          return;
        }
        try {
          const res = await authFetch(`/api/pendaftaran/${id}/tunda`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ catatan_admin: catatan.trim() }),
          });
          const json = await res.json();
          if (json.success) {
            notify("success", "Pendaftaran ditunda.");
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal memproses penundaan.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        }
      },
    });
  }

  // Handle Create Student Manual
  async function handleCreateStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!newStudentForm.nama || !newStudentForm.tanggal_lahir) {
      notify("error", "Nama anak dan tanggal lahir wajib diisi.");
      return;
    }
    if (newStudentParentMode === "existing" && !newStudentForm.orangtua_id) {
      notify("error", "Silakan pilih orang tua/wali yang sudah terdaftar.");
      return;
    }
    if (newStudentParentMode === "new" && !newStudentForm.nama_ortu.trim()) {
      notify("error", "Nama lengkap wali wajib diisi.");
      return;
    }

    const payload =
      newStudentParentMode === "existing"
        ? {
            nama: newStudentForm.nama,
            tempat_lahir: newStudentForm.tempat_lahir,
            tanggal_lahir: newStudentForm.tanggal_lahir,
            jenis_kelamin: newStudentForm.jenis_kelamin,
            level_saat_ini: newStudentForm.level_saat_ini,
            kelas_id: newStudentForm.kelas_id || undefined,
            orangtua_id: newStudentForm.orangtua_id,
          }
        : {
            nama: newStudentForm.nama,
            tempat_lahir: newStudentForm.tempat_lahir,
            tanggal_lahir: newStudentForm.tanggal_lahir,
            jenis_kelamin: newStudentForm.jenis_kelamin,
            level_saat_ini: newStudentForm.level_saat_ini,
            kelas_id: newStudentForm.kelas_id || undefined,
            nama_ortu: newStudentForm.nama_ortu,
            no_wa_ortu: newStudentForm.no_wa_ortu,
            email_ortu: newStudentForm.email_ortu || undefined,
            alamat_ortu: newStudentForm.alamat_ortu,
            hubungan_ortu: newStudentForm.hubungan_ortu,
          };

    setIsProcessing(true);
    try {
      const res = await authFetch("/api/siswa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        notify("success", `Siswa ${json.data.nama} berhasil ditambahkan!`);
        setNewStudentParentMode("new");
        setExistingParentSearch("");
        setNewStudentForm({
          nama: "",
          tempat_lahir: "Balikpapan",
          tanggal_lahir: "",
          jenis_kelamin: "L",
          level_saat_ini: "pra-membaca",
          kelas_id: "",
          orangtua_id: "",
          nama_ortu: "",
          no_wa_ortu: "",
          email_ortu: "",
          alamat_ortu: "",
          hubungan_ortu: "ibu",
        });
        if (json.akun_dibuat) {
          setOfflineCreateResult({
            nama: json.data.nama,
            akun_dibuat: json.akun_dibuat,
          });
        } else {
          setShowAddStudentModal(false);
        }
        loadAdminData();
      } else {
        notify("error", json.error || json.message || "Gagal menambah siswa.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Update Student Status (Aktif / Nonaktif / Lulus)
  async function handleUpdateStudentStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!statusModalStudent) return;

    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/siswa/${statusModalStudent.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStudentStatus,
          alasan_keluar: newStudentStatus === "nonaktif" ? alasanKeluar : undefined,
        }),
      });

      const json = await res.json();
      if (json.success) {
        notify("success", `Status siswa diperbarui menjadi ${newStudentStatus}`);
        setStatusModalStudent(null);
        setAlasanKeluar("");
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal memperbarui status siswa.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Create Teacher
  async function handleCreateTeacher(e: React.FormEvent) {
    e.preventDefault();
    if (!newTeacherForm.nama || !newTeacherForm.email || !newTeacherForm.password) {
      notify("error", "Nama, email, dan password wajib diisi.");
      return;
    }

    setIsProcessing(true);
    try {
      const spesialisasiArr = Array.isArray(newTeacherForm.spesialisasi)
        ? newTeacherForm.spesialisasi
        : String(newTeacherForm.spesialisasi || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

      const res = await authFetch("/api/guru", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newTeacherForm,
          spesialisasi: spesialisasiArr,
        }),
      });

      const json = await res.json();
      if (json.success) {
        notify("success", `Tutor ${json.data.nama} berhasil didaftarkan!`);
        setShowAddTeacherModal(false);
        setNewTeacherForm({
          nama: "",
          email: "",
          password: "",
          no_wa: "",
          spesialisasi: ["pra-membaca", "level-1"],
        });
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal mendaftarkan guru.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Delete Teacher (Cascade Safety Rule)
  function handleDeleteTeacher(id: string, nama: string) {
    setDialogModal({
      title: "Nonaktifkan / Hapus Tutor",
      message: `Apakah Anda yakin ingin menonaktifkan/menghapus akun tutor ${nama}?`,
      variant: "danger",
      confirmText: "Ya, Hapus Tutor",
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/guru/${id}`, { method: "DELETE" });
          const json = await res.json();
          if (json.success) {
            notify("success", `Tutor ${nama} berhasil dihapus.`);
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal menghapus tutor.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        }
      },
    });
  }

  // Handle Edit Teacher
  function openEditTeacher(teacher: any) {
    setEditTeacherModal(teacher);
    setEditTeacherForm({
      nama: teacher.nama || "",
      no_wa: teacher.no_wa || "",
      spesialisasi: Array.isArray(teacher.spesialisasi)
        ? teacher.spesialisasi
        : typeof teacher.spesialisasi === "string"
        ? teacher.spesialisasi.split(",").map((s: string) => s.trim())
        : ["level-1", "level-2"],
      is_active: teacher.is_active !== undefined ? teacher.is_active : true,
    });
  }

  async function handleSaveEditTeacher(e: React.FormEvent) {
    e.preventDefault();
    if (!editTeacherModal) return;
    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/guru/${editTeacherModal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editTeacherForm),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", `Data tutor ${editTeacherForm.nama} berhasil diperbarui.`);
        setEditTeacherModal(null);
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal memperbarui data tutor.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Edit Parent
  function openEditParent(parent: any) {
    setEditParentModal(parent);
    setEditParentForm({
      nama: parent.nama || "",
      no_wa: parent.no_wa || "",
      email: parent.email || "",
      alamat: parent.alamat || "",
      hubungan: parent.hubungan || "ibu",
    });
  }

  async function handleSaveEditParent(e: React.FormEvent) {
    e.preventDefault();
    if (!editParentModal) return;
    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/orangtua/${editParentModal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editParentForm),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", `Data orang tua ${editParentForm.nama} berhasil diperbarui.`);
        setEditParentModal(null);
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal memperbarui data orang tua.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Reset Parent Password
  function handleResetParentPassword(parent: any) {
    setDialogModal({
      title: "Reset Kata Sandi Wali Murid",
      message: `Reset kata sandi akun login untuk ${parent.nama}? Password baru acak akan dibuatkan secara otomatis.`,
      variant: "warning",
      confirmText: "Ya, Reset Password",
      onConfirm: async () => {
        setIsProcessing(true);
        try {
          const res = await authFetch(`/api/orangtua/${parent.id}/reset-password`, {
            method: "POST",
          });
          const json = await res.json();
          if (json.success) {
            setResetPasswordResult(json.data);
            notify("success", `Kata sandi akun ${parent.nama} berhasil direset!`);
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal mereset kata sandi.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        } finally {
          setIsProcessing(false);
        }
      },
    });
  }

  // Handle Create Class
  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    if (!addClassForm.nama || !addClassForm.guru_id) {
      notify("error", "Nama kelas dan tutor pengajar wajib dipilih.");
      return;
    }
    if (!Array.isArray(addClassForm.jadwal_hari) || addClassForm.jadwal_hari.length === 0) {
      notify("error", "Pilih minimal 1 hari pertemuan untuk kelas ini.");
      return;
    }
    if (addClassForm.jam_selesai <= addClassForm.jam_mulai) {
      notify("error", "Jam selesai harus lebih akhir daripada jam mulai.");
      return;
    }
    setIsProcessing(true);
    try {
      const res = await authFetch("/api/kelas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addClassForm),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", `Kelas ${addClassForm.nama} berhasil dibuat!`);
        setShowAddClassModal(false);
        setAddClassForm({
          nama: "",
          program_id: programList[0]?.id || "prg-001",
          guru_id: guruList[0]?.id || "",
          jadwal_hari: ["Senin", "Rabu", "Jumat"],
          jam_mulai: "08:30",
          jam_selesai: "09:30",
          kapasitas: 2,
        });
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal membuat kelas baru.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Edit Class
  function openEditClass(kelas: any) {
    setEditClassModal(kelas);
    setEditClassForm({
      nama: kelas.nama || "",
      program_id: kelas.program_id || "",
      guru_id: kelas.guru_id || "",
      jadwal_hari: Array.isArray(kelas.jadwal_hari) ? kelas.jadwal_hari : ["Senin", "Rabu", "Jumat"],
      jam_mulai: kelas.jam_mulai || "08:30",
      jam_selesai: kelas.jam_selesai || "09:30",
      kapasitas: kelas.kapasitas || 2,
      status: kelas.status || "aktif",
    });
  }

  async function handleSaveEditClass(e: React.FormEvent) {
    e.preventDefault();
    if (!editClassModal) return;
    if (!Array.isArray(editClassForm.jadwal_hari) || editClassForm.jadwal_hari.length === 0) {
      notify("error", "Pilih minimal 1 hari pertemuan untuk kelas ini.");
      return;
    }
    if (editClassForm.jam_selesai <= editClassForm.jam_mulai) {
      notify("error", "Jam selesai harus lebih akhir daripada jam mulai.");
      return;
    }
    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/kelas/${editClassModal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editClassForm),
      });
      const json = await res.json();
      if (res.ok && (json.data || json.message)) {
        notify("success", `Data kelas ${editClassForm.nama} berhasil diperbarui.`);
        setEditClassModal(null);
        loadAdminData();
      } else {
        notify("error", json.error || json.message || "Gagal memperbarui data kelas.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Delete / Deactivate Class
  function handleDeleteClass(id: string, nama: string) {
    setDialogModal({
      title: "Nonaktifkan Rombel Kelas",
      message: `Apakah Anda yakin ingin menonaktifkan rombel kelas ${nama}?`,
      variant: "danger",
      confirmText: "Ya, Nonaktifkan",
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/kelas/${id}`, { method: "DELETE" });
          const json = await res.json();
          if (json.success) {
            notify("success", `Kelas ${nama} berhasil dinonaktifkan.`);
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal menonaktifkan kelas.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        }
      },
    });
  }

  // Handle View Class Students
  async function handleViewClassStudents(kelas: any) {
    setClassStudentsModal({ kelas, students: [], loading: true });
    try {
      const res = await authFetch(`/api/kelas/${kelas.id}/siswa`);
      const json = await res.json();
      if (json.success) {
        setClassStudentsModal({ kelas, students: json.data || [], loading: false });
      } else {
        notify("error", "Gagal memuat daftar siswa di kelas ini.");
        setClassStudentsModal(null);
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
      setClassStudentsModal(null);
    }
  }

  // Handle View Student Detail
  async function handleViewStudentDetail(id: string) {
    setClassStudentsModal(null);
    setStudentDetailModal({ student: null, loading: true });
    try {
      const res = await authFetch(`/api/siswa/${id}`);
      const json = await res.json();
      if (json.success) {
        setStudentDetailModal({ student: json.data, loading: false });
      } else {
        notify("error", json.error || "Gagal memuat rincian data siswa.");
        setStudentDetailModal(null);
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
      setStudentDetailModal(null);
    }
  }

  // Handle View Session Detail (Monitoring KBM)
  async function handleViewSessionDetail(id: string) {
    setSessionDetailModal({ sesi: null, loading: true });
    try {
      const res = await authFetch(`/api/sesi/${id}`);
      const json = await res.json();
      if (json.success) {
        setSessionDetailModal({ sesi: json.data, loading: false });
      } else {
        notify("error", json.error || "Gagal memuat rincian sesi belajar.");
        setSessionDetailModal(null);
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
      setSessionDetailModal(null);
    }
  }

  // Handle Edit Student
  function openEditStudent(siswa: any) {
    setEditStudentModal(siswa);
    setEditStudentForm({
      nama: siswa.nama || "",
      tempat_lahir: siswa.tempat_lahir || "Balikpapan",
      tanggal_lahir: siswa.tanggal_lahir || "",
      jenis_kelamin: siswa.jenis_kelamin || "L",
      level_saat_ini: siswa.level_saat_ini || "pra-membaca",
      kelas_id: siswa.kelas_id || "",
    });
  }

  async function handleSaveEditStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!editStudentModal) return;
    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/siswa/${editStudentModal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editStudentForm),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", `Data siswa ${editStudentForm.nama} berhasil diperbarui.`);
        setEditStudentModal(null);
        if (studentDetailModal && studentDetailModal.student?.id === editStudentModal.id) {
          handleViewStudentDetail(editStudentModal.id);
        }
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal memperbarui data siswa.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Waiting List
  async function handleAssignWaitingList(e: React.FormEvent) {
    e.preventDefault();
    if (!assignWaitingListModal || !selectedClassForWlAssign) return;
    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/waiting-list/${assignWaitingListModal.id}/assign`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kelas_id: selectedClassForWlAssign }),
      });
      const json = await res.json();
      if (json.success) {
        setAssignWaitingListModal(null);
        setSelectedClassForWlAssign("");

        // Show credential modal same as normal acceptance
        setWlAcceptResult({
          nama_anak: json.data.nama || json.data.nama_anak || assignWaitingListModal.pendaftaran?.nama_anak || "-",
          nama_ortu: json.data.orangtua?.nama || json.data.nama_ortu || assignWaitingListModal.pendaftaran?.nama_ortu || "-",
          no_wa_ortu: json.data.orangtua?.no_wa || json.data.no_wa_ortu || assignWaitingListModal.pendaftaran?.no_wa_ortu || "",
          kelas_nama: json.data.kelas?.nama || "",
          akun: json.data.akun_orangtua || null,
        });

        loadAdminData();
      } else {
        notify("error", json.error || "Gagal mengalokasikan antrean.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  function handleDeleteWaitingList(id: string) {
    setDialogModal({
      title: "Hapus Antrean Waiting List",
      message: "Apakah Anda yakin ingin menghapus data antrean waiting list ini?",
      variant: "danger",
      confirmText: "Ya, Hapus Antrean",
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/waiting-list/${id}`, { method: "DELETE" });
          const json = await res.json();
          if (json.success) {
            notify("success", "Antrean berhasil dihapus dari waiting list.");
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal menghapus antrean.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        }
      },
    });
  }

  function handleAddToWaitingList(pendaftaran: any) {
    const targetSlug =
      pendaftaran.rekomendasi_level ||
      (pendaftaran.program_diminati ? PROG_ID_TO_SLUG[pendaftaran.program_diminati] : "") ||
      "pra-membaca";
    const targetProgramId =
      (pendaftaran.rekomendasi_level && SLUG_TO_PROG_ID[pendaftaran.rekomendasi_level]) ||
      pendaftaran.program_diminati ||
      "prg-001";

    const relevantClasses = kelasList.filter(
      (k) => k.status !== "nonaktif" && getKelasLevelSlug(k) === targetSlug
    );
    const hasSeats = relevantClasses.some((k) => (k.siswa_count || 0) < (k.kapasitas || 2));

    setDialogModal({
      title: "Masukkan ke Antrean Waiting List",
      message: hasSeats
        ? `Perhatian: Masih ada rombel kelas level ${targetSlug.replace("-", " ").toUpperCase()} yang memiliki kuota tersedia. Apakah Anda yakin tetap ingin memasukkan ${pendaftaran.nama_anak} ke antrean Waiting List?`
        : `Belum ada kursi tersedia untuk level ${targetSlug.replace("-", " ").toUpperCase()} (penuh 2/2 atau kelas belum dibuka). Masukkan ${pendaftaran.nama_anak} ke antrean Waiting List?`,
      variant: "warning",
      confirmText: "Ya, Masukkan ke Waiting List",
      onConfirm: async () => {
        setIsProcessing(true);
        try {
          const res = await authFetch("/api/waiting-list", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              pendaftaran_id: pendaftaran.id,
              program_id: targetProgramId,
              preferensi_jadwal: Array.isArray(pendaftaran.preferensi_jadwal)
                ? pendaftaran.preferensi_jadwal.join(", ")
                : pendaftaran.preferensi_jadwal || "fleksibel",
              catatan: "Menunggu pembukaan kuota kelas baru",
            }),
          });
          const json = await res.json();
          if (json.success) {
            notify("success", `Pendaftaran ${pendaftaran.nama_anak} berhasil dimasukkan ke waiting list.`);
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal memasukkan ke waiting list.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        } finally {
          setIsProcessing(false);
        }
      },
    });
  }

  // Handle Transfer Class (Pindah Jadwal) — hanya kelas selevel yang aktif & punya kursi
  function openTransferClass(siswa: any) {
    setTransferClassModal(siswa);
    const siswaLevel = String(siswa.level_saat_ini || "").toLowerCase().replace(/\s+/g, "-");
    const available = kelasList.filter(
      (k) =>
        k.status !== "nonaktif" &&
        k.id !== siswa.kelas_id &&
        (k.siswa_count || 0) < (k.kapasitas || 2) &&
        (!siswaLevel || getKelasLevelSlug(k) === siswaLevel)
    );
    setTransferClassForm({
      ke_kelas_id: available[0]?.id || "",
      alasan: "Penyesuaian jadwal orang tua",
      catatan: "",
    });
  }

  async function handleSaveTransferClass(e: React.FormEvent) {
    e.preventDefault();
    if (!transferClassModal || !transferClassForm.ke_kelas_id) {
      notify("error", "Silakan pilih kelas tujuan pemindahan.");
      return;
    }
    setIsProcessing(true);
    try {
      const res = await authFetch("/api/pindah-kelas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siswa_id: transferClassModal.id,
          ke_kelas_id: transferClassForm.ke_kelas_id,
          alasan: transferClassForm.alasan,
          catatan: transferClassForm.catatan,
        }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", json.message || "Siswa berhasil dipindahkan ke kelas baru!");
        setTransferClassModal(null);
        if (studentDetailModal && studentDetailModal.student?.id === transferClassModal.id) {
          handleViewStudentDetail(transferClassModal.id);
        }
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal memproses pemindahan kelas.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle User Account Management
  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!addUserForm.nama || !addUserForm.email || !addUserForm.password) {
      notify("error", "Semua kolom wajib diisi.");
      return;
    }
    setIsProcessing(true);
    try {
      const res = await authFetch("/api/akun", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addUserForm),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", `Akun ${addUserForm.nama} (${addUserForm.role}) berhasil dibuat!`);
        setShowAddUserModal(false);
        setAddUserForm({
          nama: "",
          email: "",
          password: "",
          role: "tutor",
        });
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal membuat akun baru.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  function handleToggleUserActive(user: any) {
    const actionText = user.is_active ? "menonaktifkan" : "mengaktifkan kembali";
    setDialogModal({
      title: "Ubah Status Akun Pengguna",
      message: `Apakah Anda yakin ingin ${actionText} akun ${user.nama}?`,
      variant: user.is_active ? "warning" : "info",
      confirmText: "Ya, Lanjutkan",
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/akun/${user.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_active: !user.is_active }),
          });
          const json = await res.json();
          if (json.success) {
            notify("success", `Status akun ${user.nama} berhasil diperbarui.`);
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal memperbarui status akun.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        }
      },
    });
  }

  function handleUnlockUser(user: any) {
    setDialogModal({
      title: "Buka Kunci Akun (Unlock)",
      message: `Buka kunci akun (unlock) untuk ${user.nama} agar dapat login kembali?`,
      variant: "info",
      confirmText: "Ya, Buka Kunci",
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/akun/${user.id}/unlock`, {
            method: "POST",
          });
          const json = await res.json();
          if (json.success) {
            notify("success", `Akun ${user.nama} berhasil dibuka kuncinya!`);
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal membuka kunci akun.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        }
      },
    });
  }

  function handleResetUserPassword(user: any) {
    setDialogModal({
      title: "Reset Kata Sandi Pengguna",
      message: `Reset kata sandi akun login untuk ${user.nama}? Password baru acak akan dibuatkan.`,
      variant: "warning",
      confirmText: "Ya, Reset Password",
      onConfirm: async () => {
        setIsProcessing(true);
        try {
          const res = await authFetch(`/api/akun/${user.id}/reset-password`, {
            method: "POST",
          });
          const json = await res.json();
          if (json.success) {
            setResetUserPasswordResult(json.data);
            notify("success", `Kata sandi akun ${user.nama} berhasil direset!`);
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal mereset kata sandi.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        } finally {
          setIsProcessing(false);
        }
      },
    });
  }

  // Handle Approve Assessment Level (buka modal persetujuan dengan opsi pindah kelas sesuai level baru)
  function handleApproveAssessment(id: string) {
    const asm = asesmenList.find((a) => a.id === id);
    if (!asm) return;
    const keLevel = String(asm.ke_level || "").toLowerCase();
    const eligibleNextClasses =
      keLevel === "lulus"
        ? []
        : kelasList.filter(
            (k) =>
              k.status !== "nonaktif" &&
              getKelasLevelSlug(k) === keLevel &&
              (k.siswa_count || 0) < (k.kapasitas || 2)
          );
    const currentGuruId = asm.guru_id || asm.guru?.id;
    const preferred =
      eligibleNextClasses.find((k) => k.guru_id === currentGuruId) ||
      eligibleNextClasses[0];
    setApproveAsesmenModal(asm);
    setApproveAsesmenKelasId(preferred?.id || "");
    setApproveAsesmenCatatan("");
  }

  async function handleConfirmApproveAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!approveAsesmenModal) return;
    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/asesmen/${approveAsesmenModal.id}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ke_kelas_id: approveAsesmenKelasId || undefined,
          catatan: approveAsesmenCatatan.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", json.message || "Kenaikan level berhasil disetujui!");
        setApproveAsesmenModal(null);
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal menyetujui kenaikan level.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Reject Assessment Level
  function handleRejectAssessment(id: string) {
    setDialogInputValue("");
    setDialogModal({
      title: "Tolak Pengajuan Kenaikan Level",
      message: "Masukkan alasan penolakan / catatan penguatan untuk tutor penguji:",
      variant: "danger",
      confirmText: "Tolak Pengajuan",
      inputLabel: "Catatan Penolakan / Penguatan",
      inputPlaceholder: "Misal: Perlu pemantapan membaca suku kata tertutup terlebih dahulu...",
      onConfirm: async (alasan) => {
        try {
          const res = await authFetch(`/api/asesmen/${id}/reject`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ alasan: alasan || "Belum memenuhi kriteria kelulusan" }),
          });
          const json = await res.json();
          if (json.success) {
            notify("success", "Pengajuan asesmen ditolak dan notifikasi dikirim ke Tutor.");
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal menolak pengajuan asesmen.");
          }
        } catch {
          notify("error", "Terjadi kesalahan server.");
        }
      },
    });
  }

  // Handle Assign Substitute Tutor
  async function handleAssignSubstitute(e: React.FormEvent) {
    e.preventDefault();
    if (!substituteModalSesi || !selectedPenggantiId) return;

    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/sesi/${substituteModalSesi.id}/pengganti`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guru_pengganti_id: selectedPenggantiId }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", "Guru pengganti berhasil ditugaskan.");
        setSubstituteModalSesi(null);
        setSelectedPenggantiId("");
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal menugaskan guru pengganti.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Cancel Session
  async function handleCancelSession(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelModalSesi || !alasanBatalSesi) return;

    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/sesi/${cancelModalSesi.id}/batalkan`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alasan_batal: alasanBatalSesi }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", "Sesi belajar berhasil dibatalkan.");
        setCancelModalSesi(null);
        setAlasanBatalSesi("");
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal membatalkan sesi.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Save Settings
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setIsProcessing(true);
    try {
      const res = await authFetch("/api/pengaturan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsMap),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", "Pengaturan bimbel berhasil disimpan!");
      } else {
        notify("error", json.error || "Gagal menyimpan pengaturan.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Create FAQ
  async function handleCreateFaq(e: React.FormEvent) {
    e.preventDefault();
    if (!newFaqForm.pertanyaan || !newFaqForm.jawaban) return;

    setIsProcessing(true);
    try {
      const res = await authFetch("/api/faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newFaqForm),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", "FAQ baru berhasil ditambahkan!");
        setNewFaqForm({ pertanyaan: "", jawaban: "" });
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal menambah FAQ.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Toggle FAQ Aktif
  async function handleToggleFaq(id: string, currentAktif: boolean) {
    try {
      const res = await authFetch(`/api/faq/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_aktif: !currentAktif }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", `Status tampil FAQ diperbarui.`);
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal memperbarui status FAQ.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    }
  }

  // Handle Update FAQ
  async function handleUpdateFaq(id: string, pertanyaan: string, jawaban: string) {
    if (!pertanyaan.trim() || !jawaban.trim()) return;
    setIsProcessing(true);
    try {
      const res = await authFetch(`/api/faq/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pertanyaan: pertanyaan.trim(), jawaban: jawaban.trim() }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", "FAQ berhasil diperbarui!");
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal memperbarui FAQ.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Delete FAQ
  function handleDeleteFaq(id: string) {
    setDialogModal({
      title: "Hapus Item FAQ",
      message: "Apakah Anda yakin ingin menghapus pertanyaan FAQ ini?",
      variant: "danger",
      confirmText: "Ya, Hapus FAQ",
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/faq/${id}`, { method: "DELETE" });
          const json = await res.json();
          if (json.success) {
            notify("success", "FAQ berhasil dihapus.");
            loadAdminData();
          }
        } catch {
          notify("error", "Gagal menghapus FAQ.");
        }
      },
    });
  }

  // Handle Create Testimoni
  async function handleCreateTestimoni(e: React.FormEvent) {
    e.preventDefault();
    if (!newTestiForm.nama_ortu || !newTestiForm.ulasan) return;

    setIsProcessing(true);
    try {
      const res = await authFetch("/api/testimoni", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTestiForm),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", "Testimoni berhasil disimpan!");
        setNewTestiForm({
          nama_ortu: "",
          nama_anak: "",
          usia_anak: "5 tahun",
          ulasan: "",
          rating: 5,
          program: "Membaca AHE",
        });
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal menyimpan testimoni.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Toggle Testimoni Tampil
  async function handleToggleTestimoni(id: string, current: boolean) {
    try {
      const res = await authFetch(`/api/testimoni/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_tampil: !current }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", `Status tampil diperbarui.`);
        loadAdminData();
      }
    } catch {
      notify("error", "Gagal memperbarui testimoni.");
    }
  }

  // Handle Delete Testimoni
  function handleDeleteTestimoni(id: string) {
    setDialogModal({
      title: "Hapus Testimoni",
      message: "Apakah Anda yakin ingin menghapus testimoni ini secara permanen?",
      variant: "danger",
      confirmText: "Ya, Hapus Testimoni",
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/testimoni/${id}`, { method: "DELETE" });
          const json = await res.json();
          if (json.success) {
            notify("success", "Testimoni berhasil dihapus.");
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal menghapus testimoni.");
          }
        } catch {
          notify("error", "Terjadi kesalahan jaringan.");
        }
      },
    });
  }

  // Handle Create Galeri
  async function handleCreateGaleri(e: React.FormEvent) {
    e.preventDefault();
    setIsProcessing(true);
    try {
      let finalImageUrl = newGaleriForm.image_url;

      // Jika user memilih file dari perangkat
      if (selectedGaleriFile) {
        const formData = new FormData();
        formData.append("file", selectedGaleriFile);
        const upRes = await authFetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const upJson = await upRes.json();
        if (!upJson.success) {
          notify("error", upJson.error || "Gagal mengunggah foto dari perangkat.");
          setIsProcessing(false);
          return;
        }
        finalImageUrl = upJson.url;
      }

      if (!finalImageUrl) {
        notify("error", "Pilih file foto dari perangkat atau isi URL gambar.");
        setIsProcessing(false);
        return;
      }

      const res = await authFetch("/api/galeri", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newGaleriForm,
          image_url: finalImageUrl,
        }),
      });
      const json = await res.json();
      if (json.success) {
        notify("success", "Foto berhasil ditambahkan ke galeri!");
        setNewGaleriForm({
          image_url: "",
          caption: "",
          kategori: "Belajar",
        });
        setSelectedGaleriFile(null);
        loadAdminData();
      } else {
        notify("error", json.error || "Gagal menyimpan foto galeri.");
      }
    } catch {
      notify("error", "Terjadi kesalahan server saat menyimpan galeri.");
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle Delete Galeri
  function handleDeleteGaleri(id: string) {
    setDialogModal({
      title: "Hapus Foto Galeri",
      message: "Apakah Anda yakin ingin menghapus foto ini dari galeri?",
      variant: "danger",
      confirmText: "Ya, Hapus Foto",
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/galeri/${id}`, { method: "DELETE" });
          const json = await res.json();
          if (json.success) {
            notify("success", "Foto berhasil dihapus dari galeri.");
            loadAdminData();
          } else {
            notify("error", json.error || "Gagal menghapus foto galeri.");
          }
        } catch {
          notify("error", "Terjadi kesalahan jaringan.");
        }
      },
    });
  }

  // Filtered lists
  const filteredStudents = siswaList.filter((s) => {
    const matchSearch =
      s.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.orangtua?.nama && s.orangtua.nama.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchLevel = filterLevel === "all" || s.level_saat_ini === filterLevel;
    return matchSearch && matchLevel;
  });

  const filteredOrangtua = orangtuaList.filter((o) => {
    const children = Array.isArray(o.siswa) ? o.siswa : (Array.isArray(o.anak) ? o.anak : []);
    return (
      (o.nama || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.no_wa || "").includes(searchQuery) ||
      children.some((a: any) => (a.nama || "").toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  const filteredSesi = sesiList.filter((s) => {
    if (filterSesiKelas === "all") return true;
    return s.kelas_id === filterSesiKelas;
  });

  return (
    <div className="flex min-h-screen bg-slate-50/50">
      {/* Sidebar Navigation */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
        pendingPendaftaranCount={
          stats?.kpi?.pendaftaranMenunggu ||
          pendaftaranList.filter((p) => p.status === "menunggu").length
        }
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader
          title={
            activeTab === "dashboard"
              ? "Ringkasan Operasional Bimbel"
              : activeTab === "pendaftaran"
              ? "Verifikasi Pendaftaran & Waiting List"
              : activeTab === "siswa"
              ? "Kelola Data Siswa & Perkembangan"
              : activeTab === "orangtua"
              ? "Kelola Data Wali Murid & Akun"
              : activeTab === "guru"
              ? "Kelola Tutor & Guru Pengajar"
              : activeTab === "kelas"
              ? "Alokasi Program & Kelas Belajar"
              : activeTab === "monitoring"
              ? "Monitoring KBM & Presensi Sesi"
              : activeTab === "kenaikan-level"
              ? "Asesmen & Kenaikan Jenjang Membaca"
              : activeTab === "laporan"
              ? "Laporan Hasil Belajar & Sertifikat"
              : "Pengaturan Profil & CMS Website"
          }
          subtitle="Panel Administrasi Resmi AHE Karang Joang"
          userName="Administrator"
          userRole="admin"
          showSidebarToggle={true}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />

        {/* Feedback Alert Toast — fixed z-[100] agar selalu tampil jelas di atas semua popup/modal */}
        {feedback && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-xl animate-in fade-in slide-in-from-top-2">
            <div
              role="alert"
              className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 shadow-xl border ${
                feedback.type === "success"
                  ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                  : "bg-rose-50 text-rose-900 border-rose-300"
              }`}
            >
              <span className="leading-relaxed">{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-xs font-bold underline cursor-pointer shrink-0 px-2 py-0.5 rounded-lg hover:bg-black/5"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-xs font-medium">Memuat data administrasi AHE...</p>
            </div>
          ) : (
            <>
              {/* ============================================================== */}
              {/* TAB 1: DASHBOARD OVERVIEW                                      */}
              {/* ============================================================== */}
              {activeTab === "dashboard" && stats && (
                <DashboardTab
                  stats={stats}
                  pendaftaranList={pendaftaranList}
                  kelasList={kelasList}
                  asesmenList={asesmenList}
                  siswaList={siswaList}
                  logList={logList}
                  onTabChange={handleTabChange}
                  onNavigateToLog={() => {
                    setPengaturanSubtab("log");
                    handleTabChange("pengaturan");
                  }}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 2: PENDAFTARAN (PPDB)                                      */}
              {/* ============================================================== */}
              {activeTab === "pendaftaran" && (
                <PendaftaranTab
                  pendaftaranList={pendaftaranList}
                  waitingList={waitingList}
                  kelasList={kelasList}
                  pendaftaranSubtab={pendaftaranSubtab}
                  setPendaftaranSubtab={setPendaftaranSubtab}
                  onOpenAcceptModal={(p) => {
                    setAcceptModalReg(p);
                    const initialLevel =
                      p.rekomendasi_level ||
                      (p.program_diminati ? PROG_ID_TO_SLUG[p.program_diminati] : undefined) ||
                      "pra-membaca";
                    setSelectedLevelForAccept(initialLevel);

                    const matchingAvailable = kelasList.filter(
                      (k) =>
                        getKelasLevelSlug(k) === initialLevel &&
                        (k.siswa_count ?? 0) < (k.kapasitas || 2) &&
                        k.status !== "nonaktif"
                    );
                    const bestClass =
                      (p.kelas_pilihan_id
                        ? matchingAvailable.find((k) => k.id === p.kelas_pilihan_id)
                        : undefined) ||
                      matchingAvailable.find((k) => matchesTimePref(k.jam_mulai, p.preferensi_jadwal, k.nama)) ||
                      matchingAvailable[0];
                    setSelectedClassIdForAccept(bestClass?.id || "");
                  }}
                  onOpenScheduleTrialModal={(p) => {
                    setTrialScheduleResult(null);
                    setScheduleTrialModalReg(p);
                    const parts = String(p.jam_trial || "").split("-").map((s) => s.trim());
                    const parsedMulai = /^\d{2}:\d{2}$/.test(parts[0] || "") ? parts[0] : "09:00";
                    const parsedSelesai = /^\d{2}:\d{2}$/.test(parts[1] || "") ? parts[1] : "10:00";
                    const targetSlug = p.program_diminati ? PROG_ID_TO_SLUG[p.program_diminati] || "" : "";
                    const activeGurus = guruList.filter((g) => g.is_active !== false);
                    const specialistGurus = activeGurus.filter((g) => isTutorSpecialist(g, targetSlug));
                    const existingIsSpecialist =
                      p.guru_trial_id && specialistGurus.some((g) => g.id === p.guru_trial_id);
                    const defaultGuruId = existingIsSpecialist
                      ? p.guru_trial_id
                      : specialistGurus[0]?.id || p.guru_trial_id || activeGurus[0]?.id || "";
                    setTrialScheduleForm({
                      tanggal_trial: p.tanggal_trial
                        ? String(p.tanggal_trial).slice(0, 10)
                        : new Date().toISOString().slice(0, 10),
                      jam_mulai: parsedMulai,
                      jam_selesai: parsedSelesai,
                      guru_trial_id: defaultGuruId,
                      catatan_admin: p.catatan_admin || "",
                    });
                  }}
                  onOpenObserveTrialModal={(p) => {
                    setObserveTrialModalReg(p);
                    const progMap: Record<string, string> = {
                      "prg-001": "pra-membaca",
                      "prg-002": "level-1",
                      "prg-003": "level-2",
                      "prg-004": "level-3",
                      "prg-005": "lanjutan",
                    };
                    setTrialObserveForm({
                      status_trial: p.status_trial === "tidak_hadir" ? "tidak_hadir" : "selesai",
                      rekomendasi_level:
                        p.rekomendasi_level ||
                        (p.program_diminati ? progMap[p.program_diminati] : undefined) ||
                        "pra-membaca",
                      hasil_observasi_trial: p.hasil_observasi_trial || "",
                    });
                  }}
                  onAddToWaitingList={handleAddToWaitingList}
                  onRejectRegistration={handleRejectRegistration}
                  onOpenAssignWaitingListModal={(w) => {
                    setAssignWaitingListModal(w);
                    const targetSlug = (w.program as any)?.kode || ((w as any).program_id ? PROG_ID_TO_SLUG[(w as any).program_id] : "");
                    const available = kelasList.find(
                      (k) =>
                        (!targetSlug || getKelasLevelSlug(k) === targetSlug) &&
                        (k.siswa_count ?? 0) < (k.kapasitas || 2) &&
                        k.status !== "nonaktif"
                    );
                    setSelectedClassForWlAssign(available?.id || "");
                  }}
                  onDeleteWaitingList={handleDeleteWaitingList}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 3: DATA SISWA                                              */}
              {/* ============================================================== */}
              {activeTab === "siswa" && (
                <SiswaTab
                  filteredStudents={filteredStudents}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  filterLevel={filterLevel}
                  setFilterLevel={setFilterLevel}
                  onOpenAddStudentModal={() => setShowAddStudentModal(true)}
                  onViewStudentDetail={handleViewStudentDetail}
                  onOpenEditStudent={openEditStudent}
                  onOpenStatusModal={(s) => {
                    setStatusModalStudent(s);
                    setNewStudentStatus(s.status);
                  }}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 4: DATA ORANG TUA (WALI MURID)                             */}
              {/* ============================================================== */}
              {activeTab === "orangtua" && (
                <OrangtuaTab
                  filteredOrangtua={filteredOrangtua}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  onOpenEditParent={openEditParent}
                  onResetParentPassword={handleResetParentPassword}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 5: TUTOR & GURU                                            */}
              {/* ============================================================== */}
              {activeTab === "guru" && (
                <GuruTab
                  guruList={guruList}
                  onOpenAddTeacherModal={() => setShowAddTeacherModal(true)}
                  onOpenEditTeacher={openEditTeacher}
                  onDeleteTeacher={handleDeleteTeacher}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 6: PROGRAM & KELAS                                         */}
              {/* ============================================================== */}
              {activeTab === "kelas" && (
                <KelasTab
                  kelasList={kelasList}
                  onOpenAddClassModal={() => {
                    setAddClassForm({
                      nama: "",
                      program_id: programList[0]?.id || "prg-001",
                      guru_id: guruList[0]?.id || "",
                      jadwal_hari: ["Senin", "Rabu", "Jumat"],
                      jam_mulai: "08:30",
                      jam_selesai: "09:30",
                      kapasitas: 2,
                    });
                    setShowAddClassModal(true);
                  }}
                  onViewClassStudents={handleViewClassStudents}
                  onOpenEditClass={openEditClass}
                  onDeleteClass={handleDeleteClass}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 7: MONITORING KBM & ABSENSI                                */}
              {/* ============================================================== */}
              {activeTab === "monitoring" && (
                <MonitoringTab
                  filteredSesi={filteredSesi}
                  kelasList={kelasList}
                  filterSesiKelas={filterSesiKelas}
                  setFilterSesiKelas={setFilterSesiKelas}
                  onViewSessionDetail={handleViewSessionDetail}
                  onOpenSubstituteModal={(s) => {
                    setSubstituteModalSesi(s);
                    const mainGuruId = (s as any).guru_id || (s as any).guru?.id;
                    const firstSub = guruList.find((g) => g.is_active !== false && g.id !== mainGuruId);
                    setSelectedPenggantiId(firstSub?.id || "");
                  }}
                  onOpenCancelModal={(s) => {
                    setCancelModalSesi(s);
                    setAlasanBatalSesi("");
                  }}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 8: KENAIKAN LEVEL                                          */}
              {/* ============================================================== */}
              {activeTab === "kenaikan-level" && (
                <KenaikanLevelTab
                  asesmenList={asesmenList}
                  onApproveAssessment={handleApproveAssessment}
                  onRejectAssessment={handleRejectAssessment}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 9: LAPORAN & CETAK DOKUMEN                                 */}
              {/* ============================================================== */}
              {activeTab === "laporan" && (
                <LaporanTab
                  filteredStudents={filteredStudents}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                />
              )}

              {/* ============================================================== */}
              {/* TAB 10: PENGATURAN & CMS                                       */}
              {/* ============================================================== */}
              {activeTab === "pengaturan" && (
                <PengaturanTab
                  pengaturanSubtab={pengaturanSubtab}
                  setPengaturanSubtab={setPengaturanSubtab}
                  settingsMap={settingsMap}
                  setSettingsMap={setSettingsMap}
                  handleSaveSettings={handleSaveSettings}
                  isProcessing={isProcessing}
                  akunList={akunList}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  filterAkunRole={filterAkunRole}
                  setFilterAkunRole={setFilterAkunRole}
                  filterAkunStatus={filterAkunStatus}
                  setFilterAkunStatus={setFilterAkunStatus}
                  onOpenAddUserModal={() => {
                    setAddUserForm({
                      nama: "",
                      email: "",
                      password: "",
                      role: "tutor",
                    });
                    setShowAddUserModal(true);
                  }}
                  handleUnlockUser={handleUnlockUser}
                  handleResetUserPassword={handleResetUserPassword}
                  handleToggleUserActive={handleToggleUserActive}
                  galeriList={galeriList}
                  newGaleriForm={newGaleriForm}
                  setNewGaleriForm={setNewGaleriForm}
                  selectedGaleriFile={selectedGaleriFile}
                  setSelectedGaleriFile={setSelectedGaleriFile}
                  handleCreateGaleri={handleCreateGaleri}
                  handleDeleteGaleri={handleDeleteGaleri}
                  faqList={faqList}
                  newFaqForm={newFaqForm}
                  setNewFaqForm={setNewFaqForm}
                  handleCreateFaq={handleCreateFaq}
                  handleToggleFaq={handleToggleFaq}
                  handleUpdateFaq={handleUpdateFaq}
                  handleDeleteFaq={handleDeleteFaq}
                  testimoniList={testimoniList}
                  newTestiForm={newTestiForm}
                  setNewTestiForm={setNewTestiForm}
                  handleCreateTestimoni={handleCreateTestimoni}
                  handleToggleTestimoni={handleToggleTestimoni}
                  handleDeleteTestimoni={handleDeleteTestimoni}
                  logList={logList}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal: Terima Pendaftaran & Buat Akun */}
      {acceptModalReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            {acceptResult ? (
              <div className="text-center py-4 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Pendaftaran Resmi Diterima!
                </h3>
                <p className="text-xs text-slate-600">
                  {acceptResult.akun_dibuat?.is_new_user === false
                    ? "Siswa telah aktif dan terhubung ke akun portal orang tua yang sudah terdaftar sebelumnya:"
                    : "Siswa telah aktif dan akun orang tua baru telah otomatis dibuat. Kredensial dapat diberikan kepada wali murid:"}
                </p>

                {acceptResult.akun_dibuat && (
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left text-xs font-mono space-y-1">
                    <div>
                      <strong>Email / Username:</strong> {acceptResult.akun_dibuat.email}
                    </div>
                    <div>
                      <strong>Password Awal:</strong> {acceptResult.akun_dibuat.password_default}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  {acceptResult.akun_dibuat && (acceptModalReg.no_wa_ortu || acceptModalReg.no_wa) && (
                    <a
                      href={`https://wa.me/${String(acceptModalReg.no_wa_ortu || acceptModalReg.no_wa || "").replace(/[^0-9]/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(
                        `Assalamu'alaikum Bapak/Ibu ${acceptModalReg.nama_ortu}, selamat! Pendaftaran ananda ${acceptModalReg.nama_anak} di AHE Karang Joang telah resmi diterima.\n\nAkses Portal Orang Tua:\nLink: ${typeof window !== "undefined" ? window.location.origin : ""}/login\nEmail: ${acceptResult.akun_dibuat.email}\nPassword: ${acceptResult.akun_dibuat.password_default}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs text-center"
                    >
                      Kirim via WhatsApp
                    </a>
                  )}
                  <button
                    onClick={() => {
                      setAcceptModalReg(null);
                      setAcceptResult(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApproveRegistration} className="space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  {acceptModalReg.tipe_pendaftaran === "trial"
                    ? "Konversi Peserta Trial ke Siswa Reguler"
                    : "Terima Pendaftaran Siswa"}
                </h3>
                <p className="text-xs text-slate-500">
                  Pilih level awal dan kelompok kelas untuk:{" "}
                  <strong>{acceptModalReg.nama_anak}</strong>
                </p>
                <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-100 text-xs text-purple-900 space-y-1">
                  <div>
                    Program Diminati Saat Daftar:{" "}
                    <strong>
                      {acceptModalReg.program_nama ||
                        acceptModalReg.program?.nama ||
                        acceptModalReg.program_diminati ||
                        "-"}
                    </strong>
                    {acceptModalReg.preferensi_jadwal && (
                      <span className="ml-1.5 text-[10px] font-bold uppercase bg-white/80 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded-md">
                        Preferensi: {Array.isArray(acceptModalReg.preferensi_jadwal) ? acceptModalReg.preferensi_jadwal.join(", ") : acceptModalReg.preferensi_jadwal}
                      </span>
                    )}
                  </div>
                  {acceptModalReg.catatan_khusus && (
                    <div className="text-[11px] text-slate-700">
                      <strong>Pengalaman Awal:</strong> {acceptModalReg.catatan_khusus}
                    </div>
                  )}
                  {acceptModalReg.rekomendasi_level && (
                    <div className="text-teal-800">
                      Rekomendasi Hasil Observasi Trial:{" "}
                      <strong className="uppercase">{acceptModalReg.rekomendasi_level}</strong>
                    </div>
                  )}
                  {acceptModalReg.hasil_observasi_trial && (
                    <div className="text-[11px] text-slate-700 italic">
                      &ldquo;{acceptModalReg.hasil_observasi_trial}&rdquo;
                    </div>
                  )}
                </div>

                {(() => {
                  const classesForLevel = kelasList.filter(
                    (k) => getKelasLevelSlug(k) === selectedLevelForAccept
                  );
                  const availableForLevel = classesForLevel.filter(
                    (k) =>
                      (k.siswa_count ?? (Array.isArray(k.siswa) ? k.siswa.length : 0)) < (k.kapasitas || 2) &&
                      k.status !== "nonaktif"
                  );

                  return (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Penempatan Level Awal
                        </label>
                        <select
                          value={selectedLevelForAccept}
                          onChange={(e) => {
                            const newLvl = e.target.value;
                            setSelectedLevelForAccept(newLvl);
                            const avail = kelasList.filter(
                              (k) =>
                                getKelasLevelSlug(k) === newLvl &&
                                (k.siswa_count ?? 0) < (k.kapasitas || 2) &&
                                k.status !== "nonaktif"
                            );
                            const best =
                              (acceptModalReg.kelas_pilihan_id
                                ? avail.find((k) => k.id === acceptModalReg.kelas_pilihan_id)
                                : undefined) ||
                              avail.find((k) =>
                                matchesTimePref(k.jam_mulai, acceptModalReg.preferensi_jadwal, k.nama)
                              ) ||
                              avail[0];
                            setSelectedClassIdForAccept(best?.id || "");
                          }}
                          className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                        >
                          <option value="pra-membaca">Pra Membaca</option>
                          <option value="level-1">Level 1</option>
                          <option value="level-2">Level 2</option>
                          <option value="level-3">Level 3</option>
                          <option value="lanjutan">Lanjutan</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Pilih Kelas Belajar (Khusus Level {selectedLevelForAccept.replace("-", " ").toUpperCase()})
                        </label>
                        {availableForLevel.length > 0 ? (
                          <select
                            required
                            value={selectedClassIdForAccept}
                            onChange={(e) => setSelectedClassIdForAccept(e.target.value)}
                            className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          >
                            {classesForLevel.map((k) => {
                              const terisi = k.siswa_count ?? (Array.isArray(k.siswa) ? k.siswa.length : 0);
                              const kap = k.kapasitas || 2;
                              const tutorNama = k.guru_nama || k.guru?.nama || "-";
                              const isTimeMatch = matchesTimePref(k.jam_mulai, acceptModalReg.preferensi_jadwal, k.nama);
                              const isDisabled = terisi >= kap || k.status === "nonaktif";
                              return (
                                <option key={k.id} value={k.id} disabled={isDisabled}>
                                  {isTimeMatch && !isDisabled ? "★ " : ""}{k.nama} ({terisi}/{kap} Siswa)
                                  {k.status === "nonaktif" ? " [NONAKTIF]" : terisi >= kap ? " [PENUH]" : ""} &bull; Tutor: {tutorNama}
                                  {isTimeMatch && !isDisabled ? " (Cocok Waktu)" : ""}
                                </option>
                              );
                            })}
                          </select>
                        ) : (
                          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2.5">
                            <p className="leading-relaxed">
                              Belum ada kelas tersedia (atau semua penuh 2/2) untuk level{" "}
                              <strong className="uppercase">{selectedLevelForAccept.replace("-", " ")}</strong>.
                              Anak tidak dapat dimasukkan ke kelas level lain agar kurikulum tetap sesuai.
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const progId = SLUG_TO_PROG_ID[selectedLevelForAccept] || "prg-001";
                                  const specialist = guruList.find(
                                    (g) => g.is_active !== false && isTutorSpecialist(g, selectedLevelForAccept)
                                  );
                                  setAcceptModalReg(null);
                                  setAddClassForm({
                                    ...addClassForm,
                                    program_id: progId,
                                    guru_id: specialist?.id || addClassForm.guru_id,
                                  });
                                  handleTabChange("kelas");
                                  setShowAddClassModal(true);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] cursor-pointer"
                              >
                                + Buat Kelas {selectedLevelForAccept.replace("-", " ").toUpperCase()}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const target = acceptModalReg;
                                  setAcceptModalReg(null);
                                  handleAddToWaitingList(target);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer"
                              >
                                Masukkan ke Waiting List
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setAcceptModalReg(null)}
                          className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={isProcessing || !selectedClassIdForAccept || availableForLevel.length === 0}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm cursor-pointer"
                        >
                          {isProcessing ? "Memproses..." : "Konfirmasi Terima & Buat Akun"}
                        </button>
                      </div>
                    </>
                  );
                })()}
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal: Jadwalkan Sesi Kelas Trial */}
      {scheduleTrialModalReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            {trialScheduleResult ? (
              <div className="text-center py-2 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-violet-100 text-violet-700 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Jadwal Trial & Akun Portal Siap!
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Sesi trial <strong>{trialScheduleResult.nama_anak}</strong> dijadwalkan pada{" "}
                    <strong>{trialScheduleResult.tanggal_trial}</strong> pukul{" "}
                    <strong>{trialScheduleResult.jam_trial} WITA</strong> bersama{" "}
                    <strong>{trialScheduleResult.guru_nama}</strong>.
                  </p>
                </div>

                {trialScheduleResult.akun_dibuat && (
                  <div className="bg-violet-50/70 p-4 rounded-2xl border border-violet-200 text-left text-xs font-mono space-y-1">
                    <div className="font-sans text-[10px] font-bold uppercase text-violet-700 mb-1">
                      Akun Portal Wali Murid (Status: Kelas Trial)
                    </div>
                    <div>
                      <strong>Email:</strong> {trialScheduleResult.akun_dibuat.email}
                    </div>
                    <div>
                      <strong>Password:</strong> {trialScheduleResult.akun_dibuat.password_default}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {trialScheduleResult.no_wa && trialScheduleResult.akun_dibuat && (
                    <a
                      href={`https://wa.me/${trialScheduleResult.no_wa.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                        `Halo Bapak/Ibu ${trialScheduleResult.nama_ortu}, jadwal Kelas Trial Gratis untuk ananda ${trialScheduleResult.nama_anak} di AHE Karang Joang telah ditetapkan:\n\nTanggal: ${trialScheduleResult.tanggal_trial}\nJam: ${trialScheduleResult.jam_trial} WITA\nTutor: ${trialScheduleResult.guru_nama}\n\nAnda juga dapat memantau jadwal & hasil observasi trial melalui Portal Orang Tua:\nLink: ${typeof window !== "undefined" ? window.location.origin : ""}/login\nEmail: ${trialScheduleResult.akun_dibuat.email}\nPassword: ${trialScheduleResult.akun_dibuat.password_default}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Kirim Jadwal & Akun via WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setTrialScheduleResult(null);
                      setScheduleTrialModalReg(null);
                    }}
                    className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
            <form onSubmit={handleScheduleTrial} className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Jadwalkan Sesi Kelas Trial</h3>
              <p className="text-xs text-slate-500">
                Atur 1x sesi coba gratis & asesmen awal untuk{" "}
                <strong>{scheduleTrialModalReg.nama_anak}</strong> ({scheduleTrialModalReg.no_registrasi}).
                Akun portal wali murid (<strong>Status: Trial</strong>) akan otomatis disiapkan tanpa memakan kuota kelas reguler 1:2.
              </p>

              {(scheduleTrialModalReg.catatan_khusus || scheduleTrialModalReg.preferensi_jadwal) && (
                <div className="p-2.5 rounded-xl bg-violet-50/70 border border-violet-100 text-[11px] text-violet-950 space-y-0.5">
                  <div>
                    <strong>Program Diminati:</strong>{" "}
                    {scheduleTrialModalReg.program_nama || scheduleTrialModalReg.program_diminati || "-"}
                    {scheduleTrialModalReg.preferensi_jadwal && (
                      <>
                        {" "}
                        &bull; <strong>Waktu:</strong>{" "}
                        <span className="capitalize">
                          {Array.isArray(scheduleTrialModalReg.preferensi_jadwal)
                            ? scheduleTrialModalReg.preferensi_jadwal.join(", ")
                            : scheduleTrialModalReg.preferensi_jadwal}
                        </span>
                      </>
                    )}
                  </div>
                  {scheduleTrialModalReg.catatan_khusus && (
                    <div className="text-slate-700">{scheduleTrialModalReg.catatan_khusus}</div>
                  )}
                </div>
              )}

              {(() => {
                const targetSlug = scheduleTrialModalReg.program_diminati
                  ? PROG_ID_TO_SLUG[scheduleTrialModalReg.program_diminati] || ""
                  : "";
                const activeGurus = guruList.filter((g) => g.is_active !== false);
                // Tampilkan seluruh tutor aktif dengan tutor spesialis di urutan teratas agar Admin tidak terkunci bila spesialis sedang penuh
                const displayGurus = [...activeGurus].sort(
                  (a, b) => Number(isTutorSpecialist(b, targetSlug)) - Number(isTutorSpecialist(a, targetSlug))
                );
                const effectiveGuruId = displayGurus.some((g) => g.id === trialScheduleForm.guru_trial_id)
                  ? trialScheduleForm.guru_trial_id
                  : "";

                const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
                const pickedDay = trialScheduleForm.tanggal_trial
                  ? dayNames[new Date(`${trialScheduleForm.tanggal_trial}T00:00:00`).getDay()]
                  : null;

                const tutorClassesToday = effectiveGuruId
                  ? kelasList.filter(
                      (k) =>
                        k.guru_id === effectiveGuruId &&
                        k.status !== "nonaktif" &&
                        (!pickedDay || (Array.isArray(k.jadwal_hari) && k.jadwal_hari.includes(pickedDay)))
                    )
                  : [];

                // Sesi trial lain di tanggal sama milik tutor ini
                const otherTrialIntervals: { start: string; end: string; reason: string }[] = [];
                if (effectiveGuruId && trialScheduleForm.tanggal_trial) {
                  pendaftaranList.forEach((p) => {
                    if (
                      p.id !== scheduleTrialModalReg.id &&
                      p.tipe_pendaftaran === "trial" &&
                      p.status === "diproses" &&
                      p.status_trial === "terjadwal" &&
                      p.guru_trial_id === effectiveGuruId &&
                      String(p.tanggal_trial || "").slice(0, 10) === trialScheduleForm.tanggal_trial &&
                      p.jam_trial
                    ) {
                      const parts = String(p.jam_trial).split("-").map((x) => x.trim());
                      if (parts.length >= 2) {
                        otherTrialIntervals.push({
                          start: parts[0].slice(0, 5),
                          end: parts[1].slice(0, 5),
                          reason: `sesi trial lain (${parts[0].slice(0, 5)}–${parts[1].slice(0, 5)} WITA)`,
                        });
                      }
                    }
                  });
                }

                // Kelas level sama & masih ada slot & tidak bentrok trial lain -> boleh dipakai sit-in trial
                const recommendedSlots = tutorClassesToday.filter((k) => {
                  const terisi = k.siswa_count ?? (Array.isArray(k.siswa) ? k.siswa.length : 0);
                  const kap = k.kapasitas || 2;
                  const s = (k.jam_mulai || "08:00").slice(0, 5);
                  const e = (k.jam_selesai || "09:00").slice(0, 5);
                  const overlapsOtherTrial = otherTrialIntervals.some((ot) => s < ot.end && e > ot.start);
                  return getKelasLevelSlug(k) === targetSlug && terisi < kap && !overlapsOtherTrial;
                });

                // Interval sibuk tutor = kelas beda level / penuh + sesi trial lain di tanggal sama
                const busyIntervals: { start: string; end: string; reason: string }[] = [...otherTrialIntervals];
                tutorClassesToday.forEach((k) => {
                  if (!recommendedSlots.some((r) => r.id === k.id)) {
                    const s = (k.jam_mulai || "08:00").slice(0, 5);
                    const e = (k.jam_selesai || "09:00").slice(0, 5);
                    busyIntervals.push({ start: s, end: e, reason: `mengajar (${s}–${e} WITA)` });
                  }
                });

                const startHours = ["07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20"];
                const endHours = ["08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21"];
                const minutes = ["00", "15", "30", "45"];
                const [mH = "09", mM = "00"] = (trialScheduleForm.jam_mulai || "09:00").split(":");
                const [sH = "10", sM = "00"] = (trialScheduleForm.jam_selesai || "10:00").split(":");
                const mHourOpts = startHours.includes(mH) ? startHours : [mH, ...startHours].sort();
                const sHourOpts = endHours.includes(sH) ? endHours : [sH, ...endHours].sort();
                const mMinOpts = minutes.includes(mM) ? minutes : [mM, ...minutes].sort();
                const sMinOpts = minutes.includes(sM) ? minutes : [sM, ...minutes].sort();

                const isPointBusy = (t: string) =>
                  busyIntervals.some((b) => t >= b.start && t < b.end);
                const isHourFullyBusy = (h: string) =>
                  minutes.every((m) => isPointBusy(`${h}:${m}`));

                const isInvalidRange = trialScheduleForm.jam_selesai <= trialScheduleForm.jam_mulai;
                const activeConflict = busyIntervals.find(
                  (b) => trialScheduleForm.jam_mulai < b.end && trialScheduleForm.jam_selesai > b.start
                );
                const matchedRecommended = recommendedSlots.find((k) => {
                  const s = (k.jam_mulai || "").slice(0, 5);
                  const e = (k.jam_selesai || "").slice(0, 5);
                  return trialScheduleForm.jam_mulai === s && trialScheduleForm.jam_selesai === e;
                });

                const updateMulai = (newH: string, newM: string) => {
                  const mulai = `${newH}:${newM}`;
                  const nextH = Math.min(21, Number(newH) + 1);
                  const nextM = nextH >= 21 && Number(newH) >= 21 ? "45" : newM;
                  const selesai = `${String(nextH).padStart(2, "0")}:${nextM}`;
                  setTrialScheduleForm({
                    ...trialScheduleForm,
                    jam_mulai: mulai,
                    jam_selesai: selesai > mulai ? selesai : "21:45",
                  });
                };

                return (
                  <>
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Tanggal Trial *</label>
                          <input
                            type="date"
                            required
                            value={trialScheduleForm.tanggal_trial}
                            onChange={(e) =>
                              setTrialScheduleForm({ ...trialScheduleForm, tanggal_trial: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Tutor Pengampu Trial *</label>
                          <select
                            required
                            value={effectiveGuruId}
                            onChange={(e) =>
                              setTrialScheduleForm({ ...trialScheduleForm, guru_trial_id: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          >
                            <option value="">-- Pilih Tutor --</option>
                            {displayGurus.map((g) => {
                              const spec = isTutorSpecialist(g, targetSlug);
                              return (
                                <option key={g.id} value={g.id}>
                                  {spec ? "★ " : ""}{g.nama}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Jam Mulai (WITA) *</label>
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label="Jam Mulai"
                              value={mH}
                              onChange={(e) => updateMulai(e.target.value, mM)}
                              className="flex-1 border border-slate-200 rounded-xl px-2.5 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {mHourOpts.map((h) => {
                                const fullBusy = isHourFullyBusy(h);
                                return (
                                  <option key={h} value={h} disabled={fullBusy}>
                                    {h}{fullBusy ? " (Sibuk)" : ""}
                                  </option>
                                );
                              })}
                            </select>
                            <span className="font-bold text-slate-500">:</span>
                            <select
                              aria-label="Menit Mulai"
                              value={mM}
                              onChange={(e) => updateMulai(mH, e.target.value)}
                              className="flex-1 border border-slate-200 rounded-xl px-2.5 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {mMinOpts.map((m) => {
                                const busy = isPointBusy(`${mH}:${m}`);
                                return (
                                  <option key={m} value={m} disabled={busy}>
                                    {m}{busy ? " (Sibuk)" : ""}
                                  </option>
                                );
                              })}
                            </select>
                            <span className="text-[10px] font-bold text-slate-500 shrink-0">WITA</span>
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Jam Selesai (WITA) *</label>
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label="Jam Selesai"
                              value={sH}
                              onChange={(e) =>
                                setTrialScheduleForm({
                                  ...trialScheduleForm,
                                  jam_selesai: `${e.target.value}:${sM}`,
                                })
                              }
                              className="flex-1 border border-slate-200 rounded-xl px-2.5 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {sHourOpts.map((h) => (
                                <option key={h} value={h} disabled={Number(h) < Number(mH)}>
                                  {h}
                                </option>
                              ))}
                            </select>
                            <span className="font-bold text-slate-500">:</span>
                            <select
                              aria-label="Menit Selesai"
                              value={sM}
                              onChange={(e) =>
                                setTrialScheduleForm({
                                  ...trialScheduleForm,
                                  jam_selesai: `${sH}:${e.target.value}`,
                                })
                              }
                              className="flex-1 border border-slate-200 rounded-xl px-2.5 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {sMinOpts.map((m) => (
                                <option key={m} value={m} disabled={`${sH}:${m}` <= trialScheduleForm.jam_mulai}>
                                  {m}
                                </option>
                              ))}
                            </select>
                            <span className="text-[10px] font-bold text-slate-500 shrink-0">WITA</span>
                          </div>
                        </div>
                      </div>

                      {/* 1 baris status ketersediaan jam tutor */}
                      {effectiveGuruId && (
                        isInvalidRange ? (
                          <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-800">
                            ✗ Jam selesai harus lebih akhir daripada jam mulai.
                          </div>
                        ) : activeConflict ? (
                          <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-800">
                            ✗ Tutor sedang {activeConflict.reason} pada hari {pickedDay}. Silakan pilih jam lain.
                          </div>
                        ) : matchedRecommended ? (
                          <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                            ✓ Masuk di slot {matchedRecommended.nama} (tanpa mengurangi kuota kelas reguler)
                          </div>
                        ) : (
                          <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                            ✓ Jam {trialScheduleForm.jam_mulai} – {trialScheduleForm.jam_selesai} WITA tersedia (Tutor luang)
                          </div>
                        )
                      )}

                      {/* Rekomendasi slot HANYA muncul jika ada kelas reguler level sama yang masih ada kursi */}
                      {recommendedSlots.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-[11px] space-y-1.5">
                          <div className="font-bold text-emerald-800">
                            Slot Kelas {targetSlug.replace("-", " ").toUpperCase()} Tersedia (Klik untuk pilih cepat):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {recommendedSlots.map((k) => {
                              const terisi = k.siswa_count ?? (Array.isArray(k.siswa) ? k.siswa.length : 0);
                              const kap = k.kapasitas || 2;
                              const mulaiVal = (k.jam_mulai || "08:00").slice(0, 5);
                              const selesaiVal = (k.jam_selesai || "09:00").slice(0, 5);
                              return (
                                <button
                                  key={k.id}
                                  type="button"
                                  onClick={() =>
                                    setTrialScheduleForm({
                                      ...trialScheduleForm,
                                      jam_mulai: mulaiVal,
                                      jam_selesai: selesaiVal,
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg border bg-white border-emerald-300 text-emerald-900 hover:bg-emerald-100 font-semibold cursor-pointer"
                                >
                                  ★ {k.nama} ({mulaiVal}–{selesaiVal} WITA • {terisi}/{kap})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="text-xs">
                      <label className="block font-semibold text-slate-700 mb-1">Catatan Admin (Opsional)</label>
                      <textarea
                        rows={2}
                        value={trialScheduleForm.catatan_admin}
                        onChange={(e) =>
                          setTrialScheduleForm({ ...trialScheduleForm, catatan_admin: e.target.value })
                        }
                        placeholder="Misal: Orang tua konfirmasi datang 10 menit sebelum sesi..."
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTrialScheduleResult(null);
                          setScheduleTrialModalReg(null);
                        }}
                        className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isProcessing || Boolean(activeConflict) || isInvalidRange || !effectiveGuruId}
                        className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm cursor-pointer"
                      >
                        {isProcessing ? "Menyimpan..." : "Simpan Jadwal & Buat Akun Trial"}
                      </button>
                    </div>
                  </>
                );
              })()}
            </form>
            )}
          </div>
        </div>
      )}

      {/* Modal: Input Hasil Observasi & Asesmen Awal Trial */}
      {observeTrialModalReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <form onSubmit={handleObserveTrial} className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Hasil Observasi & Asesmen Awal Trial</h3>
              <p className="text-xs text-slate-500">
                Catat kehadiran dan rekomendasi penempatan level untuk{" "}
                <strong>{observeTrialModalReg.nama_anak}</strong>.
              </p>

              <div className="text-xs">
                <label className="block font-semibold text-slate-700 mb-1">Status Pelaksanaan Trial *</label>
                <select
                  value={trialObserveForm.status_trial}
                  onChange={(e) =>
                    setTrialObserveForm({ ...trialObserveForm, status_trial: e.target.value })
                  }
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  <option value="selesai">Hadir & Selesai Observasi</option>
                  <option value="tidak_hadir">Tidak Hadir (Perlu Jadwal Ulang)</option>
                </select>
              </div>

              {trialObserveForm.status_trial === "selesai" && (
                <>
                  <div className="text-xs">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Rekomendasi Level Awal *
                    </label>
                    <select
                      value={trialObserveForm.rekomendasi_level}
                      onChange={(e) =>
                        setTrialObserveForm({ ...trialObserveForm, rekomendasi_level: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    >
                      <option value="pra-membaca">Pra Membaca</option>
                      <option value="level-1">Level 1</option>
                      <option value="level-2">Level 2</option>
                      <option value="level-3">Level 3</option>
                      <option value="lanjutan">Lanjutan</option>
                    </select>
                  </div>

                  <div className="text-xs">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Catatan Observasi Kemampuan Anak
                    </label>
                    <textarea
                      rows={3}
                      value={trialObserveForm.hasil_observasi_trial}
                      onChange={(e) =>
                        setTrialObserveForm({ ...trialObserveForm, hasil_observasi_trial: e.target.value })
                      }
                      placeholder="Misal: Sudah mengenal huruf vokal a-i-u-e-o dengan baik, siap mulai suku kata terbuka Level 1..."
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setObserveTrialModalReg(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  {isProcessing ? "Menyimpan..." : "Simpan Hasil Observasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Status Siswa (Aktif / Nonaktif / Lulus) */}
      {statusModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200">
            <form onSubmit={handleUpdateStudentStatus} className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Ubah Status Siswa</h3>
              <p className="text-xs text-slate-500">
                Siswa: <strong>{statusModalStudent.nama}</strong>
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Status Baru
                </label>
                <select
                  value={newStudentStatus}
                  onChange={(e) => setNewStudentStatus(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  <option value="aktif">Aktif</option>
                  <option value="lulus">Lulus (Tamat Membaca)</option>
                  <option value="nonaktif">Nonaktif (Keluar)</option>
                </select>
              </div>

              {newStudentStatus === "nonaktif" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alasan Keluar
                  </label>
                  <textarea
                    rows={2}
                    value={alasanKeluar}
                    onChange={(e) => setAlasanKeluar(e.target.value)}
                    placeholder="Misal: Pindah domisili luar kota..."
                    className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusModalStudent(null)}
                  className="px-3 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold cursor-pointer"
                >
                  Simpan Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Substitute Tutor */}
      {substituteModalSesi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200">
            <form onSubmit={handleAssignSubstitute} className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Tugaskan Guru Pengganti</h3>
              <p className="text-xs text-slate-500">
                Sesi: <strong>{substituteModalSesi.kelas?.nama}</strong> (
                {substituteModalSesi.tanggal})
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Guru Pengganti
                </label>
                <select
                  value={selectedPenggantiId}
                  onChange={(e) => setSelectedPenggantiId(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  {guruList
                    .filter((g) => g.id !== substituteModalSesi.guru_id)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nama}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubstituteModalSesi(null)}
                  className="px-3 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold cursor-pointer"
                >
                  Tugaskan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Cancel Sesi */}
      {cancelModalSesi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200">
            <form onSubmit={handleCancelSession} className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Batalkan Sesi Belajar</h3>
              <p className="text-xs text-slate-500">
                Sesi: <strong>{cancelModalSesi.kelas?.nama}</strong> ({cancelModalSesi.tanggal})
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alasan Pembatalan Sesi
                </label>
                <textarea
                  rows={2}
                  required
                  value={alasanBatalSesi}
                  onChange={(e) => setAlasanBatalSesi(e.target.value)}
                  placeholder="Misal: Tanggal merah nasional / listrik padam..."
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModalSesi(null)}
                  className="px-3 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Batalkan Sesi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Siswa Baru Manual */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            {offlineCreateResult ? (
              <div className="text-center py-4 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Siswa {offlineCreateResult.nama} Berhasil Didaftarkan!
                </h3>
                <p className="text-xs text-slate-600">
                  Data siswa telah aktif. Berikan kredensial login portal wali murid berikut kepada orang tua:
                </p>

                {offlineCreateResult.akun_dibuat && (
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left text-xs font-mono space-y-1">
                    <div>
                      <strong>Email / Username:</strong> {offlineCreateResult.akun_dibuat.email}
                    </div>
                    <div>
                      <strong>Password Awal:</strong> {offlineCreateResult.akun_dibuat.password_default}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setOfflineCreateResult(null);
                    setShowAddStudentModal(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            ) : (
            <form onSubmit={handleCreateStudent} className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Tambah Siswa Baru (Offline)</h3>
              <p className="text-xs text-slate-500">
                Pendaftaran siswa manual oleh Admin beserta akun login wali murid
              </p>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap Anak *</label>
                    <input
                      type="text"
                      required
                      value={newStudentForm.nama}
                      onChange={(e) => setNewStudentForm({ ...newStudentForm, nama: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin *</label>
                    <select
                      required
                      value={newStudentForm.jenis_kelamin}
                      onChange={(e) =>
                        setNewStudentForm({ ...newStudentForm, jenis_kelamin: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    >
                      <option value="L">Laki-laki (L)</option>
                      <option value="P">Perempuan (P)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tempat Lahir</label>
                    <input
                      type="text"
                      value={newStudentForm.tempat_lahir}
                      onChange={(e) =>
                        setNewStudentForm({ ...newStudentForm, tempat_lahir: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tanggal Lahir *</label>
                    <input
                      type="date"
                      required
                      value={newStudentForm.tanggal_lahir}
                      onChange={(e) =>
                        setNewStudentForm({ ...newStudentForm, tanggal_lahir: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Level Awal *</label>
                    <select
                      required
                      value={newStudentForm.level_saat_ini}
                      onChange={(e) =>
                        setNewStudentForm({
                          ...newStudentForm,
                          level_saat_ini: e.target.value,
                          kelas_id: "",
                        })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    >
                      <option value="pra-membaca">Pra Membaca</option>
                      <option value="level-1">Level 1</option>
                      <option value="level-2">Level 2</option>
                      <option value="level-3">Level 3</option>
                      <option value="lanjutan">Lanjutan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Alokasi Kelas ({newStudentForm.level_saat_ini.replace("-", " ").toUpperCase()})
                    </label>
                    {(() => {
                      const matchingClasses = kelasList.filter(
                        (k) => getKelasLevelSlug(k) === newStudentForm.level_saat_ini
                      );
                      return (
                        <select
                          value={newStudentForm.kelas_id}
                          onChange={(e) =>
                            setNewStudentForm({
                              ...newStudentForm,
                              kelas_id: e.target.value,
                            })
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                        >
                          <option value="">
                            {matchingClasses.length === 0
                              ? "-- Belum ada kelas level ini (Tempatkan Nanti) --"
                              : "-- Tempatkan Nanti --"}
                          </option>
                          {matchingClasses.map((k) => {
                            const terisi = k.siswa_count ?? (Array.isArray(k.siswa) ? k.siswa.length : 0);
                            const kap = k.kapasitas || 2;
                            const isDisabled = terisi >= kap || k.status === "nonaktif";
                            return (
                              <option key={k.id} value={k.id} disabled={isDisabled}>
                                {k.nama} ({terisi}/{kap} Siswa)
                                {k.status === "nonaktif" ? " [NONAKTIF]" : terisi >= kap ? " [PENUH]" : ""} &bull; Tutor: {k.guru_nama || k.guru?.nama || "-"}
                              </option>
                            );
                          })}
                        </select>
                      );
                    })()}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h4 className="font-bold text-slate-800">Data Orang Tua / Wali</h4>
                    <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setNewStudentParentMode("new");
                          setNewStudentForm({ ...newStudentForm, orangtua_id: "" });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          newStudentParentMode === "new"
                            ? "bg-white text-purple-700 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Wali Baru
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewStudentParentMode("existing")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          newStudentParentMode === "existing"
                            ? "bg-white text-purple-700 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Wali Terdaftar (Tambah Adik/Kakak)
                      </button>
                    </div>
                  </div>

                  {newStudentParentMode === "existing" ? (
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        placeholder="Cari nama wali, no. WA, email, atau nama anak sebelumnya..."
                        value={existingParentSearch}
                        onChange={(e) => setExistingParentSearch(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      {(() => {
                        const q = existingParentSearch.trim().toLowerCase();
                        const matchedParents = orangtuaList.filter((o) => {
                          if (!q) return true;
                          const children = Array.isArray(o.siswa) ? o.siswa : (Array.isArray(o.anak) ? o.anak : []);
                          return (
                            (o.nama || "").toLowerCase().includes(q) ||
                            (o.no_wa || "").toLowerCase().includes(q) ||
                            (o.email || "").toLowerCase().includes(q) ||
                            children.some((c: any) => (c.nama || "").toLowerCase().includes(q))
                          );
                        });
                        const selectedParent = orangtuaList.find((o) => o.id === newStudentForm.orangtua_id);
                        const selectedChildren = selectedParent
                          ? (Array.isArray(selectedParent.siswa) ? selectedParent.siswa : (Array.isArray(selectedParent.anak) ? selectedParent.anak : []))
                          : [];

                        return (
                          <>
                            <select
                              required
                              value={newStudentForm.orangtua_id}
                              onChange={(e) =>
                                setNewStudentForm({ ...newStudentForm, orangtua_id: e.target.value })
                              }
                              className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-800"
                            >
                              <option value="">
                                {matchedParents.length === 0
                                  ? "-- Tidak ada wali yang cocok --"
                                  : `-- Pilih Orang Tua / Wali (${matchedParents.length} tersedia) --`}
                              </option>
                              {matchedParents.map((o) => {
                                const kids = Array.isArray(o.siswa) ? o.siswa : (Array.isArray(o.anak) ? o.anak : []);
                                const kidsLabel = kids.length > 0 ? ` • Anak: ${kids.map((k: any) => k.nama).join(", ")}` : "";
                                return (
                                  <option key={o.id} value={o.id}>
                                    {o.nama} ({o.no_wa || "-"}) — {o.email || "-"}{kidsLabel}
                                  </option>
                                );
                              })}
                            </select>

                            {selectedParent && (
                              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-[11px] text-purple-900 space-y-1">
                                <p className="font-bold text-purple-800">
                                  Siswa baru akan otomatis terhubung ke akun wali:
                                </p>
                                <p>
                                  <strong>{selectedParent.nama}</strong> ({selectedParent.hubungan || "wali"}) &bull; WA: {selectedParent.no_wa || "-"}
                                </p>
                                <p>Email Portal: <span className="font-mono font-semibold">{selectedParent.email || "-"}</span></p>
                                {selectedChildren.length > 0 && (
                                  <p className="text-purple-700">
                                    Saudara terdaftar: {selectedChildren.map((c: any) => c.nama).join(", ")}
                                  </p>
                                )}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block font-semibold text-slate-700 mb-1">
                            Nama Lengkap Wali *
                          </label>
                          <input
                            type="text"
                            required
                            value={newStudentForm.nama_ortu}
                            onChange={(e) =>
                              setNewStudentForm({ ...newStudentForm, nama_ortu: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Hubungan</label>
                          <select
                            value={newStudentForm.hubungan_ortu}
                            onChange={(e) =>
                              setNewStudentForm({ ...newStudentForm, hubungan_ortu: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          >
                            <option value="ibu">Ibu</option>
                            <option value="ayah">Ayah</option>
                            <option value="wali">Wali</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            No. WhatsApp
                          </label>
                          <input
                            type="text"
                            placeholder="08xxxxxxxxxx"
                            value={newStudentForm.no_wa_ortu}
                            onChange={(e) =>
                              setNewStudentForm({ ...newStudentForm, no_wa_ortu: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            Email Akun Portal
                          </label>
                          <input
                            type="email"
                            placeholder="Opsional (auto-generate jika kosong)"
                            value={newStudentForm.email_ortu}
                            onChange={(e) =>
                              setNewStudentForm({ ...newStudentForm, email_ortu: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Alamat Domisili</label>
                        <input
                          type="text"
                          placeholder="Alamat lengkap rumah..."
                          value={newStudentForm.alamat_ortu}
                          onChange={(e) =>
                            setNewStudentForm({ ...newStudentForm, alamat_ortu: e.target.value })
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setOfflineCreateResult(null);
                    setShowAddStudentModal(false);
                  }}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm cursor-pointer"
                >
                  {isProcessing ? "Menyimpan..." : "Simpan Siswa"}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* Modal: Tambah Guru Baru */}
      {showAddTeacherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <form onSubmit={handleCreateTeacher} className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Daftarkan Tutor Baru</h3>
              <p className="text-xs text-slate-500">
                Membuat profil tutor pengajar dan akun login sistem
              </p>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap Beserta Gelar
                  </label>
                  <input
                    type="text"
                    required
                    value={newTeacherForm.nama}
                    onChange={(e) => setNewTeacherForm({ ...newTeacherForm, nama: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Login Portal
                  </label>
                  <input
                    type="email"
                    required
                    value={newTeacherForm.email}
                    onChange={(e) =>
                      setNewTeacherForm({ ...newTeacherForm, email: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Password Login
                    </label>
                    <input
                      type="password"
                      required
                      value={newTeacherForm.password}
                      onChange={(e) =>
                        setNewTeacherForm({ ...newTeacherForm, password: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nomor WhatsApp
                    </label>
                    <input
                      type="text"
                      value={newTeacherForm.no_wa}
                      onChange={(e) =>
                        setNewTeacherForm({ ...newTeacherForm, no_wa: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Spesialisasi Level Mengajar
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { slug: "pra-membaca", label: "Pra Membaca" },
                      { slug: "level-1", label: "Level 1" },
                      { slug: "level-2", label: "Level 2" },
                      { slug: "level-3", label: "Level 3" },
                      { slug: "lanjutan", label: "Lanjutan" },
                    ].map((lvl) => {
                      const active = newTeacherForm.spesialisasi.includes(lvl.slug);
                      return (
                        <button
                          key={lvl.slug}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? newTeacherForm.spesialisasi.filter((s) => s !== lvl.slug)
                              : [...newTeacherForm.spesialisasi, lvl.slug];
                            setNewTeacherForm({
                              ...newTeacherForm,
                              spesialisasi: next.length > 0 ? next : [lvl.slug],
                            });
                          }}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? "bg-purple-600 text-white border-purple-600"
                              : "bg-white text-slate-600 border-slate-200 hover:border-purple-300"
                          }`}
                        >
                          {lvl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddTeacherModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm cursor-pointer"
                >
                  {isProcessing ? "Menyimpan..." : "Daftarkan Tutor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Tutor */}
      {editTeacherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <form onSubmit={handleSaveEditTeacher} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Profil Tutor</h3>
                <p className="text-xs text-slate-400">
                  Perbarui identitas, kontak, dan spesialisasi level mengajar
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap & Gelar
                  </label>
                  <input
                    type="text"
                    required
                    value={editTeacherForm.nama}
                    onChange={(e) => setEditTeacherForm({ ...editTeacherForm, nama: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nomor WhatsApp
                  </label>
                  <input
                    type="text"
                    required
                    value={editTeacherForm.no_wa}
                    onChange={(e) => setEditTeacherForm({ ...editTeacherForm, no_wa: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Spesialisasi Level Mengajar
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { slug: "pra-membaca", label: "Pra Membaca" },
                      { slug: "level-1", label: "Level 1" },
                      { slug: "level-2", label: "Level 2" },
                      { slug: "level-3", label: "Level 3" },
                      { slug: "lanjutan", label: "Lanjutan" },
                    ].map((lvl) => {
                      const active = editTeacherForm.spesialisasi.includes(lvl.slug);
                      return (
                        <button
                          key={lvl.slug}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? editTeacherForm.spesialisasi.filter((s) => s !== lvl.slug)
                              : [...editTeacherForm.spesialisasi, lvl.slug];
                            setEditTeacherForm({
                              ...editTeacherForm,
                              spesialisasi: next.length > 0 ? next : [lvl.slug],
                            });
                          }}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? "bg-purple-600 text-white border-purple-600"
                              : "bg-white text-slate-600 border-slate-200 hover:border-purple-300"
                          }`}
                        >
                          {lvl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status Pengajar
                  </label>
                  <select
                    value={editTeacherForm.is_active ? "aktif" : "nonaktif"}
                    onChange={(e) =>
                      setEditTeacherForm({ ...editTeacherForm, is_active: e.target.value === "aktif" })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                  >
                    <option value="aktif">Aktif Mengajar</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditTeacherModal(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isProcessing ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Orang Tua */}
      {editParentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <form onSubmit={handleSaveEditParent} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Data Orang Tua / Wali</h3>
                <p className="text-xs text-slate-400">
                  Perbarui kontak, email, dan alamat domisili wali murid
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={editParentForm.nama}
                    onChange={(e) => setEditParentForm({ ...editParentForm, nama: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Hubungan
                    </label>
                    <select
                      value={editParentForm.hubungan}
                      onChange={(e) => setEditParentForm({ ...editParentForm, hubungan: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                    >
                      <option value="ibu">Ibu</option>
                      <option value="ayah">Ayah</option>
                      <option value="wali">Wali</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nomor WhatsApp
                    </label>
                    <input
                      type="text"
                      required
                      value={editParentForm.no_wa}
                      onChange={(e) => setEditParentForm({ ...editParentForm, no_wa: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Akun Portal
                  </label>
                  <input
                    type="email"
                    value={editParentForm.email}
                    onChange={(e) => setEditParentForm({ ...editParentForm, email: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Alamat Domisili
                  </label>
                  <textarea
                    rows={2}
                    value={editParentForm.alamat}
                    onChange={(e) => setEditParentForm({ ...editParentForm, alamat: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditParentModal(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isProcessing ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Hasil Reset Password Akun Orang Tua */}
      {resetPasswordResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 animate-in fade-in text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <Key className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Kata Sandi Baru Dibuat!
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Akun login untuk wali murid <strong>{resetPasswordResult.nama}</strong> berhasil diperbarui.
            </p>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-2 mb-4 text-xs font-mono">
              <div>
                <span className="text-[10px] text-slate-400 block font-sans">Email Login:</span>
                <span className="font-bold text-slate-800 break-all">{resetPasswordResult.email}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-sans">Password Baru:</span>
                <span className="font-bold text-purple-700 text-sm">{resetPasswordResult.password_baru}</span>
              </div>
            </div>

            <div className="space-y-2">
              <a
                href={`https://wa.me/${resetPasswordResult.no_wa.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                  `Halo Bapak/Ibu ${resetPasswordResult.nama}, kata sandi akun portal AHE Anda telah direset.\n\nEmail: ${resetPasswordResult.email}\nPassword: ${resetPasswordResult.password_baru}\n\nSilakan login di ${typeof window !== "undefined" ? window.location.origin : ""}/login`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Kirim Password via WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => setResetPasswordResult(null)}
                className="w-full py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tambah Kelas Baru */}
      {showAddClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <form onSubmit={handleCreateClass} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Buka Rombel Kelas Baru</h3>
                <p className="text-xs text-slate-400">
                  Tentukan nama rombel, jenjang kurikulum, tutor pengampu, dan jadwal
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Rombel Kelas *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pagi D - Level 1 (Khusus Balita)"
                    value={addClassForm.nama}
                    onChange={(e) => setAddClassForm({ ...addClassForm, nama: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Level Program *
                    </label>
                    <select
                      value={addClassForm.program_id}
                      onChange={(e) => setAddClassForm({ ...addClassForm, program_id: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                    >
                      {programList.length > 0 ? (
                        programList.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nama}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="prg-001">Pra Membaca</option>
                          <option value="prg-002">Level 1</option>
                          <option value="prg-003">Level 2</option>
                          <option value="prg-004">Level 3</option>
                          <option value="prg-005">Level Lanjutan</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Tutor Pengampu *
                    </label>
                    {(() => {
                      const targetSlug = PROG_ID_TO_SLUG[addClassForm.program_id] || "";
                      const sortedGurus = [...guruList.filter((g) => g.is_active !== false)].sort(
                        (a, b) =>
                          Number(isTutorSpecialist(b, targetSlug)) -
                          Number(isTutorSpecialist(a, targetSlug))
                      );
                      return (
                        <select
                          required
                          value={addClassForm.guru_id}
                          onChange={(e) => setAddClassForm({ ...addClassForm, guru_id: e.target.value })}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                        >
                          <option value="">Pilih Tutor...</option>
                          {sortedGurus.map((g) => {
                            const spec = isTutorSpecialist(g, targetSlug);
                            return (
                              <option key={g.id} value={g.id}>
                                {spec ? "★ " : ""}{g.nama}
                                {spec ? " (Spesialis)" : ""}
                              </option>
                            );
                          })}
                        </select>
                      );
                    })()}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Hari Pertemuan *
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map((hari) => {
                      const selected = addClassForm.jadwal_hari.includes(hari);
                      return (
                        <button
                          key={hari}
                          type="button"
                          onClick={() => {
                            const next = selected
                              ? addClassForm.jadwal_hari.filter((h) => h !== hari)
                              : [...addClassForm.jadwal_hari, hari];
                            setAddClassForm({ ...addClassForm, jadwal_hari: next });
                          }}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                            selected
                              ? "bg-purple-600 text-white border-purple-600"
                              : "bg-white text-slate-600 border-slate-200 hover:border-purple-300"
                          }`}
                        >
                          {hari}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(() => {
                  const classHours = ["07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21"];
                  const classMins = ["00", "15", "30", "45"];
                  const [mH = "08", mM = "30"] = (addClassForm.jam_mulai || "08:30").split(":");
                  const [sH = "09", sM = "30"] = (addClassForm.jam_selesai || "09:30").split(":");
                  const mMinOpts = classMins.includes(mM) ? classMins : [mM, ...classMins].sort();
                  const sMinOpts = classMins.includes(sM) ? classMins : [sM, ...classMins].sort();

                  const conflictClass = addClassForm.guru_id
                    ? kelasList.find((k) => {
                        if (k.guru_id !== addClassForm.guru_id || k.status === "nonaktif") return false;
                        const overlapDay = (Array.isArray(k.jadwal_hari) ? k.jadwal_hari : []).some((d: string) =>
                          addClassForm.jadwal_hari.includes(d)
                        );
                        if (!overlapDay) return false;
                        const kStart = (k.jam_mulai || "").slice(0, 5);
                        const kEnd = (k.jam_selesai || "").slice(0, 5);
                        return addClassForm.jam_mulai < kEnd && addClassForm.jam_selesai > kStart;
                      })
                    : null;
                  const invalidTime = addClassForm.jam_selesai <= addClassForm.jam_mulai;

                  return (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            Jam Mulai (WITA) *
                          </label>
                          <div className="flex items-center gap-1">
                            <select
                              value={mH}
                              onChange={(e) => {
                                const mulai = `${e.target.value}:${mM}`;
                                const nextH = Math.min(21, Number(e.target.value) + 1);
                                const selesai = `${String(nextH).padStart(2, "0")}:${mM}`;
                                setAddClassForm({
                                  ...addClassForm,
                                  jam_mulai: mulai,
                                  jam_selesai: selesai > mulai ? selesai : "21:45",
                                });
                              }}
                              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {classHours.slice(0, -1).map((h) => (
                                <option key={h} value={h}>{h}</option>
                              ))}
                            </select>
                            <span className="font-bold text-slate-500">:</span>
                            <select
                              value={mM}
                              onChange={(e) => {
                                const mulai = `${mH}:${e.target.value}`;
                                const nextH = Math.min(21, Number(mH) + 1);
                                const selesai = `${String(nextH).padStart(2, "0")}:${e.target.value}`;
                                setAddClassForm({
                                  ...addClassForm,
                                  jam_mulai: mulai,
                                  jam_selesai: selesai > mulai ? selesai : "21:45",
                                });
                              }}
                              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {mMinOpts.map((m) => (
                                <option key={m} value={m}>{m}</option>
                              ))}
                            </select>
                            <span className="text-[10px] font-bold text-slate-500">WITA</span>
                          </div>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            Jam Selesai (WITA) *
                          </label>
                          <div className="flex items-center gap-1">
                            <select
                              value={sH}
                              onChange={(e) =>
                                setAddClassForm({ ...addClassForm, jam_selesai: `${e.target.value}:${sM}` })
                              }
                              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {classHours.slice(1).map((h) => (
                                <option key={h} value={h} disabled={Number(h) < Number(mH)}>{h}</option>
                              ))}
                            </select>
                            <span className="font-bold text-slate-500">:</span>
                            <select
                              value={sM}
                              onChange={(e) =>
                                setAddClassForm({ ...addClassForm, jam_selesai: `${sH}:${e.target.value}` })
                              }
                              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {sMinOpts.map((m) => (
                                <option key={m} value={m} disabled={`${sH}:${m}` <= addClassForm.jam_mulai}>{m}</option>
                              ))}
                            </select>
                            <span className="text-[10px] font-bold text-slate-500">WITA</span>
                          </div>
                        </div>
                      </div>
                      {invalidTime ? (
                        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-800">
                          ✗ Jam selesai harus lebih akhir dari jam mulai.
                        </div>
                      ) : conflictClass ? (
                        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-800">
                          ✗ Bentrok dengan kelas {conflictClass.nama} ({(conflictClass.jam_mulai || "").slice(0, 5)}–{(conflictClass.jam_selesai || "").slice(0, 5)} WITA).
                        </div>
                      ) : addClassForm.guru_id && addClassForm.jadwal_hari.length > 0 ? (
                        <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                          ✓ Jadwal tutor tersedia pada {addClassForm.jadwal_hari.join(", ")} pukul {addClassForm.jam_mulai}–{addClassForm.jam_selesai} WITA.
                        </div>
                      ) : null}
                    </>
                  );
                })()}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kapasitas Maksimal (Siswa)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2}
                    value={addClassForm.kapasitas}
                    onChange={(e) => setAddClassForm({ ...addClassForm, kapasitas: Number(e.target.value) })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                  <span className="text-[10px] text-purple-600 font-medium mt-0.5 block">
                    Kebijakan AHE: 1 guru hanya mengajar maksimal 2 anak (semi-private).
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddClassModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isProcessing ? "Menyimpan..." : "Buat Kelas Baru"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Kelas */}
      {editClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <form onSubmit={handleSaveEditClass} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Rombel Kelas</h3>
                <p className="text-xs text-slate-400">
                  Perbarui nama, pengajar, jadwal, atau kapasitas rombel
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Rombel Kelas
                  </label>
                  <input
                    type="text"
                    required
                    value={editClassForm.nama}
                    onChange={(e) => setEditClassForm({ ...editClassForm, nama: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Tutor Pengampu
                    </label>
                    {(() => {
                      const targetSlug = PROG_ID_TO_SLUG[editClassForm.program_id] || "";
                      const activeAndCurrent = guruList.filter(
                        (g) => g.is_active !== false || g.id === editClassForm.guru_id
                      );
                      const sortedGurus = [...activeAndCurrent].sort(
                        (a, b) =>
                          Number(isTutorSpecialist(b, targetSlug)) -
                          Number(isTutorSpecialist(a, targetSlug))
                      );
                      return (
                        <select
                          value={editClassForm.guru_id}
                          onChange={(e) => setEditClassForm({ ...editClassForm, guru_id: e.target.value })}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                        >
                          {sortedGurus.map((g) => {
                            const spec = isTutorSpecialist(g, targetSlug);
                            return (
                              <option key={g.id} value={g.id}>
                                {spec ? "★ " : ""}{g.nama}
                                {g.is_active === false ? " [NONAKTIF]" : spec ? " (Spesialis)" : ""}
                              </option>
                            );
                          })}
                        </select>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Status Kelas
                    </label>
                    <select
                      value={editClassForm.status}
                      onChange={(e) => setEditClassForm({ ...editClassForm, status: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                    >
                      <option value="aktif">Aktif</option>
                      <option value="nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Hari Pertemuan *
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map((hari) => {
                      const selected = editClassForm.jadwal_hari.includes(hari);
                      return (
                        <button
                          key={hari}
                          type="button"
                          onClick={() => {
                            const next = selected
                              ? editClassForm.jadwal_hari.filter((h) => h !== hari)
                              : [...editClassForm.jadwal_hari, hari];
                            setEditClassForm({ ...editClassForm, jadwal_hari: next });
                          }}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                            selected
                              ? "bg-purple-600 text-white border-purple-600"
                              : "bg-white text-slate-600 border-slate-200 hover:border-purple-300"
                          }`}
                        >
                          {hari}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(() => {
                  const classHours = ["07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21"];
                  const classMins = ["00", "15", "30", "45"];
                  const [mH = "08", mM = "30"] = (editClassForm.jam_mulai || "08:30").split(":");
                  const [sH = "09", sM = "30"] = (editClassForm.jam_selesai || "09:30").split(":");
                  const mMinOpts = classMins.includes(mM) ? classMins : [mM, ...classMins].sort();
                  const sMinOpts = classMins.includes(sM) ? classMins : [sM, ...classMins].sort();
                  const conflictClass =
                    editClassForm.status !== "nonaktif" && editClassForm.guru_id
                      ? kelasList.find((k) => {
                          if (k.id === editClassModal.id || k.guru_id !== editClassForm.guru_id || k.status === "nonaktif")
                            return false;
                          const overlapDay = (Array.isArray(k.jadwal_hari) ? k.jadwal_hari : []).some((d: string) =>
                            editClassForm.jadwal_hari.includes(d)
                          );
                          if (!overlapDay) return false;
                          const kStart = (k.jam_mulai || "").slice(0, 5);
                          const kEnd = (k.jam_selesai || "").slice(0, 5);
                          return editClassForm.jam_mulai < kEnd && editClassForm.jam_selesai > kStart;
                        })
                      : null;
                  const invalidTime = editClassForm.jam_selesai <= editClassForm.jam_mulai;

                  return (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            Jam Mulai (WITA)
                          </label>
                          <div className="flex items-center gap-1">
                            <select
                              value={mH}
                              onChange={(e) =>
                                setEditClassForm({ ...editClassForm, jam_mulai: `${e.target.value}:${mM}` })
                              }
                              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {classHours.slice(0, -1).map((h) => (
                                <option key={h} value={h}>{h}</option>
                              ))}
                            </select>
                            <span className="font-bold text-slate-500">:</span>
                            <select
                              value={mM}
                              onChange={(e) =>
                                setEditClassForm({ ...editClassForm, jam_mulai: `${mH}:${e.target.value}` })
                              }
                              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {mMinOpts.map((m) => (
                                <option key={m} value={m}>{m}</option>
                              ))}
                            </select>
                            <span className="text-[10px] font-bold text-slate-500">WITA</span>
                          </div>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            Jam Selesai (WITA)
                          </label>
                          <div className="flex items-center gap-1">
                            <select
                              value={sH}
                              onChange={(e) =>
                                setEditClassForm({ ...editClassForm, jam_selesai: `${e.target.value}:${sM}` })
                              }
                              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {classHours.slice(1).map((h) => (
                                <option key={h} value={h} disabled={Number(h) < Number(mH)}>{h}</option>
                              ))}
                            </select>
                            <span className="font-bold text-slate-500">:</span>
                            <select
                              value={sM}
                              onChange={(e) =>
                                setEditClassForm({ ...editClassForm, jam_selesai: `${sH}:${e.target.value}` })
                              }
                              className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white font-mono font-semibold text-center"
                            >
                              {sMinOpts.map((m) => (
                                <option key={m} value={m} disabled={`${sH}:${m}` <= editClassForm.jam_mulai}>{m}</option>
                              ))}
                            </select>
                            <span className="text-[10px] font-bold text-slate-500">WITA</span>
                          </div>
                        </div>
                      </div>
                      {invalidTime ? (
                        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-800">
                          ✗ Jam selesai harus lebih akhir dari jam mulai.
                        </div>
                      ) : conflictClass ? (
                        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-800">
                          ✗ Bentrok dengan kelas {conflictClass.nama} ({(conflictClass.jam_mulai || "").slice(0, 5)}–{(conflictClass.jam_selesai || "").slice(0, 5)} WITA).
                        </div>
                      ) : null}
                    </>
                  );
                })()}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kapasitas Maksimal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2}
                    value={editClassForm.kapasitas}
                    onChange={(e) => setEditClassForm({ ...editClassForm, kapasitas: Number(e.target.value) })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                  <span className="text-[10px] text-purple-600 font-medium mt-0.5 block">
                    Maksimal 2 anak per kelas / guru.
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditClassModal(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isProcessing ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Daftar Siswa di Kelas */}
      {classStudentsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                  Daftar Siswa Terdaftar
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {classStudentsModal.kelas.nama}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setClassStudentsModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            {classStudentsModal.loading ? (
              <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                <span>Memuat data siswa...</span>
              </div>
            ) : classStudentsModal.students.length > 0 ? (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {classStudentsModal.students.map((s: any, idx: number) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-[10px]">
                        {idx + 1}
                      </span>
                      <div>
                        <span className="font-bold text-slate-900 block">{s.nama}</span>
                        <span className="text-[10px] text-slate-400">
                          {s.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"} &bull; Jenjang: {s.level_saat_ini}
                        </span>
                      </div>
                    </div>
                    {s.orangtua && (
                      <div className="text-right">
                        <span className="text-[11px] font-semibold text-slate-700 block">
                          {s.orangtua.nama}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {s.orangtua.no_wa}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                Belum ada siswa aktif yang dialokasikan di kelas ini.
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs text-slate-500">
              <span>
                Total: <strong>{classStudentsModal.students.length}</strong> / {classStudentsModal.kelas.kapasitas} Siswa
              </span>
              <button
                type="button"
                onClick={() => setClassStudentsModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detail Profil & Perkembangan Siswa */}
      {studentDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 animate-in fade-in">
            {studentDetailModal.loading ? (
              <div className="py-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
                <span>Memuat data lengkap siswa...</span>
              </div>
            ) : studentDetailModal.student ? (
              <div className="space-y-6">
                {/* Header Profil */}
                <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-800 font-black text-xl flex items-center justify-center shadow-2xs">
                      {studentDetailModal.student.nama.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-black text-slate-900 tracking-tight">
                          {studentDetailModal.student.nama}
                        </h3>
                        <span
                          className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                            studentDetailModal.student.status === "aktif"
                              ? "bg-emerald-100 text-emerald-800"
                              : studentDetailModal.student.status === "lulus"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {studentDetailModal.student.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {studentDetailModal.student.tempat_lahir},{" "}
                        {studentDetailModal.student.tanggal_lahir
                          ? new Date(studentDetailModal.student.tanggal_lahir).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
                          : "-"} &bull;{" "}
                        {studentDetailModal.student.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStudentDetailModal(null)}
                    className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Info Rombel & Wali */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-2">
                    <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block">
                      Alokasi Kelas & Pengajar
                    </span>
                    <div>
                      <span className="font-bold text-slate-900 block text-sm">
                        {studentDetailModal.student.kelas?.nama || "Belum dialokasikan"}
                      </span>
                      <span className="text-purple-700 font-semibold text-xs block mt-0.5">
                        Tutor: {studentDetailModal.student.tutor?.nama || studentDetailModal.student.kelas?.guru?.nama || "Belum Ditugaskan"}
                      </span>
                    </div>
                    {studentDetailModal.student.kelas && (
                      <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-200/60 font-mono">
                        Jadwal: {studentDetailModal.student.kelas.jadwal_hari?.join(", ")} ({studentDetailModal.student.kelas.jam_mulai} - {studentDetailModal.student.kelas.jam_selesai} WITA)
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-2">
                    <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block">
                      Data Wali Murid
                    </span>
                    <div>
                      <span className="font-bold text-slate-900 block text-sm">
                        {studentDetailModal.student.orangtua?.nama || "-"} ({studentDetailModal.student.orangtua?.hubungan || "Wali"})
                      </span>
                      <a
                        href={`https://wa.me/${studentDetailModal.student.orangtua?.no_wa?.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 font-bold hover:underline inline-flex items-center gap-1 mt-0.5 text-[11px]"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{studentDetailModal.student.orangtua?.no_wa || "-"}</span>
                      </a>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate pt-1 border-t border-slate-200/60">
                      {studentDetailModal.student.orangtua?.alamat || "Alamat belum diisi"}
                    </p>
                  </div>
                </div>

                {/* 5 Indikator Kemampuan */}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                    5 Indikator Kemampuan Membaca (Metode AHE)
                  </h4>
                  {studentDetailModal.student.progress_indikator &&
                  studentDetailModal.student.progress_indikator.length > 0 ? (
                    (() => {
                      // Backend mengurutkan progress_indikator berdasarkan bulan DESC (terbaru di indeks 0)
                      const latest = studentDetailModal.student.progress_indikator[0];
                      const indicators = [
                        { label: "1. Mengenal Huruf", val: latest.mengenal_huruf },
                        { label: "2. Membaca Suku Kata", val: latest.membaca_suku_kata },
                        { label: "3. Membaca Kata", val: latest.membaca_kata },
                        { label: "4. Membaca Kalimat", val: latest.membaca_kalimat },
                        { label: "5. Membaca Cerita", val: latest.membaca_cerita },
                      ];

                      return (
                        <div className="space-y-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                          {indicators.map((ind) => (
                            <div key={ind.label} className="text-xs">
                              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                                <span>{ind.label}</span>
                                <span className="font-bold text-purple-700">{ind.val}%</span>
                              </div>
                              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                                <div
                                  className="h-2 bg-purple-600 rounded-full transition-all"
                                  style={{ width: `${ind.val}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()
                  ) : (
                    <p className="text-xs text-slate-400 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      Belum ada catatan progres indikator untuk siswa ini.
                    </p>
                  )}
                </div>

                {/* Riwayat Sesi Terakhir */}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5">
                    Riwayat Sesi Belajar Terakhir
                  </h4>
                  {studentDetailModal.student.riwayat_sesi &&
                  studentDetailModal.student.riwayat_sesi.length > 0 ? (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {studentDetailModal.student.riwayat_sesi.slice(0, 6).map((ses: any) => (
                        <div
                          key={ses.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-900 block">{ses.materi || "Sesi Rutin"}</span>
                            <span className="text-[10px] text-slate-400">{ses.tanggal}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                ses.status_hadir === "hadir"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {ses.status_hadir}
                            </span>
                            {ses.nilai !== null && (
                              <span className="font-extrabold text-purple-700 text-xs">
                                Skor: {ses.nilai}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Belum ada riwayat sesi belajar tercatat.</p>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        openEditStudent(studentDetailModal.student);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit Siswa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        openTransferClass(studentDetailModal.student);
                      }}
                      className="px-4 py-2.5 rounded-xl border border-blue-200 text-blue-700 hover:bg-blue-50 font-bold text-xs inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Pindah Kelas</span>
                    </button>
                    <Link
                      href={`/laporan/rapor/${studentDetailModal.student.id}`}
                      target="_blank"
                      className="px-4 py-2.5 rounded-xl border border-purple-200 text-purple-700 hover:bg-purple-50 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Buka Rapor</span>
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStudentDetailModal(null)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Modal: Edit Siswa */}
      {editStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <form onSubmit={handleSaveEditStudent} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Data Siswa</h3>
                <p className="text-xs text-slate-400">
                  Perbarui identitas, jenjang level, atau alokasi rombel kelas
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap Anak *
                  </label>
                  <input
                    type="text"
                    required
                    value={editStudentForm.nama}
                    onChange={(e) => setEditStudentForm({ ...editStudentForm, nama: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Tempat Lahir
                    </label>
                    <input
                      type="text"
                      value={editStudentForm.tempat_lahir}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, tempat_lahir: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Tanggal Lahir
                    </label>
                    <input
                      type="date"
                      value={editStudentForm.tanggal_lahir}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, tanggal_lahir: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Jenis Kelamin
                    </label>
                    <select
                      value={editStudentForm.jenis_kelamin}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, jenis_kelamin: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                    >
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Jenjang Kurikulum
                    </label>
                    <select
                      value={editStudentForm.level_saat_ini}
                      onChange={(e) => {
                        const newLvl = e.target.value;
                        const currentKelas = kelasList.find((k) => k.id === editStudentForm.kelas_id);
                        const stillMatches = currentKelas && getKelasLevelSlug(currentKelas) === newLvl;
                        setEditStudentForm({
                          ...editStudentForm,
                          level_saat_ini: newLvl,
                          kelas_id: stillMatches ? editStudentForm.kelas_id : "",
                        });
                      }}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                    >
                      <option value="pra-membaca">Pra Membaca</option>
                      <option value="level-1">Level 1</option>
                      <option value="level-2">Level 2</option>
                      <option value="level-3">Level 3</option>
                      <option value="lanjutan">Lanjutan</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Alokasi Rombel Kelas (Khusus Level {editStudentForm.level_saat_ini.replace("-", " ").toUpperCase()})
                  </label>
                  <select
                    value={editStudentForm.kelas_id}
                    onChange={(e) => setEditStudentForm({ ...editStudentForm, kelas_id: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                  >
                    <option value="">Belum Memilih Kelas...</option>
                    {kelasList
                      .filter((k) => getKelasLevelSlug(k) === editStudentForm.level_saat_ini)
                      .map((k) => {
                        const isCurrent = k.id === editStudentModal?.kelas_id;
                        const terisi = k.siswa_count ?? 0;
                        const kap = k.kapasitas || 2;
                        const isDisabled = !isCurrent && (k.status === "nonaktif" || terisi >= kap);
                        return (
                          <option key={k.id} value={k.id} disabled={isDisabled}>
                            {k.nama} ({terisi}/{kap} Siswa)
                            {k.status === "nonaktif" ? " [NONAKTIF]" : !isCurrent && terisi >= kap ? " [PENUH]" : ""} &bull; Tutor: {k.guru_nama || k.guru?.nama || "-"}
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditStudentModal(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isProcessing ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Alokasikan Siswa dari Waiting List ke Kelas */}
      {assignWaitingListModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <form onSubmit={handleAssignWaitingList} className="space-y-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                  Antrean #{assignWaitingListModal.urutan_antrian}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  Alokasikan Siswa ke Rombel Kelas
                </h3>
                <p className="text-xs text-slate-400">
                  Calon Siswa: <strong>{assignWaitingListModal.pendaftaran?.nama_anak}</strong> ({assignWaitingListModal.program?.nama || "Level Program"})
                </p>
              </div>

              <div className="space-y-3 text-xs">
                {(() => {
                  const targetSlug =
                    (assignWaitingListModal.program as any)?.kode ||
                    ((assignWaitingListModal as any).program_id
                      ? PROG_ID_TO_SLUG[(assignWaitingListModal as any).program_id]
                      : "");
                  const eligibleClasses = kelasList.filter(
                    (k) =>
                      (!targetSlug || getKelasLevelSlug(k) === targetSlug) &&
                      k.status === "aktif" &&
                      (k.siswa_count || 0) < (k.kapasitas || 2)
                  );
                  return (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Pilih Kelas Sesuai Level ({assignWaitingListModal.program?.nama || targetSlug || "Program"}) *
                      </label>
                      {eligibleClasses.length > 0 ? (
                        <select
                          required
                          value={selectedClassForWlAssign}
                          onChange={(e) => setSelectedClassForWlAssign(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                        >
                          <option value="">Pilih Rombel Kelas...</option>
                          {eligibleClasses.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.nama} (Sisa Kuota: {(k.kapasitas || 2) - (k.siswa_count || 0)} kursi) &bull; Tutor: {k.guru_nama || k.guru?.nama || "-"}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                          Belum ada kelas tersedia untuk program{" "}
                          <strong>{assignWaitingListModal.program?.nama || targetSlug}</strong>. Buat rombel kelas baru di menu Kelas terlebih dahulu.
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                  Setelah dialokasikan, status antrean akan berubah menjadi <strong>ditempatkan</strong> dan siswa dapat langsung mengikuti sesi belajar sesuai jadwal rombel.
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAssignWaitingListModal(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing || !selectedClassForWlAssign}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isProcessing ? "Memproses..." : "Konfirmasi Alokasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Pindah Rombel / Jadwal Kelas Siswa */}
      {transferClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <form onSubmit={handleSaveTransferClass} className="space-y-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                  Prosedur Resmi Pindah Kelas
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  Pindah Jadwal / Rombel Siswa
                </h3>
                <p className="text-xs text-slate-500">
                  Siswa: <strong>{transferClassModal.nama}</strong> ({transferClassModal.level_saat_ini})
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Rombel & Tutor Saat Ini:</span>
                  <span className="font-bold text-slate-900 block">{transferClassModal.kelas?.nama || "Belum ada kelas"}</span>
                  <span className="text-purple-700 font-semibold text-[11px] block">
                    Tutor Pembimbing: {transferClassModal.tutor?.nama || transferClassModal.kelas?.guru?.nama || "Belum Ada"}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-100 text-[11px] text-purple-900 leading-relaxed">
                  💡 <strong>Fleksibilitas Tutor AHE:</strong> Siswa opsional dapat tetap bersama tutor yang sama di jadwal baru demi menjaga rasa percaya &amp; kenyamanan emosional anak.
                </div>

                <div>
                  {(() => {
                    const siswaLevel = String(transferClassModal.level_saat_ini || "")
                      .toLowerCase()
                      .replace(/\s+/g, "-");
                    const eligibleTargets = kelasList.filter(
                      (k) =>
                        k.status !== "nonaktif" &&
                        k.id !== transferClassModal.kelas_id &&
                        (k.siswa_count || 0) < (k.kapasitas || 2) &&
                        (!siswaLevel || getKelasLevelSlug(k) === siswaLevel)
                    );
                    return (
                      <>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Kelas Tujuan Selevel ({siswaLevel.replace("-", " ").toUpperCase()} • Kuota Tersedia) *
                        </label>
                        {eligibleTargets.length > 0 ? (
                          <select
                            required
                            value={transferClassForm.ke_kelas_id}
                            onChange={(e) =>
                              setTransferClassForm({ ...transferClassForm, ke_kelas_id: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                          >
                            <option value="">Pilih Kelas Tujuan...</option>
                            {eligibleTargets.map((k) => {
                              const currentGuruId = transferClassModal.kelas?.guru_id || transferClassModal.tutor?.id;
                              const isSameGuru = k.guru_id && currentGuruId && k.guru_id === currentGuruId;
                              const guruName = k.guru_nama || k.guru?.nama || "-";
                              return (
                                <option key={k.id} value={k.id}>
                                  {k.nama} • Tutor: {guruName} {isSameGuru ? "(★ Tutor Sama)" : "(Tutor Baru)"} • Sisa: {(k.kapasitas || 2) - (k.siswa_count || 0)} kursi
                                </option>
                              );
                            })}
                          </select>
                        ) : (
                          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                            Belum ada rombel kelas lain yang tersedia untuk level{" "}
                            <strong className="uppercase">{siswaLevel.replace("-", " ")}</strong>. Buka kelas baru terlebih dahulu di menu Kelas.
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Alasan Pemindahan *
                  </label>
                  <select
                    value={transferClassForm.alasan}
                    onChange={(e) =>
                      setTransferClassForm({ ...transferClassForm, alasan: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                  >
                    <option value="Mempertahankan tutor yang sama di jadwal baru (kenyamanan anak)">Mempertahankan tutor yang sama di jadwal baru (kenyamanan anak)</option>
                    <option value="Kondisional kepercayaan & adaptasi anak terhadap tutor">Kondisional kepercayaan & adaptasi anak terhadap tutor</option>
                    <option value="Penyesuaian jadwal orang tua">Penyesuaian jadwal orang tua</option>
                    <option value="Permintaan ganti sesi pagi/siang">Permintaan ganti sesi pagi/siang</option>
                    <option value="Alasan lainnya">Alasan lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Catatan Tambahan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Contoh: Mulai berlaku efektif sesi hari Rabu depan..."
                    value={transferClassForm.catatan}
                    onChange={(e) =>
                      setTransferClassForm({ ...transferClassForm, catatan: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTransferClassModal(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isProcessing ? "Memproses..." : "Konfirmasi Pindah Kelas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Akun Pengguna Baru */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in">
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Buat Akun Pengguna Baru</h3>
                <p className="text-xs text-slate-400">
                  Daftarkan akun login sistem untuk staf admin, pengajar, atau wali murid
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Bu Ratna Dewi / Admin Operasional"
                    value={addUserForm.nama}
                    onChange={(e) => setAddUserForm({ ...addUserForm, nama: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Alamat Email (Username Login) *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="email@ahe-karangjoang.id"
                    value={addUserForm.email}
                    onChange={(e) => setAddUserForm({ ...addUserForm, email: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Peran / Hak Akses *
                    </label>
                    <select
                      value={addUserForm.role}
                      onChange={(e) => setAddUserForm({ ...addUserForm, role: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                    >
                      <option value="tutor">Tutor Pengajar</option>
                      <option value="admin">Administrator</option>
                      <option value="orangtua">Orang Tua Murid</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Password Login Awal *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Min. 6 karakter"
                      value={addUserForm.password}
                      onChange={(e) => setAddUserForm({ ...addUserForm, password: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isProcessing ? "Menyimpan..." : "Daftarkan Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Hasil Reset Password Akun Pengguna */}
      {resetUserPasswordResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 animate-in fade-in text-center">
            <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center mx-auto mb-3">
              <Key className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Kata Sandi Berhasil Direset!
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Akun <strong>{resetUserPasswordResult.nama}</strong> ({resetUserPasswordResult.role}) telah diperbarui.
            </p>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-2 mb-4 text-xs font-mono">
              <div>
                <span className="text-[10px] text-slate-400 block font-sans">Email Login:</span>
                <span className="font-bold text-slate-800 break-all">{resetUserPasswordResult.email}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-sans">Password Baru:</span>
                <span className="font-bold text-purple-700 text-sm">{resetUserPasswordResult.password_baru}</span>
              </div>
            </div>

            <div className="space-y-2">
              {resetUserPasswordResult.no_wa && (
                <a
                  href={`https://wa.me/${resetUserPasswordResult.no_wa.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                    `Halo ${resetUserPasswordResult.nama}, kata sandi akun portal AHE Anda telah direset oleh Administrator.\n\nEmail: ${resetUserPasswordResult.email}\nPassword: ${resetUserPasswordResult.password_baru}\n\nSilakan login di ${typeof window !== "undefined" ? window.location.origin : ""}/login`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Kirim Password via WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setResetUserPasswordResult(null)}
                className="w-full py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Hasil Alokasi Waiting List - Kredensial Akun */}
      {wlAcceptResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-1">
              Alokasi Waiting List Berhasil!
            </h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              <strong>{wlAcceptResult.nama_anak}</strong> telah resmi terdaftar di kelas{" "}
              <strong>{wlAcceptResult.kelas_nama}</strong> dan dikeluarkan dari antrean waiting list.
            </p>

            {wlAcceptResult.akun ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 mb-4">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Kredensial Login Portal Orang Tua:
                </p>
                <div className="font-mono text-xs space-y-1">
                  <div>
                    <span className="text-slate-500">Email:</span>{" "}
                    <strong className="text-slate-900">{wlAcceptResult.akun.email}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Password:</span>{" "}
                    <strong className={`${wlAcceptResult.akun.password.startsWith("ahe-") ? "text-purple-700" : "text-slate-600"}`}>
                      {wlAcceptResult.akun.password}
                    </strong>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Sampaikan kredensial ini ke wali murid via WhatsApp. Orang tua wajib mengganti password setelah login pertama.
                </p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-left mb-4 text-xs text-amber-800">
                Orang tua (<strong>{wlAcceptResult.nama_ortu}</strong>) sudah memiliki akun portal. Kredensial tetap menggunakan password sebelumnya.
              </div>
            )}

            <div className="space-y-2">
              {wlAcceptResult.no_wa_ortu && wlAcceptResult.akun?.password && (
                <a
                  href={`https://wa.me/${wlAcceptResult.no_wa_ortu.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                    `Halo Bapak/Ibu ${wlAcceptResult.nama_ortu}, ananda ${wlAcceptResult.nama_anak} telah resmi dialokasikan ke kelas ${wlAcceptResult.kelas_nama} di AHE Karang Joang.\n\nAkun Portal Orang Tua:\nEmail: ${wlAcceptResult.akun.email}\nPassword: ${wlAcceptResult.akun.password}\n\nSilakan login di ${typeof window !== "undefined" ? window.location.origin : ""}/login`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Kirim Kredensial via WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setWlAcceptResult(null)}
                className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs cursor-pointer transition-colors"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Rincian Sesi Belajar & Presensi Peserta (Monitoring KBM) */}
      {sessionDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 animate-in fade-in">
            {sessionDetailModal.loading ? (
              <div className="py-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
                <span>Memuat rincian sesi belajar...</span>
              </div>
            ) : sessionDetailModal.sesi ? (
              <div className="space-y-6">
                {/* Header Sesi */}
                <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-800 font-black text-lg flex items-center justify-center shadow-2xs">
                      <CalendarCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                          {sessionDetailModal.sesi.kelas?.nama || "Sesi Belajar"}
                        </h3>
                        <span
                          className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                            sessionDetailModal.sesi.status_sesi === "selesai"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : sessionDetailModal.sesi.status_sesi === "dibatalkan"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {sessionDetailModal.sesi.status_sesi}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono">
                        {sessionDetailModal.sesi.tanggal
                          ? new Date(sessionDetailModal.sesi.tanggal).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
                          : "-"} &bull; {sessionDetailModal.sesi.jam_mulai} - {sessionDetailModal.sesi.jam_selesai} WITA
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSessionDetailModal(null)}
                    className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Sesi Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                      Tutor Pengajar
                    </span>
                    <span className="font-bold text-slate-900 block text-sm">
                      {sessionDetailModal.sesi.guru?.nama || "Tutor AHE"}
                    </span>
                    {sessionDetailModal.sesi.guru_pengganti && (
                      <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md inline-block font-semibold border border-amber-200">
                        Pengganti: {sessionDetailModal.sesi.guru_pengganti.nama}
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                      Materi Pembelajaran
                    </span>
                    <span className="font-bold text-slate-900 block text-sm">
                      {sessionDetailModal.sesi.materi || "Membaca Fonik AHE"}
                    </span>
                    <p className="text-[11px] text-slate-500 italic">
                      &ldquo;{sessionDetailModal.sesi.catatan_umum || "Tidak ada catatan umum"}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Daftar Siswa, Presensi & Evaluasi */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Presensi & Penilaian Peserta ({sessionDetailModal.sesi.peserta?.length || 0} Anak)
                    </h4>
                  </div>

                  {sessionDetailModal.sesi.peserta && sessionDetailModal.sesi.peserta.length > 0 ? (
                    <div className="space-y-2.5">
                      {sessionDetailModal.sesi.peserta.map((p: any, idx: number) => (
                        <div
                          key={p.siswa_id || idx}
                          className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-800 font-bold flex items-center justify-center text-[11px] shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <div>
                              <span className="font-bold text-slate-900 block text-xs sm:text-sm">
                                {p.nama}
                              </span>
                              {p.catatan && (
                                <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                                  Catatan: &ldquo;{p.catatan}&rdquo;
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                            <span
                              className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                                p.status_absen === "hadir"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : p.status_absen === "izin"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : p.status_absen === "sakit"
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {p.status_absen}
                            </span>

                            {p.nilai !== null && p.nilai !== undefined && (
                              <div className="text-right font-mono">
                                <span className="text-[10px] text-slate-400 block">Nilai</span>
                                <span className="font-black text-purple-700 text-sm">{p.nilai}</span>
                              </div>
                            )}

                            {p.mood && (
                              <div className="flex items-center gap-0.5 text-amber-500" title={`Mood: ${p.mood}/5`}>
                                {[...Array(p.mood)].map((_, i) => (
                                  <Star key={i} className="w-3 h-3 fill-current" />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                      Belum ada rincian presensi siswa untuk sesi ini.
                    </div>
                  )}
                </div>

                {/* Footer Modal */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setSessionDetailModal(null)}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Modal: In-Web Pop-up Konfirmasi & Input (Menggantikan confirm/prompt bawaan browser) */}
      {dialogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 space-y-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  dialogModal.variant === "danger"
                    ? "bg-rose-100 text-rose-600"
                    : dialogModal.variant === "success"
                    ? "bg-emerald-100 text-emerald-600"
                    : dialogModal.variant === "info"
                    ? "bg-purple-100 text-purple-600"
                    : "bg-amber-100 text-amber-600"
                }`}
              >
                {dialogModal.variant === "danger" ? (
                  <AlertCircle className="w-6 h-6" />
                ) : dialogModal.variant === "success" ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <AlertTriangle className="w-6 h-6" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-slate-900">
                  {dialogModal.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {dialogModal.message}
                </p>
              </div>
            </div>

            {dialogModal.inputLabel && (
              <div className="pt-1">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {dialogModal.inputLabel}
                </label>
                <textarea
                  rows={3}
                  autoFocus
                  value={dialogInputValue}
                  onChange={(e) => setDialogInputValue(e.target.value)}
                  placeholder={dialogModal.inputPlaceholder || "Ketik di sini..."}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setDialogModal(null);
                  setDialogInputValue("");
                }}
                className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessing || (Boolean(dialogModal.inputLabel) && !dialogInputValue.trim())}
                onClick={async () => {
                  const currentModal = dialogModal;
                  const val = dialogInputValue;
                  setDialogModal(null);
                  setDialogInputValue("");
                  await currentModal.onConfirm(val);
                }}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-50 ${
                  dialogModal.variant === "danger"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : dialogModal.variant === "success"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : dialogModal.variant === "info"
                    ? "bg-purple-600 hover:bg-purple-700"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {dialogModal.confirmText || "Ya, Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Persetujuan Kenaikan Level & Penyesuaian Rombel Kelas */}
      {approveAsesmenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <form onSubmit={handleConfirmApproveAssessment} className="space-y-4">
              {(() => {
                const keLevel = String(approveAsesmenModal.ke_level || "").toLowerCase();
                const isGraduation = keLevel === "lulus";
                const eligibleNextClasses = isGraduation
                  ? []
                  : kelasList.filter(
                      (k) =>
                        k.status !== "nonaktif" &&
                        getKelasLevelSlug(k) === keLevel &&
                        (k.siswa_count || 0) < (k.kapasitas || 2)
                    );
                const tutorPengajuId = approveAsesmenModal.guru_id || approveAsesmenModal.guru?.id;

                return (
                  <>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {isGraduation ? "Kelulusan Program AHE" : "Verifikasi Kenaikan Level"}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-1">
                        Setujui {isGraduation ? "Kelulusan" : "Kenaikan Level"} Siswa
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Siswa: <strong>{approveAsesmenModal.siswa?.nama || approveAsesmenModal.siswa_nama}</strong> &bull;{" "}
                        <span className="uppercase">{String(approveAsesmenModal.dari_level || "").replace("-", " ")}</span>{" "}
                        →{" "}
                        <strong className="uppercase text-purple-700">
                          {isGraduation ? "Lulus Program AHE" : keLevel.replace("-", " ")}
                        </strong>
                      </p>
                    </div>

                    {isGraduation ? (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                        Ananda akan dinyatakan <strong>Lulus Program AHE</strong>, kursi kelas otomatis dilepas agar tersedia untuk siswa baru, serta badge &amp; sertifikat kelulusan akan diterbitkan.
                      </div>
                    ) : (
                      <div className="space-y-2 text-xs">
                        <label className="block font-semibold text-slate-700">
                          Penempatan Rombel Kelas Level Baru ({keLevel.replace("-", " ").toUpperCase()})
                        </label>
                        <select
                          value={approveAsesmenKelasId}
                          onChange={(e) => setApproveAsesmenKelasId(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white text-xs"
                        >
                          <option value="">Tetap di kelas saat ini (pindah manual nanti)</option>
                          {eligibleNextClasses.map((k) => {
                            const isSameTutor = k.guru_id && tutorPengajuId && k.guru_id === tutorPengajuId;
                            return (
                              <option key={k.id} value={k.id}>
                                {isSameTutor ? "★ " : ""}{k.nama} ({k.siswa_count || 0}/{k.kapasitas || 2} Siswa) &bull; Tutor: {k.guru_nama || k.guru?.nama || "-"}
                                {isSameTutor ? " (Tutor Sama)" : ""}
                              </option>
                            );
                          })}
                        </select>
                        {eligibleNextClasses.length === 0 && (
                          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                            Belum ada rombel kelas tersedia untuk level <strong className="uppercase">{keLevel.replace("-", " ")}</strong>. Kenaikan level tetap dapat disetujui, lalu pindahkan siswa setelah kelas dibuka.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="text-xs">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Catatan Admin (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={approveAsesmenCatatan}
                        onChange={(e) => setApproveAsesmenCatatan(e.target.value)}
                        placeholder="Misal: Selamat atas kelulusan jenjang membaca!"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setApproveAsesmenModal(null)}
                        className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isProcessing}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                      >
                        {isProcessing
                          ? "Memproses..."
                          : isGraduation
                          ? "Setujui & Nyatakan Lulus"
                          : "Setujui Kenaikan Level"}
                      </button>
                    </div>
                  </>
                );
              })()}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

