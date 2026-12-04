"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { usePublicSettings, formatIndonesianDate } from "@/hooks/usePublicSettings";
import {
  Calendar as CalendarIcon,
  TrendingUp,
  User,
  GraduationCap,
  Clock,
  Download,
  Play,
  X,
  BookOpen,
  Star,
  FileText,
  CheckCircle2,
  Zap,
  Heart,
  Library,
  CalendarCheck,
  Smile,
  Meh,
  Frown,
  BadgeCheck,
  AlertTriangle,
  Flame,
  MessageSquare,
  ChevronRight,
  Trophy,
  Loader2,
  Users,
  UserPlus,
  Sparkles,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { cn } from "@/lib/utils";

const AHE_STEPS = [
  { num: 1, label: "Senam Otak" },
  { num: 2, label: "Tunjuk Bunyi" },
  { num: 3, label: "Remas Kata" },
  { num: 4, label: "Baca Kartu" },
  { num: 5, label: "Tulis Fonik" },
  { num: 6, label: "Dongeng Penutup" },
];

function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const regExp = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regExp);
    if (match && match[1]) {
      return `https://www.youtube.com/embed/${match[1]}?autoplay=1`;
    }
  } catch {
    // fallback
  }
  return null;
}

export default function ParentDashboard() {
  const router = useRouter();
  const settings = usePublicSettings();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [selectedChildId, setSelectedChildId] = useState<string>("");
  const [selectedTrialId, setSelectedTrialId] = useState<string | null>(null);
  const [showAllVocab, setShowAllVocab] = useState(false);

  // Video modal
  const [playingVideo, setPlayingVideo] = useState<any | null>(null);

  // Load Parent & Child Data
  async function loadData(childId?: string) {
    try {
      const token = localStorage.getItem("ahe_token");
      if (!token) {
        router.replace("/login");
        return;
      }
      const headers: HeadersInit = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      };

      const url = childId
        ? `/api/dashboard/parent/me?siswa_id=${childId}`
        : "/api/dashboard/parent/me";
      const res = await fetch(url, { headers });
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem("ahe_token");
        localStorage.removeItem("ahe_user");
        document.cookie = "ahe_token=; path=/; max-age=0";
        document.cookie = "ahe_role=; path=/; max-age=0";
        router.replace("/login");
        return;
      }
      const json = await res.json();

      if (json.success && json.data) {
        setDashboardData(json.data);
        if (!selectedChildId && json.data.children?.length > 0) {
          setSelectedChildId(json.data.children[0].id);
        }
        if (json.data.childDetail) {
          setSelectedChildId(json.data.childDetail.id);
        }
      } else {
        console.warn("Dashboard parent API:", json.message ?? "empty response");
      }
    } catch (err) {
      console.error("Gagal memuat dashboard:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleSelectChild(id: string) {
    setSelectedTrialId(null);
    setSelectedChildId(id);
    setShowAllVocab(false);
    // Data lengkap semua anak sudah dimuat di dashboardData.children — pindah instan 0ms tanpa reload jaringan!
    if (dashboardData?.children && Array.isArray(dashboardData.children)) {
      const matched = dashboardData.children.find((c: any) => c.id === id);
      if (matched) {
        setDashboardData((prev: any) => (prev ? { ...prev, childDetail: matched } : prev));
        return;
      }
    }
    setLoading(true);
    loadData(id);
  }

  function handleSelectTrial(id: string) {
    setSelectedTrialId(id);
    setShowAllVocab(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
          <p className="text-xs font-semibold text-slate-600">
            Menyiapkan data perkembangan ananda...
          </p>
        </div>
      </div>
    );
  }

  const ortu = dashboardData?.ortu;
  const children = dashboardData?.children || [];
  const child = dashboardData?.childDetail;
  const trialRegistrations: {
    id: string;
    no_registrasi: string;
    nama_anak: string;
    program_nama?: string;
    program_diminati?: string;
    status: string;
    status_trial?: string | null;
    tanggal_trial?: string | null;
    jam_trial?: string | null;
    guru_trial_nama?: string | null;
    guru_trial?: { nama?: string } | null;
    rekomendasi_level?: string | null;
    hasil_observasi_trial?: string | null;
    catatan_admin?: string | null;
  }[] = dashboardData?.trialRegistrations || [];

  const hasRegularChildren = children.length > 0;
  const totalKidsCount = children.length + trialRegistrations.length;
  const activeTrial = selectedTrialId
    ? trialRegistrations.find((t) => t.id === selectedTrialId) || null
    : !child && trialRegistrations.length > 0
    ? trialRegistrations[0]
    : null;

  const renderUnifiedSwitcher = () => (
    <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
      {totalKidsCount > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 px-2 uppercase">
            Pilih Ananda:
          </span>
          <div className="flex flex-wrap gap-2">
            {children.map((c: any) => {
              const isSelected = !activeTrial && c.id === selectedChildId;
              return (
                <button
                  key={c.id}
                  onClick={() => handleSelectChild(c.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-purple-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {c.nama} ({String(c.level_saat_ini || "-").replace("-", " ").toUpperCase()})
                </button>
              );
            })}
            {trialRegistrations.map((tr) => {
              const isSelected = activeTrial?.id === tr.id;
              return (
                <button
                  key={tr.id}
                  onClick={() => handleSelectTrial(tr.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-violet-600 text-white shadow-sm"
                      : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  <span>{tr.nama_anak}</span>
                  <span
                    className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                      isSelected
                        ? "bg-amber-400 text-slate-950"
                        : "bg-amber-200/80 text-amber-950"
                    }`}
                  >
                    TRIAL
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-2 text-xs text-slate-600">
          <Users className="w-4 h-4 text-purple-600 shrink-0" />
          <span>
            Punya adik atau kakak yang ingin ikut belajar di AHE? Daftarkan dengan akun ini.
          </span>
        </div>
      )}

      <Link
        href="/daftar"
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition-colors shrink-0"
      >
        <UserPlus className="w-3.5 h-3.5" />
        <span>Daftarkan Anak Lainnya</span>
      </Link>
    </div>
  );

  const renderTrialCard = (tr: (typeof trialRegistrations)[number]) => {
    const isDone = tr.status_trial === "selesai";
    const isAbsent = tr.status_trial === "tidak_hadir";
    const isScheduled = tr.status_trial === "terjadwal";
    const tutorName = tr.guru_trial_nama || tr.guru_trial?.nama || "Tutor AHE";

    return (
      <div
        key={tr.id}
        className="bg-white rounded-3xl border border-violet-200 shadow-sm overflow-hidden"
      >
        {/* Trial Header Banner */}
        <div className="bg-linear-to-r from-violet-700 via-purple-600 to-fuchsia-600 p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-xl font-black shrink-0">
              {tr.nama_anak?.charAt(0) || "T"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full">
                  Status: Kelas Trial
                </span>
                <span className="text-[10px] font-mono font-bold bg-white/20 px-2 py-0.5 rounded-full">
                  {tr.no_registrasi}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold">{tr.nama_anak}</h2>
              <p className="text-xs text-white/80">
                Program Diminati: {tr.program_nama || tr.program_diminati || "-"}
              </p>
            </div>
          </div>

          <div className="self-start sm:self-center">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase px-3 py-1.5 rounded-xl ${
                tr.status === "ditunda"
                  ? "bg-amber-400/25 text-amber-100 border border-amber-300/40"
                  : isDone
                  ? "bg-emerald-400/25 text-emerald-100 border border-emerald-300/40"
                  : isAbsent
                  ? "bg-orange-400/25 text-orange-100 border border-orange-300/40"
                  : "bg-white/20 text-white border border-white/30"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {tr.status === "ditunda"
                ? "Antrean Waiting List"
                : isDone
                ? "Observasi Selesai"
                : isAbsent
                ? "Perlu Jadwal Ulang"
                : isScheduled
                ? "Sesi Trial Terjadwal"
                : "Menunggu Jadwal"}
            </span>
          </div>
        </div>

        {/* Trial Details Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                Tanggal Sesi Trial
              </span>
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-violet-600" />
                {tr.tanggal_trial
                  ? formatIndonesianDate(tr.tanggal_trial)
                  : "Menunggu konfirmasi Admin"}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                Jam Pertemuan
              </span>
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-violet-600" />
                {tr.jam_trial ? `${tr.jam_trial} WITA` : "-"}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                Tutor Pengampu
              </span>
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-violet-600" />
                {tutorName}
              </span>
            </div>
          </div>

          {tr.catatan_admin && (
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900">
              <strong className="font-bold">Catatan Admin:</strong> {tr.catatan_admin}
            </div>
          )}

          {tr.status === "ditunda" && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <strong>Status Antrean Waiting List:</strong> Ananda {tr.nama_anak} sedang masuk dalam daftar tunggu penempatan kelas reguler. Admin {settings.nama_bimbel} akan segera menghubungi Anda via WhatsApp saat kursi tersedia.
            </div>
          )}

          {isDone ? (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>Hasil Observasi Kelas Trial — Ananda {tr.nama_anak}</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 mt-0.5 pl-7">
                    Dinilai oleh <strong>{tutorName}</strong>
                    {tr.tanggal_trial ? ` • ${formatIndonesianDate(tr.tanggal_trial)}` : ""}
                  </p>
                </div>
                {tr.rekomendasi_level && (
                  <span className="text-xs font-extrabold uppercase px-3 py-1 rounded-full bg-emerald-600 text-white self-start shrink-0">
                    Rekomendasi Level: {tr.rekomendasi_level.replace("-", " ")}
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-700 bg-white/90 p-3.5 rounded-xl border border-emerald-100 leading-relaxed whitespace-pre-line">
                {tr.hasil_observasi_trial ||
                  `Ananda ${tr.nama_anak} telah menyelesaikan sesi Kelas Trial bersama ${tutorName} dengan baik.`}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-emerald-800">
                  {hasRegularChildren ? (
                    <>
                      Jika Bapak/Ibu cocok dan ingin melanjutkan ananda <strong>{tr.nama_anak}</strong> ke{" "}
                      <strong>Program Reguler</strong>, hubungi Admin AHE untuk penempatan kelas tetap.
                    </>
                  ) : (
                    <>
                      Jika Bapak/Ibu cocok dan ingin melanjutkan ananda <strong>{tr.nama_anak}</strong> ke{" "}
                      <strong>Program Reguler</strong>, hubungi Admin AHE untuk penempatan kelas tetap (akun portal ini akan otomatis aktif penuh).
                    </>
                  )}
                </p>
                <a
                  href={`https://wa.me/${settings.kontak_wa}?text=${encodeURIComponent(
                    `Halo Admin AHE Karang Joang, saya orang tua dari ${tr.nama_anak} (${tr.no_registrasi}). Kami sudah melihat hasil observasi Kelas Trial di portal dan ingin konfirmasi lanjut ke kelas Reguler.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 shadow-xs transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Lanjut Daftar Reguler via WA</span>
                </a>
              </div>
            </div>
          ) : isAbsent ? (
            <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-xs text-orange-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <strong className="block mb-0.5">Sesi Trial Belum Terlaksana</strong>
                Ananda {tr.nama_anak} tercatat berhalangan hadir pada jadwal sebelumnya. Silakan hubungi Admin AHE untuk mengatur jadwal ulang 1x sesi trial gratis.
              </div>
              <a
                href={`https://wa.me/${settings.kontak_wa}?text=${encodeURIComponent(
                  `Halo Admin AHE Karang Joang, saya orang tua dari ${tr.nama_anak} (${tr.no_registrasi}). Mohon dibantu penjadwalan ulang sesi Kelas Trial.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shrink-0"
              >
                <span>Minta Jadwal Ulang</span>
              </a>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-violet-50/70 border border-violet-200 text-xs text-violet-900 leading-relaxed">
              <strong className="block mb-1">Informasi Kelas Trial — Ananda {tr.nama_anak}:</strong>
              Ananda sedang dalam tahap <strong>Kelas Trial</strong>. Setelah sesi coba gratis selesai dilaksanakan, hasil observasi kemampuan membaca serta rekomendasi penempatan level dari Tutor akan otomatis tampil di halaman ini.
            </div>
          )}
        </div>
      </div>
    );
  };

  if (activeTrial) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <DashboardHeader
          title={hasRegularChildren ? "Dashboard Perkembangan Belajar" : "Portal Kelas Trial AHE"}
          subtitle={`Jadwal & observasi Kelas Trial ananda ${activeTrial.nama_anak} di ${settings.nama_bimbel}`}
          userName={ortu?.nama || "Orang Tua"}
          userRole="orangtua"
        />
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
          {renderUnifiedSwitcher()}
          {renderTrialCard(activeTrial)}
        </main>
      </div>
    );
  }

  if (!child) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <DashboardHeader
          title="Dashboard Orang Tua"
          subtitle="Monitoring perkembangan ananda"
          userName={ortu?.nama || "Orang Tua"}
          userRole="orangtua"
        />
        <main className="flex-1 p-6 flex items-center justify-center">
          <div className="text-center max-w-md p-8 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <Users className="w-12 h-12 text-purple-600 mx-auto mb-3 opacity-60" />
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Belum Ada Siswa Terdaftar
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Akun Anda belum terhubung dengan peserta didik aktif. Jika baru mendaftar, silakan
              tunggu konfirmasi verifikasi dari tim AHE.
            </p>
            <Link
              href="/daftar"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 text-white font-bold text-xs"
            >
              Daftar Peserta Didik Baru
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // The API returns raw siswa fields — compute derived values safely here
  const absensiList: { id: string; status: string; sesi?: { tanggal?: string; materi?: string } }[] = child.absensi ?? [];
  const nilaiSesiList: {
    id?: string;
    nilai: number;
    mood?: number;
    langkah_selesai?: number[];
    catatan?: string | null;
    video_url?: string | null;
    sesi?: { tanggal?: string; materi?: string; video_url?: string | null };
  }[] = child.nilai_sesi ?? child.nilaiSesi ?? [];

  // Koleksi video rekaman belajar ananda di tiap sesi
  const sessionVideos: {
    id: string;
    materi: string;
    tanggal?: string;
    nilai: number;
    video_url: string;
  }[] = nilaiSesiList
    .filter((ns) => Boolean(ns.video_url || ns.sesi?.video_url))
    .map((ns, idx) => ({
      id: ns.id || `vid-${idx}`,
      materi: ns.sesi?.materi || "Dokumentasi Praktik Membaca",
      tanggal: ns.sesi?.tanggal,
      nilai: ns.nilai,
      video_url: (ns.video_url || ns.sesi?.video_url) as string,
    }));
  const asesmenList: {
    id: string;
    dari_level: string;
    ke_level: string;
    nilai_tertulis: number;
    nilai_praktik: number;
    status: string;
    rekomendasi?: string;
    catatan_evaluasi?: string | null;
    tanggal_persetujuan?: string;
    guru?: { nama: string };
  }[] = child.asesmen ?? [];

  const rataRataNilai =
    nilaiSesiList.length > 0
      ? Math.round(
          nilaiSesiList.reduce((acc, curr) => acc + (curr.nilai || 0), 0) /
            nilaiSesiList.length
        )
      : null;
  const progressIndikatorList: ({ bulan?: string; mengenal_huruf?: number; membaca_suku_kata?: number; membaca_kata?: number; membaca_kalimat?: number; membaca_cerita?: number })[] = child.progress_indikator ?? [];
  const pencapaian: { id: string; nama_badge: string; ikon: string; kategori: string; deskripsi: string; tanggal_raih: string }[] = child.pencapaian ?? [];
  const catatan: { id: string; tanggal: string; catatan: string; tipe: string; guru?: { nama: string } }[] = child.catatan ?? [];
  const kosakataRaw: { id: string; kata: string; kategori?: string; dikuasai: boolean }[] = child.kosakata ?? [];

  // --- Kehadiran (gunakan ringkasan penuh dari backend agar tidak terpotong take(20)) ---
  const summaryAbs = child.kehadiran_summary;
  const totalAbsensi = summaryAbs ? summaryAbs.total : absensiList.length;
  const hadirCount = summaryAbs ? summaryAbs.hadir : absensiList.filter((a) => a.status === "hadir").length;
  const izinCount  = summaryAbs ? summaryAbs.izin : absensiList.filter((a) => a.status === "izin").length;
  const sakitCount = summaryAbs ? summaryAbs.sakit : absensiList.filter((a) => a.status === "sakit").length;
  const alphaCount = summaryAbs ? summaryAbs.alpha : absensiList.filter((a) => a.status === "alpha").length;
  const kehadiran = {
    hadir: hadirCount,
    total: totalAbsensi,
    persentase: summaryAbs
      ? Math.round(summaryAbs.persen)
      : totalAbsensi > 0
      ? Math.round((hadirCount / totalAbsensi) * 100)
      : 0,
    izin:  izinCount,
    sakit: sakitCount,
    alpha: alphaCount,
    riwayat: absensiList.slice(0, 10).map((a) => ({
      id: a.id,
      status: a.status,
      tanggal: a.sesi?.tanggal ? formatIndonesianDate(a.sesi.tanggal) : "-",
      materi: a.sesi?.materi ?? "-",
    })),
  };

  // --- Progress indikator (ambil bulan terbaru) ---
  const latestIndikator = progressIndikatorList[0] ?? {};
  const indikator = {
    bulan: latestIndikator.bulan ?? "-",
    mengenal_huruf:    latestIndikator.mengenal_huruf    ?? 0,
    membaca_suku_kata: latestIndikator.membaca_suku_kata ?? 0,
    membaca_kata:      latestIndikator.membaca_kata      ?? 0,
    membaca_kalimat:   latestIndikator.membaca_kalimat   ?? 0,
    membaca_cerita:    latestIndikator.membaca_cerita    ?? 0,
  };

  // --- Kosakata ---
  const kosakataDict = kosakataRaw.length > 0
    ? kosakataRaw
    : (child.kosakata ?? []);
  const dikuasaiCount = kosakataDict.filter((k: { dikuasai: boolean }) => k.dikuasai).length;
  const kosakata = {
    dikuasai: dikuasaiCount,
    total: kosakataDict.length,
    persen: kosakataDict.length > 0 ? Math.round((dikuasaiCount / kosakataDict.length) * 100) : 0,
    daftar: kosakataDict,
  };

  // --- Stub untuk video & modul (belum ada di API) ---
  const video: unknown[] = [];
  const modul: unknown[] = [];



  const indicatorList = [
    { label: "Mengenal Huruf", val: indikator.mengenal_huruf, color: "bg-purple-600" },
    { label: "Membaca Suku Kata", val: indikator.membaca_suku_kata, color: "bg-fuchsia-600" },
    { label: "Membaca Kata Utuh", val: indikator.membaca_kata, color: "bg-orange-500" },
    { label: "Membaca Kalimat", val: indikator.membaca_kalimat, color: "bg-emerald-600" },
    { label: "Membaca Cerita", val: indikator.membaca_cerita, color: "bg-blue-600" },
  ];


  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <DashboardHeader
        title="Dashboard Perkembangan Belajar"
        subtitle={`Monitoring ananda ${child.nama} di ${settings.nama_bimbel}`}
        userName={ortu?.nama || "Orang Tua"}
        userRole="orangtua"
      />

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* UNIFIED SIBLING SWITCHER (Reguler + Trial dalam 1 bar) */}
        {renderUnifiedSwitcher()}

        {/* HERO CHILD PROFILE BANNER */}
        <div className="bg-linear-to-r from-purple-700 via-fuchsia-600 to-orange-500 rounded-3xl p-6 sm:p-8 text-white shadow-lg shadow-purple-700/15 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-white/20 backdrop-blur-xs border-2 border-white/40 flex items-center justify-center text-2xl font-black text-white shadow-inner shrink-0">
              {child.nama?.charAt(0) || "A"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/25 px-2.5 py-0.5 rounded-full">
                  {String(child.level_saat_ini || "-").replace("-", " ").toUpperCase()}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    child.status === "lulus"
                      ? "bg-amber-400 text-amber-950"
                      : child.status === "nonaktif"
                      ? "bg-slate-900/40 text-slate-200"
                      : "bg-emerald-400/30 text-emerald-100"
                  }`}
                >
                  {child.status === "lulus"
                    ? "LULUS PROGRAM AHE"
                    : `Status: ${String(child.status || "aktif").toUpperCase()}`}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {child.nama}
              </h2>
              <p className="text-xs text-white/85 mt-1">
                {child.status === "lulus" ? (
                  <>
                    Telah menuntaskan bimbingan{child.kelas?.nama ? ` (${child.kelas.nama})` : ""} &bull; Tutor:{" "}
                    {child.tutor?.nama || "Tutor AHE"}
                  </>
                ) : (
                  <>
                    Kelas: {child.kelas?.nama || "Menunggu Penempatan Kelas"} &bull; Tutor:{" "}
                    {child.tutor?.nama || "Belum Ditentukan"}
                  </>
                )}
              </p>
              {child.status === "aktif" && child.kelas && (
                <p className="text-[11px] text-white/80 mt-1 flex items-center gap-1.5 flex-wrap">
                  <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Jadwal:{" "}
                    <strong>
                      {Array.isArray(child.kelas.jadwal_hari) && child.kelas.jadwal_hari.length > 0
                        ? child.kelas.jadwal_hari.join(", ")
                        : "-"}
                    </strong>{" "}
                    &bull;{" "}
                    <strong className="font-mono">
                      {(child.kelas.jam_mulai || "-").slice(0, 5)}–{(child.kelas.jam_selesai || "-").slice(0, 5)} WITA
                    </strong>
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-3 text-center flex-1 md:flex-initial min-w-25">
              <span className="text-[10px] uppercase font-bold text-white/70 block">
                Kehadiran
              </span>
              <span className="text-xl font-black">{kehadiran.persentase}%</span>
            </div>

            <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-3 text-center flex-1 md:flex-initial min-w-25">
              <span className="text-[10px] uppercase font-bold text-white/70 block">
                Kosakata Dikuasai
              </span>
              <span className="text-xl font-black">{kosakata.dikuasai} Kata</span>
            </div>

            <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-3 text-center flex-1 md:flex-initial min-w-25">
              <span className="text-[10px] uppercase font-bold text-white/70 block">
                Rata-rata Nilai
              </span>
              <span className="text-xl font-black">{rataRataNilai !== null ? `${rataRataNilai}` : "-"}</span>
            </div>

            <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-3 text-center flex-1 md:flex-initial min-w-25">
              <span className="text-[10px] uppercase font-bold text-white/70 block">
                Badge Raih
              </span>
              <span className="text-xl font-black">{pencapaian.length} Badge</span>
            </div>
          </div>
        </div>

        {/* 4 MAIN STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Sesi Hadir
              </span>
              <h4 className="text-2xl font-black text-slate-900 mt-1">
                {kehadiran.hadir}{" "}
                <span className="text-xs font-semibold text-slate-400">
                  / {kehadiran.total} Sesi
                </span>
              </h4>
              <span className="text-[11px] text-emerald-600 font-semibold block mt-0.5">
                {kehadiran.izin} Izin • {kehadiran.sakit} Sakit • {kehadiran.alpha} Alpha
              </span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Penguasaan Kosakata
              </span>
              <h4 className="text-2xl font-black text-slate-900 mt-1">
                {kosakata.persen}%
              </h4>
              <span className="text-[11px] text-purple-600 font-semibold block mt-0.5">
                {kosakata.dikuasai} dari {kosakata.total} kata fonik
              </span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-fuchsia-50 text-fuchsia-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Pencapaian & Badge
              </span>
              <h4 className="text-2xl font-black text-slate-900 mt-1">
                {pencapaian.length}
              </h4>
              <span className="text-[11px] text-amber-600 font-semibold block mt-0.5">
                Apresiasi kemajuan anak
              </span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Catatan Guru
              </span>
              <h4 className="text-2xl font-black text-slate-900 mt-1">{catatan.length}</h4>
              <span className="text-[11px] text-slate-500 font-semibold block mt-0.5">
                Evaluasi & saran latihan
              </span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* 2-COLUMN MAIN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: 5 Indikator Progress & Kosakata */}
          <div className="lg:col-span-7 space-y-6">
            {/* 5-Indikator Membaca */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    Grafik 5 Dimensi Kemampuan Membaca
                  </h3>
                  <p className="text-xs text-slate-500">
                    {indikator.bulan && indikator.bulan !== "-"
                      ? `Evaluasi terkini (${indikator.bulan}) berdasarkan pengamatan tutor`
                      : "Belum ada evaluasi bulanan dari tutor"}
                  </p>
                </div>
              </div>

              <div className="space-y-3.5 pt-2">
                {indicatorList.map((ind) => (
                  <div key={ind.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-800">{ind.label}</span>
                      <span className="text-purple-700 font-bold">{ind.val}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${ind.color} transition-all duration-500 rounded-full`}
                        style={{ width: `${ind.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Penilaian Individu & Hasil Belajar Sesi */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-purple-600" />
                    Penilaian Individu Sesi Belajar &amp; Asesmen
                  </h3>
                  <p className="text-xs text-slate-500">
                    Nilai pemahaman materi harian, antusiasme (mood), penguasaan 6 langkah AHE, dan ujian level
                  </p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-full shrink-0 self-start sm:self-auto">
                  Metode 6 Langkah AHE
                </span>
              </div>

              {/* JIKA ADA HASIL ASESMEN KELULUSAN LEVEL */}
              {asesmenList.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Ujian Kenaikan Jenjang (Asesmen)
                  </span>
                  {asesmenList.map((asm) => {
                    const isApproved = asm.status === "disetujui";
                    const isRejected = asm.status === "ditolak";
                    return (
                    <div
                      key={asm.id}
                      className={`p-4 rounded-2xl border text-xs space-y-2 ${
                        isApproved
                          ? "bg-linear-to-r from-emerald-50/80 to-teal-50/60 border-emerald-200/80"
                          : isRejected
                          ? "bg-rose-50/70 border-rose-200/80"
                          : "bg-amber-50/70 border-amber-200/80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              isApproved
                                ? "text-emerald-600"
                                : isRejected
                                ? "text-rose-600"
                                : "text-amber-600"
                            }`}
                          />
                          <span className="font-bold text-slate-900 capitalize">
                            {isApproved
                              ? "Lulus Asesmen"
                              : isRejected
                              ? "Belum Lulus Asesmen"
                              : "Menunggu Verifikasi Asesmen"}
                            : {asm.dari_level} &rarr; {asm.ke_level}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full text-white ${
                            isApproved
                              ? "bg-emerald-600"
                              : isRejected
                              ? "bg-rose-600"
                              : "bg-amber-500"
                          }`}
                        >
                          {asm.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 py-1 text-center">
                        <div className="p-2 rounded-xl bg-white/80 border border-slate-200/70">
                          <span className="text-[10px] text-slate-500 block">Praktik Membaca</span>
                          <span className="text-sm font-extrabold text-emerald-700">{asm.nilai_praktik} / 100</span>
                        </div>
                        <div className="p-2 rounded-xl bg-white/80 border border-slate-200/70">
                          <span className="text-[10px] text-slate-500 block">Tes Tertulis/Fonik</span>
                          <span className="text-sm font-extrabold text-teal-700">{asm.nilai_tertulis} / 100</span>
                        </div>
                        <div className="p-2 rounded-xl bg-white/80 border border-slate-200/70 col-span-2 sm:col-span-1">
                          <span className="text-[10px] text-slate-500 block">Tutor Penguji</span>
                          <span className="text-xs font-bold text-slate-800 line-clamp-1">{asm.guru?.nama || "Tutor AHE"}</span>
                        </div>
                      </div>

                      {asm.catatan_evaluasi && (
                        <p className="text-[11px] text-slate-700 italic bg-white/60 p-2.5 rounded-xl border border-slate-200/60 whitespace-pre-line">
                          &ldquo;{asm.catatan_evaluasi}&rdquo;
                        </p>
                      )}
                    </div>
                    );
                  })}
                </div>
              )}

              {/* DAFTAR EVALUASI SESI HARIAN */}
              <div className="space-y-3 pt-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Evaluasi Sesi Tatap Muka Terbaru
                </span>

                {nilaiSesiList.length === 0 ? (
                  <div className="text-center py-6 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                    <Sparkles className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-slate-700">Belum ada penilaian sesi</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-0.5">
                      Nilai harian, indikator mood, dan capaian langkah fonik ananda akan langsung tampil di sini setelah tutor menyelesaikan KBM.
                    </p>
                  </div>
                ) : (
                  nilaiSesiList.slice(0, 5).map((ns, idx) => {
                    const moodLevel = ns.mood || 3;
                    const moodLabel =
                      moodLevel >= 5
                        ? "Sangat Bersemangat"
                        : moodLevel === 4
                        ? "Fokus & Ceria"
                        : moodLevel === 3
                        ? "Cukup Baik"
                        : moodLevel === 2
                        ? "Perlu Dukungan"
                        : "Kurang Fit";

                    return (
                      <div
                        key={ns.id || idx}
                        className="p-4 rounded-2xl bg-slate-50/80 border border-slate-100 text-xs space-y-2.5 hover:bg-slate-50 transition-colors"
                      >
                        {/* Header Sesi: Tanggal & Nilai */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-bold text-slate-900 block text-xs">
                              {ns.sesi?.materi || "Sesi Bimbingan Membaca"}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {ns.sesi?.tanggal
                                ? new Date(ns.sesi.tanggal).toLocaleDateString("id-ID", {
                                    weekday: "long",
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  })
                                : "Pertemuan Terakhir"}
                            </span>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-100 text-purple-900 font-extrabold text-xs">
                              Nilai: {ns.nilai}
                            </span>
                          </div>
                        </div>

                        {/* Indikator Mood / Antusiasme */}
                        <div className="flex items-center gap-2 text-[11px] bg-white p-2 rounded-xl border border-slate-200/60">
                          <span className="text-slate-400 font-semibold">Mood Belajar:</span>
                          <span className="font-bold text-amber-600 flex items-center gap-0.5">
                            {"★".repeat(moodLevel)}{"☆".repeat(Math.max(0, 5 - moodLevel))}
                          </span>
                          <span className="text-slate-600 font-medium text-[10.5px]">
                            ({moodLabel})
                          </span>
                        </div>

                        {/* 6 Langkah Metode AHE */}
                        {ns.langkah_selesai && ns.langkah_selesai.length > 0 && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                              Langkah AHE Selesai:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {AHE_STEPS.map((step) => {
                                const isDone = ns.langkah_selesai?.includes(step.num);
                                return (
                                  <span
                                    key={step.num}
                                    className={`text-[10px] px-2 py-0.5 rounded-lg font-semibold border ${
                                      isDone
                                        ? "bg-purple-50 text-purple-800 border-purple-200"
                                        : "bg-white text-slate-300 border-slate-100 line-through"
                                    }`}
                                  >
                                    {isDone ? "✓" : "•"} {step.label}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Catatan Sesi dari Guru */}
                        {ns.catatan && (
                          <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100 text-[11px] text-blue-950 flex items-start gap-2">
                            <MessageSquare className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-blue-900 block text-[10px] uppercase">
                                Catatan Tutor:
                              </span>
                              <p className="mt-0.5 leading-relaxed">{ns.catatan}</p>
                            </div>
                          </div>
                        )}

                        {/* Link Video Rekaman Sesi dari Guru */}
                        {(ns.video_url || ns.sesi?.video_url) && (
                          <div className="pt-0.5">
                            <button
                              onClick={() =>
                                setPlayingVideo({
                                  judul: `Rekaman: ${ns.sesi?.materi || "Sesi Belajar"}`,
                                  tanggal: ns.sesi?.tanggal,
                                  url: ns.video_url || ns.sesi?.video_url,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 font-bold text-xs transition-colors cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-rose-600 text-rose-600" />
                              <span>Tonton Video Rekaman Sesi Ini (YouTube)</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Kosakata Mastered Shelf */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-fuchsia-600" />
                    Kosakata yang Dikuasai ({kosakata.dikuasai} Kata)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Kata-kata yang telah lancar dibaca ananda secara mandiri
                  </p>
                </div>
                {kosakata.daftar.length > 10 && (
                  <button
                    onClick={() => setShowAllVocab(!showAllVocab)}
                    className="text-xs font-bold text-purple-600 hover:underline cursor-pointer"
                  >
                    {showAllVocab ? "Ringkas" : "Lihat Semua"}
                  </button>
                )}
              </div>

              {kosakata.daftar.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  Belum ada catatan kosakata yang dikuasai ananda.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 pt-2">
                  {(showAllVocab ? kosakata.daftar : kosakata.daftar.slice(0, 10)).map(
                    (voc: any) => (
                      <span
                        key={voc.id}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                          voc.dikuasai
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {voc.dikuasai && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        {voc.kata}
                      </span>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Galeri Rekaman Video Sesi Belajar Anak */}
            {sessionVideos.length > 0 && (
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Play className="w-4 h-4 text-rose-600 fill-rose-600" />
                      Video Rekaman Sesi Belajar Ananda ({sessionVideos.length} Video)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Dokumentasi otentik saat ananda praktik membaca langsung bersama tutor
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                    YouTube Dokumentasi
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {sessionVideos.map((v) => (
                    <div
                      key={v.id}
                      className="p-4 rounded-2xl bg-linear-to-br from-rose-50/40 via-white to-slate-50 border border-slate-200 flex flex-col justify-between space-y-3 hover:border-rose-300 transition-all shadow-xs"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                          <span className="font-bold uppercase text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                            Nilai: {v.nilai}
                          </span>
                          <span>
                            {v.tanggal
                              ? new Date(v.tanggal).toLocaleDateString("id-ID", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "-"}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-2">
                          {v.materi}
                        </h4>
                      </div>

                      <button
                        onClick={() =>
                          setPlayingVideo({
                            judul: v.materi,
                            tanggal: v.tanggal,
                            url: v.video_url,
                          })
                        }
                        className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        Tonton Video Rekaman
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Badges, Catatan Guru, & Jadwal */}
          <div className="lg:col-span-5 space-y-6">
            {/* Achievement Badges Shelf */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Lemari Prestasi & Badge
              </h3>

              <div className="grid grid-cols-1 gap-2.5">
                {pencapaian.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">
                    Belum ada badge pencapaian. Badge akan otomatis muncul saat ananda lulus level atau meraih prestasi khusus.
                  </p>
                ) : (
                  pencapaian.map((b: any) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200/60 flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 text-lg">
                        {b.ikon || <Star className="w-5 h-5 fill-amber-500 text-amber-500" />}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{b.nama_badge}</h4>
                        <p className="text-[11px] text-slate-600">{b.deskripsi}</p>
                        <span className="text-[10px] text-amber-700 font-semibold block mt-0.5">
                          Diraih pada {formatIndonesianDate(b.tanggal_raih)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Dokumen Rapor & Sertifikat Resmi */}
            <div className="bg-linear-to-br from-purple-900 via-indigo-900 to-purple-800 rounded-3xl p-6 text-white shadow-md space-y-4">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full inline-block mb-1">
                  Dokumen Belajar Resmi
                </span>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Rapor & Sertifikat Ananda
                </h3>
                <p className="text-xs text-white/80 mt-1">
                  Unduh atau cetak laporan hasil belajar fonik dan sertifikat kelulusan jenjang membaca.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <Link
                  href={`/laporan/rapor/${child.id}`}
                  target="_blank"
                  className="px-4 py-2.5 rounded-xl bg-white text-purple-950 font-bold text-xs flex items-center justify-center gap-2 shadow-sm hover:bg-slate-100 transition-colors"
                >
                  <Award className="w-4 h-4 text-purple-600" />
                  Cetak Rapor A4
                </Link>

                <Link
                  href={`/laporan/sertifikat/${child.id}`}
                  target="_blank"
                  className="px-4 py-2.5 rounded-xl bg-amber-400 text-amber-950 font-bold text-xs flex items-center justify-center gap-2 shadow-sm hover:bg-amber-300 transition-colors"
                >
                  <Award className="w-4 h-4" />
                  Cetak Sertifikat Level
                </Link>
              </div>
            </div>

            {/* Catatan Guru Timeline */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                Pesan & Evaluasi dari Tutor
              </h3>

              <div className="space-y-3">
                {catatan.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">Belum ada catatan dari tutor.</p>
                ) : (
                  catatan.map((c: any) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-900">
                          {c.guru?.nama || c.guru_nama || "Tutor AHE"}
                        </span>
                        <span className="text-slate-400">{formatIndonesianDate(c.tanggal)}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{c.catatan}</p>
                      <span className="text-[10px] font-bold uppercase text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md inline-block">
                        {c.tipe}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Riwayat Absensi Terkini */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                Riwayat Sesi Terkini
              </h3>

              <div className="divide-y divide-slate-100 text-xs">
                {kehadiran.riwayat.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">
                    Belum ada riwayat pertemuan sesi belajar yang tercatat.
                  </p>
                ) : (
                  kehadiran.riwayat.map((att: any) => (
                    <div key={att.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 block">{att.materi}</span>
                        <span className="text-[10px] text-slate-400">{att.tanggal}</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          att.status === "hadir"
                            ? "bg-emerald-100 text-emerald-800"
                            : att.status === "izin"
                            ? "bg-amber-100 text-amber-800"
                            : att.status === "sakit"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {att.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* MODAL PEMUTAR VIDEO YOUTUBE DOKUMENTASI SESI */}
        {playingVideo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
            <div className="bg-slate-900 text-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-white/10 flex flex-col">
              <div className="p-4 flex items-center justify-between border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 fill-white" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-white line-clamp-1">
                      {playingVideo.judul}
                    </h4>
                    {playingVideo.tanggal && (
                      <span className="text-[10px] text-white/60 block">
                        Sesi Tanggal:{" "}
                        {new Date(playingVideo.tanggal).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setPlayingVideo(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative aspect-video w-full bg-black">
                {getYouTubeEmbedUrl(playingVideo.url) ? (
                  <iframe
                    src={getYouTubeEmbedUrl(playingVideo.url) || ""}
                    title={playingVideo.judul}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                    <Play className="w-10 h-10 text-rose-500 mb-2 opacity-80" />
                    <p className="text-xs text-white/80 mb-3">
                      Video dapat langsung ditonton melalui tautan berikut:
                    </p>
                    <a
                      href={playingVideo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs inline-flex items-center gap-2"
                    >
                      Buka Video / Browser &rarr;
                    </a>
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-slate-900 border-t border-white/10 flex items-center justify-between text-[11px] text-white/60">
                <span>Dokumentasi Belajar AHE &bull; Privasi Peserta Didik</span>
                <a
                  href={playingVideo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-rose-400 hover:text-rose-300 font-semibold"
                >
                  Buka di YouTube &rarr;
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
