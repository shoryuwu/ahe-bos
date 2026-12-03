"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Calendar, Clock, PenTool, ArrowRight, Loader2, Sparkles, ClipboardCheck, CheckCircle2 } from "lucide-react";

interface TrialScheduleItem {
  id: string;
  no_registrasi: string;
  nama_anak: string;
  nama_ortu: string;
  program_nama?: string;
  program_diminati?: string;
  tanggal_trial?: string | null;
  jam_trial?: string | null;
  status_trial?: string | null;
  rekomendasi_level?: string | null;
  hasil_observasi_trial?: string | null;
  catatan_khusus?: string | null;
}

export default function TutorJadwalPage() {
  const [classes, setClasses] = useState<{
    id: string;
    nama: string;
    program: { id: string; nama: string; kode?: string; icon?: string } | null;
    jam_mulai: string;
    jam_selesai: string;
    kapasitas: number;
    jadwal_hari: string[];
    siswa: { id: string; nama: string; level_saat_ini?: string }[];
  }[]>([]);
  const [trialList, setTrialList] = useState<TrialScheduleItem[]>([]);
  const [substituteList, setSubstituteList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [observeModal, setObserveModal] = useState<TrialScheduleItem | null>(null);
  const [observeForm, setObserveForm] = useState({
    status_trial: "selesai",
    rekomendasi_level: "pra-membaca",
    hasil_observasi_trial: "",
  });
  const [savingObserve, setSavingObserve] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    try {
      const token = localStorage.getItem("ahe_token");
      const headers: HeadersInit = { Accept: "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/dashboard/tutor/jadwal", { headers });
      if (res.ok) {
        const json = await res.json();
        const list = json.kelas || json.data || [];
        setClasses(Array.isArray(list) ? list : []);
        setTrialList(Array.isArray(json.trial_terjadwal) ? json.trial_terjadwal : []);
        setSubstituteList(Array.isArray(json.sesi_pengganti) ? json.sesi_pengganti : []);
      }
    } catch {
      //
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  async function handleSubmitObservation(e: React.FormEvent) {
    e.preventDefault();
    if (!observeModal) return;
    setSavingObserve(true);
    setFeedback(null);
    try {
      const token = localStorage.getItem("ahe_token");
      const payload =
        observeForm.status_trial === "tidak_hadir"
          ? { status_trial: "tidak_hadir", rekomendasi_level: null, hasil_observasi_trial: null }
          : observeForm;
      const res = await fetch(`/api/pendaftaran/${observeModal.id}/observasi-trial`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setFeedback(`Hasil observasi trial ${observeModal.nama_anak} berhasil dikirim ke Admin.`);
        setObserveModal(null);
        loadSchedule();
      } else {
        setFeedback(`ERROR: ${json.error || json.message || "Gagal menyimpan hasil observasi trial."}`);
      }
    } catch {
      setFeedback("ERROR: Gagal terhubung ke server saat menyimpan observasi trial.");
    } finally {
      setSavingObserve(false);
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            Jadwal Mengajar Tutor
          </h2>
          <p className="text-xs text-slate-500">
            Kalender dan daftar alokasi kelas bimbingan aktif Anda
          </p>
        </div>
        <Link
          href="/tutor/input-sesi"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold text-xs shadow-md transition-all"
        >
          <PenTool className="w-4 h-4" />
          <span>Input Sesi KBM</span>
        </Link>
      </div>

      {feedback && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-xl">
          <div
            role="alert"
            className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 shadow-xl ${
              feedback.startsWith("ERROR:")
                ? "bg-rose-50 border-rose-300 text-rose-900"
                : "bg-emerald-50 border-emerald-300 text-emerald-900"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback.replace(/^ERROR:\s*/, "")}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-bold underline cursor-pointer shrink-0"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Jadwal Sesi Kelas Trial & Asesmen Awal */}
      {trialList.length > 0 && (
        <div className="bg-violet-50/70 rounded-3xl p-6 border border-violet-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-violet-950 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600" />
                Jadwal Kelas Trial & Asesmen Awal ({trialList.length})
              </h3>
              <p className="text-xs text-violet-700">
                Catat hasil observasi kemampuan baca & rekomendasi level awal setelah sesi trial selesai
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {trialList.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl p-4 border border-violet-200/80 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full">
                      {t.no_registrasi}
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 mt-1">{t.nama_anak}</h4>
                    <p className="text-[11px] text-slate-500">Wali: {t.nama_ortu} &bull; Minat: {t.program_nama || t.program_diminati}</p>
                    {t.catatan_khusus && (
                      <p className="text-[11px] text-violet-900 bg-violet-50 border border-violet-100 rounded-lg px-2 py-1 mt-1">
                        {t.catatan_khusus}
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                      t.status_trial === "selesai"
                        ? "bg-teal-100 text-teal-800"
                        : t.status_trial === "tidak_hadir"
                        ? "bg-orange-100 text-orange-800"
                        : "bg-violet-100 text-violet-800"
                    }`}
                  >
                    {t.status_trial === "selesai"
                      ? "Selesai Observasi"
                      : t.status_trial === "tidak_hadir"
                      ? "Tidak Hadir"
                      : "Terjadwal"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-violet-600" />
                    {t.tanggal_trial
                      ? new Date(t.tanggal_trial).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "-"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-violet-600" />
                    {t.jam_trial || "-"} WITA
                  </span>
                </div>

                {t.rekomendasi_level && (
                  <div className="p-2 rounded-xl bg-teal-50 border border-teal-100 text-[11px] text-teal-900">
                    Rekomendasi Level: <strong className="uppercase">{t.rekomendasi_level}</strong>
                    {t.hasil_observasi_trial && <p className="text-slate-600 mt-0.5 italic">{t.hasil_observasi_trial}</p>}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setObserveModal(t);
                      setObserveForm({
                        status_trial: t.status_trial === "tidak_hadir" ? "tidak_hadir" : "selesai",
                        rekomendasi_level: t.rekomendasi_level || "pra-membaca",
                        hasil_observasi_trial: t.hasil_observasi_trial || "",
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>{t.status_trial === "selesai" ? "Perbarui Observasi" : "Input Observasi & Level"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Jadwal Penugasan Tutor Pengganti */}
      {substituteList.length > 0 && (
        <div className="bg-amber-50/80 rounded-3xl p-6 border border-amber-200 space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-amber-950 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-700" />
              Penugasan Tutor Pengganti ({substituteList.length})
            </h3>
            <p className="text-xs text-amber-800">
              Anda ditugaskan menggantikan sesi belajar berikut. Klik tombol input untuk mencatat absensi &amp; nilai sesi.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {substituteList.map((sp) => (
              <div
                key={sp.id}
                className="bg-white rounded-2xl p-4 border border-amber-200 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Tutor Pengganti
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                      {sp.kelas?.nama || "Kelas"}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Menggantikan: {sp.guru?.nama || "-"} &bull; {sp.kelas?.program?.nama || "-"}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-700">
                    {String(sp.tanggal || "").slice(0, 10)}
                  </span>
                </div>
                <div className="text-xs text-slate-600 flex items-center justify-between pt-2 border-t border-slate-100">
                  <span>
                    {sp.kelas?.jam_mulai || "-"} – {sp.kelas?.jam_selesai || "-"} WITA
                  </span>
                  <Link
                    href={`/tutor/input-sesi?kelas_id=${sp.kelas_id}&tanggal=${String(sp.tanggal || "").slice(0, 10)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                  >
                    <span>Input Sesi Pengganti</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {classes.length === 0 && trialList.length === 0 && substituteList.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800">Belum Ada Jadwal Mengajar</p>
          <p className="text-xs text-slate-500">
            Jadwal kelas reguler, sesi trial, maupun penugasan pengganti dari Admin akan tampil otomatis di halaman ini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {classes.map((cls) => (
            <div
              key={cls.id}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">
                  {cls.program?.nama ?? "-"}
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="w-4 h-4 text-purple-600" />
                  <span>
                    {cls.jam_mulai} - {cls.jam_selesai} WITA
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{cls.nama}</h3>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(cls.jadwal_hari ?? []).map((h: string) => (
                    <span
                      key={h}
                      className="text-xs font-medium bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>

              {/* List of enrolled students in this class */}
              <div className="pt-2">
                <span className="text-xs font-bold text-slate-700 block mb-2">
                  Daftar Peserta Didik ({cls.siswa?.length ?? 0} / {cls.kapasitas}):
                </span>
                {(cls.siswa?.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada siswa di kelas ini.</p>
                ) : (
                  <div className="space-y-1.5">
                    {(cls.siswa ?? []).map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-50 text-xs font-medium text-slate-800"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-[10px]">
                            {st.nama.charAt(0)}
                          </div>
                          <span>{st.nama}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 uppercase">{st.level_saat_ini ?? "-"}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                <Link
                  href={`/tutor/input-sesi?kelas_id=${cls.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-fuchsia-600 hover:text-fuchsia-700"
                >
                  Mulai Catat Sesi Kelas Ini
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Input Observasi Trial oleh Tutor */}
      {observeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <form onSubmit={handleSubmitObservation} className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Observasi & Asesmen Awal Trial</h3>
              <p className="text-xs text-slate-500">
                Calon siswa: <strong>{observeModal.nama_anak}</strong> ({observeModal.no_registrasi})
              </p>

              <div className="text-xs">
                <label className="block font-semibold text-slate-700 mb-1">Kehadiran Sesi Trial *</label>
                <select
                  value={observeForm.status_trial}
                  onChange={(e) => setObserveForm({ ...observeForm, status_trial: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  <option value="selesai">Hadir & Selesai Observasi</option>
                  <option value="tidak_hadir">Tidak Hadir</option>
                </select>
              </div>

              {observeForm.status_trial === "selesai" && (
                <>
                  <div className="text-xs">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Rekomendasi Penempatan Level *
                    </label>
                    <select
                      value={observeForm.rekomendasi_level}
                      onChange={(e) =>
                        setObserveForm({ ...observeForm, rekomendasi_level: e.target.value })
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
                      value={observeForm.hasil_observasi_trial}
                      onChange={(e) =>
                        setObserveForm({ ...observeForm, hasil_observasi_trial: e.target.value })
                      }
                      placeholder="Tuliskan hasil asesmen awal pengenalan huruf, fokus, dan kesiapan belajar anak..."
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setObserveModal(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingObserve}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
                >
                  {savingObserve ? "Menyimpan..." : "Kirim ke Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
