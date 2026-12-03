"use client";

import React, { useState, useEffect } from "react";
import {
  Award,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Sparkles,
} from "lucide-react";

interface SiswaItem {
  id: string;
  nama: string;
  level_saat_ini: string;
}

const LEVEL_CHECKLISTS: Record<string, string[]> = {
  "pra-membaca": [
    "Mengenal & membedakan huruf vokal (a, i, u, e, o) secara visual dan bunyi",
    "Mengenal huruf konsonan dasar tanpa tertukar bentuk (b-d, p-q)",
    "Mampu menirukan dan merangkai bunyi fonik suku kata terbuka (ba-bi-bu-be-bo)",
    "Fokus mengikuti 6 langkah belajar AHE dengan arahan minimal",
  ],
  "level-1": [
    "Lancar membaca kombinasi suku kata terbuka (CV) tanpa mengeja terputus",
    "Mampu membaca minimal 15 kata 2 suku kata sederhana secara mandiri",
    "Membedakan bunyi akhiran konsonan sederhana (k, m, n, s, t)",
    "Mampu menyalin dan menuliskan suku kata yang didiktekan",
  ],
  "level-2": [
    "Lancar membaca kata utuh 2–3 suku kata termasuk suku kata tertutup (CVC)",
    "Menguasai bunyi diftong & gabungan huruf (ng, ny, kh, sy)",
    "Membaca frasa 2–3 kata dengan jeda yang tepat tanpa tersendat",
    "Memahami arti kosakata sederhana yang dibaca",
  ],
  "level-3": [
    "Lancar membaca kalimat pendek 5–8 kata dengan intonasi wajar",
    "Memperhatikan tanda baca dasar (titik, koma, tanda tanya)",
    "Mampu menjawab pertanyaan sederhana dari kalimat yang dibaca",
    "Membaca nyaring dengan volume dan artikulasi jelas",
  ],
  lanjutan: [
    "Lancar membaca paragraf dan cerita anak 1 halaman penuh secara mandiri",
    "Memahami alur, tokoh, dan isi pokok cerita yang telah dibaca",
    "Membaca dengan intonasi ekspresif sesuai tanda baca",
    "Siap lulus program bimbingan membaca AHE Karang Joang",
  ],
};

function formatDateIndo(dateStr?: string | null): string {
  if (!dateStr) return "";
  const clean = dateStr.slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return dateStr;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  const m = parseInt(parts[1], 10);
  return `${parseInt(parts[2], 10)} ${months[m - 1] || parts[1]} ${parts[0]}`;
}

export default function TutorAsesmenPage() {
  const [students, setStudents] = useState<SiswaItem[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [dariLevel, setDariLevel] = useState("pra-membaca");
  const [keLevel, setKeLevel] = useState("level-1");
  const [nilaiTertulis, setNilaiTertulis] = useState(85);
  const [nilaiPraktik, setNilaiPraktik] = useState(90);
  const [catatan, setCatatan] = useState("");
  const [rekomendasi, setRekomendasi] = useState<"lulus" | "belum-siap">("lulus");

  const [checklists, setChecklists] = useState<string[]>(LEVEL_CHECKLISTS["pra-membaca"]);

  const [asesmenList, setAsesmenList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const levels = [
    { id: "pra-membaca", name: "Pra Membaca (Level 0)" },
    { id: "level-1", name: "Level 1 (Suku Kata)" },
    { id: "level-2", name: "Level 2 (Kata Utuh)" },
    { id: "level-3", name: "Level 3 (Kalimat)" },
    { id: "lanjutan", name: "Level Lanjutan (Cerita)" },
  ];
  const targetLevels = [
    ...levels,
    { id: "lulus", name: "Lulus Program AHE (Selesai Semua Level)" },
  ];

  const normalizeLevelSlug = (raw?: string) => {
    const v = (raw || "").toLowerCase().trim();
    if (v === "pra membaca" || v === "level 0") return "pra-membaca";
    if (v === "level 1" || v === "membaca level 1") return "level-1";
    if (v === "level 2" || v === "membaca level 2") return "level-2";
    if (v === "level 3" || v === "membaca level 3") return "level-3";
    if (v === "level 4" || v === "membaca lanjutan") return "lanjutan";
    return v || "pra-membaca";
  };

  useEffect(() => {
    async function loadData() {
      try {
        const token = localStorage.getItem("ahe_token");
        const headers: HeadersInit = { Accept: "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const [sRes, aRes] = await Promise.all([
          fetch("/api/siswa", { headers }).then((r) => r.json()),
          fetch("/api/asesmen", { headers }).then((r) => r.json()),
        ]);

        const studentList = sRes.data?.items || sRes.data || [];
        if (Array.isArray(studentList) && studentList.length > 0) {
          setStudents(studentList);
          setSelectedStudentId(studentList[0].id);
          setDariLevel(studentList[0].level_saat_ini);
        }
        const asesmenItems = aRes.data || aRes || [];
        if (Array.isArray(asesmenItems)) {
          setAsesmenList(asesmenItems);
        }
      } catch {
        setError("Gagal memuat data asesmen.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    const s = students.find((item) => item.id === selectedStudentId);
    if (s) {
      const normalized = normalizeLevelSlug(s.level_saat_ini);
      setDariLevel(normalized);
      setChecklists(LEVEL_CHECKLISTS[normalized] || []);
      // Auto-suggest next level (termasuk 'lulus' untuk level Lanjutan)
      const idx = levels.findIndex((lvl) => lvl.id === normalized);
      if (idx !== -1 && idx < levels.length - 1) {
        setKeLevel(levels[idx + 1].id);
      } else if (normalized === "lanjutan") {
        setKeLevel("lulus");
      } else {
        setKeLevel("");
      }
    }
  }, [selectedStudentId, students]);

  function toggleChecklistItem(item: string) {
    setChecklists((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStudentId) {
      setError("Belum ada siswa aktif yang dipilih.");
      return;
    }
    if (!keLevel) {
      setError("Siswa ini sudah berada di jenjang akhir dan tidak memiliki target kenaikan level lagi.");
      return;
    }
    if (!catatan.trim()) {
      setError("Catatan evaluasi penguji wajib diisi.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const token = localStorage.getItem("ahe_token");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
        Accept: "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/asesmen", {
        method: "POST",
        headers,
        body: JSON.stringify({
          siswa_id: selectedStudentId,
          dari_level: dariLevel,
          ke_level: keLevel,
          nilai_tertulis: nilaiTertulis,
          nilai_praktik: nilaiPraktik,
          checklist_indikator: checklists,
          catatan,
          rekomendasi,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || json.message || "Gagal mengirim pengajuan asesmen.");
      } else {
        setSuccess(
          "Pengajuan asesmen kenaikan level berhasil dikirim ke Administrator untuk persetujuan resmi."
        );
        setCatatan("");
        // Reload list
        const aRes = await fetch("/api/asesmen", { headers }).then((r) => r.json());
        const asesmenItems = aRes.data || aRes || [];
        if (Array.isArray(asesmenItems)) setAsesmenList(asesmenItems);
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-fuchsia-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900">
          Asesmen & Pengajuan Kenaikan Level
        </h2>
        <p className="text-xs text-slate-500">
          Uji kompetensi membaca anak hebat dan ajukan kelulusan jenjang untuk diverifikasi Admin
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p>{success}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Pengajuan */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Award className="w-4 h-4 text-fuchsia-600" />
            Formulir Evaluasi Asesmen
          </h3>

          {students.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Award className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">Belum ada siswa binaan aktif</h4>
              <p className="text-xs text-slate-500">
                Formulir pengajuan kenaikan level akan aktif setelah Admin menempatkan siswa ke kelas Anda.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Pilih Peserta Didik *
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} (Level saat ini: {(s.level_saat_ini || "-").toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Dari Level Asal (Otomatis)
                  </label>
                  <select
                    value={dariLevel}
                    disabled
                    className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold cursor-not-allowed"
                  >
                    {targetLevels.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        {lvl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Target Kenaikan Level *
                  </label>
                  {(() => {
                    const currentIdx = levels.findIndex((lvl) => lvl.id === dariLevel);
                    const allowedTargets =
                      currentIdx === -1
                        ? []
                        : targetLevels.filter((lvl, idx) => {
                            if (lvl.id === "lulus") return dariLevel === "lanjutan";
                            return idx > currentIdx;
                          });
                    if (allowedTargets.length === 0) {
                      return (
                        <div className="px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-500 font-semibold">
                          Siswa sudah mencapai jenjang akhir
                        </div>
                      );
                    }
                    return (
                      <select
                        value={keLevel}
                        onChange={(e) => setKeLevel(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-fuchsia-700 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
                      >
                        {allowedTargets.map((lvl) => (
                          <option key={lvl.id} value={lvl.id}>
                            {lvl.name}
                          </option>
                        ))}
                      </select>
                    );
                  })()}
                </div>
              </div>

              {/* Checklist Indikator Kompetensi Level */}
              {(LEVEL_CHECKLISTS[dariLevel]?.length ?? 0) > 0 && (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-fuchsia-600" />
                      Checklist Indikator Kompetensi ({dariLevel.toUpperCase()})
                    </label>
                    <span className="text-[11px] font-bold text-fuchsia-700 bg-fuchsia-50 px-2 py-0.5 rounded-full">
                      {checklists.length} / {LEVEL_CHECKLISTS[dariLevel].length} terpenuhi
                    </span>
                  </div>
                  <div className="space-y-2">
                    {LEVEL_CHECKLISTS[dariLevel].map((item) => {
                      const checked = checklists.includes(item);
                      return (
                        <label
                          key={item}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                            checked
                              ? "bg-white border-fuchsia-300 text-slate-800 font-medium"
                              : "bg-slate-50/70 border-slate-200 text-slate-500 hover:bg-white"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleChecklistItem(item)}
                            className="mt-0.5 accent-fuchsia-600 w-4 h-4 rounded shrink-0 cursor-pointer"
                          />
                          <span>{item}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold text-slate-700 uppercase">
                      Nilai Ujian Tertulis / Lembar Kerja:
                    </label>
                    <span className="text-xs font-black text-fuchsia-600">{nilaiTertulis}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={nilaiTertulis}
                    onChange={(e) => setNilaiTertulis(Number(e.target.value))}
                    className="w-full accent-fuchsia-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold text-slate-700 uppercase">
                      Nilai Praktik Membaca Nyaring:
                    </label>
                    <span className="text-xs font-black text-fuchsia-600">{nilaiPraktik}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={nilaiPraktik}
                    onChange={(e) => setNilaiPraktik(Number(e.target.value))}
                    className="w-full accent-fuchsia-600 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Rekomendasi Tutor Penguji *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`p-3 rounded-2xl border text-center font-bold text-xs cursor-pointer transition-all ${
                      rekomendasi === "lulus"
                        ? "bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="rekomendasi"
                      value="lulus"
                      checked={rekomendasi === "lulus"}
                      onChange={() => setRekomendasi("lulus")}
                      className="sr-only"
                    />
                    ✓ Direkomendasikan Lulus Level
                  </label>

                  <label
                    className={`p-3 rounded-2xl border text-center font-bold text-xs cursor-pointer transition-all ${
                      rekomendasi === "belum-siap"
                        ? "bg-amber-50 border-amber-500 text-amber-800 shadow-xs"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="rekomendasi"
                      value="belum-siap"
                      checked={rekomendasi === "belum-siap"}
                      onChange={() => setRekomendasi("belum-siap")}
                      className="sr-only"
                    />
                    Perlu Pengayaan Tambahan
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Catatan Komprehensif Asesmen *
                </label>
                <textarea
                  rows={3}
                  required
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Uraikan kemajuan penguasaan bunyi fonik, kefasihan membaca kata, dan kesiapan ananda naik ke level berikutnya..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting || !keLevel}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold text-xs shadow-md disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Kirim Pengajuan Asesmen</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Riwayat Pengajuan Status */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-600" />
            Status Pengajuan Terbaru
          </h3>

          {asesmenList.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">Belum ada asesmen yang diajukan.</p>
          ) : (
            <div className="space-y-3">
              {asesmenList.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 truncate">{item.siswa?.nama || "Siswa"}</span>
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                        item.status === "disetujui"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.status === "menunggu"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
                    <span>
                      {item.dari_level} → <strong className="text-purple-700">{item.ke_level}</strong>
                    </span>
                    {item.tanggal_pengajuan && (
                      <span className="text-[10px] text-slate-400">
                        {formatDateIndo(item.tanggal_pengajuan)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500">
                    <span>
                      Nilai: {item.nilai_tertulis} (Tulis), {item.nilai_praktik} (Praktik)
                    </span>
                    {item.rekomendasi && (
                      <span
                        className={`font-bold px-1.5 py-0.5 rounded ${
                          item.rekomendasi === "lulus"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {item.rekomendasi === "lulus" ? "Rekomendasi Lulus" : "Perlu Pengayaan"}
                      </span>
                    )}
                  </div>
                  {item.catatan_evaluasi && (
                    <p
                      className={`text-[11px] whitespace-pre-line pt-1.5 mt-1 border-t ${
                        item.status === "ditolak"
                          ? "border-rose-200 text-rose-700 font-medium"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      {item.catatan_evaluasi}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
