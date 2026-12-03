"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Users, Search, MessageSquare, Loader2, Award, FileText, CheckCircle2 } from "lucide-react";

export default function TutorSiswaPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Quick note modal
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [noteText, setNoteText] = useState("");
  const [noteType, setNoteType] = useState<"progress" | "saran" | "pencapaian">("progress");
  const [submittingNote, setSubmittingNote] = useState(false);
  const [noteSuccess, setNoteSuccess] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [bannerFeedback, setBannerFeedback] = useState<string | null>(null);

  useEffect(() => {
    async function loadStudents() {
      try {
        const token = localStorage.getItem("ahe_token");
        const headers: HeadersInit = { Accept: "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch("/api/siswa", { headers });
        if (res.ok) {
          const json = await res.json();
          const list = json.data?.items || json.data || [];
          setStudents(Array.isArray(list) ? list : []);
        }
      } catch {
        //
      } finally {
        setLoading(false);
      }
    }
    loadStudents();
  }, []);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStudent || !noteText.trim()) return;

    setSubmittingNote(true);
    setNoteError(null);
    try {
      const token = localStorage.getItem("ahe_token");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
        Accept: "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/catatan-guru", {
        method: "POST",
        headers,
        body: JSON.stringify({
          siswa_id: selectedStudent.id,
          catatan: noteText,
          tipe: noteType,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const studentName = selectedStudent.nama;
        setNoteSuccess(true);
        setBannerFeedback(`Catatan evaluasi untuk ${studentName} berhasil dikirim dan telah masuk ke notifikasi Orang Tua!`);
        setTimeout(() => setBannerFeedback(null), 5000);
        setTimeout(() => {
          setSelectedStudent(null);
          setNoteText("");
          setNoteSuccess(false);
        }, 1500);
      } else {
        setNoteError(json.error || json.message || "Gagal mengirim catatan.");
      }
    } catch {
      setNoteError("Terjadi gangguan jaringan saat mengirim catatan.");
    } finally {
      setSubmittingNote(false);
    }
  }

  const filtered = students.filter(
    (s) =>
      (s.nama || "").toLowerCase().includes(search.toLowerCase()) ||
      (s.orangtua?.nama || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-fuchsia-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            Daftar Peserta Didik Binaan
          </h2>
          <p className="text-xs text-slate-500">
            Pantau perkembangan dan kirim catatan kemajuan langsung ke orang tua
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-fuchsia-600 focus:outline-none"
          />
        </div>
      </div>

      {bannerFeedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{bannerFeedback}</span>
          </div>
          <button
            onClick={() => setBannerFeedback(null)}
            className="text-xs font-bold underline ml-4 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-2 shadow-sm">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">
            {search.trim()
              ? "Siswa tidak ditemukan"
              : "Belum ada siswa binaan aktif di kelas Anda"}
          </h3>
          <p className="text-xs text-slate-500">
            {search.trim()
              ? `Tidak ada nama siswa atau wali yang cocok dengan pencarian "${search}".`
              : "Siswa akan tampil otomatis setelah Admin menempatkan peserta didik ke kelas Anda."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-2.5 py-0.5 rounded-full">
                    {s.level_saat_ini || "-"}
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg">
                    {s.kehadiran_persen ?? 100}% Hadir
                  </span>
                </div>

                <div className="flex items-center gap-3 mt-3">
                  <div className="w-12 h-12 rounded-2xl bg-fuchsia-100 text-fuchsia-800 font-extrabold flex items-center justify-center text-base shrink-0">
                    {(s.nama || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 truncate">{s.nama}</h4>
                    <p className="text-[11px] text-slate-500 truncate">
                      Wali: {s.orangtua?.nama || "-"} ({s.orangtua?.no_wa || "-"})
                    </p>
                  </div>
                </div>

                <div className="mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs flex justify-between">
                  <span className="text-slate-500">Kelas:</span>
                  <span className="font-semibold text-slate-800">{s.kelas?.nama || "Belum ada kelas"}</span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-purple-700">
                    Progress: {s.progress_persen ?? 0}%
                  </span>
                  <button
                    onClick={() => {
                      setNoteError(null);
                      setSelectedStudent(s);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-800 font-bold text-xs transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Kirim Catatan
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/laporan/rapor/${s.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-[11px] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-purple-600" />
                    Rapor A4
                  </Link>
                  <Link
                    href={`/laporan/sertifikat/${s.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-semibold text-[11px] transition-colors"
                  >
                    <Award className="w-3.5 h-3.5 text-amber-600" />
                    Sertifikat
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Note Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            {noteSuccess ? (
              <div className="text-center py-6">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2 animate-bounce" />
                <h3 className="text-lg font-bold text-slate-900">Catatan Terkirim!</h3>
                <p className="text-xs text-slate-500">Orang tua akan melihat catatan ini di dashboard mereka.</p>
              </div>
            ) : (
              <form onSubmit={handleAddNote} className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">
                    Tambah Catatan Guru: {selectedStudent.nama}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedStudent(null)}
                    className="text-slate-400 hover:text-slate-600 text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>

                {noteError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    {noteError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Kategori Catatan
                  </label>
                  <select
                    value={noteType}
                    onChange={(e: any) => setNoteType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
                  >
                    <option value="progress">Kemajuan Belajar (Progress)</option>
                    <option value="saran">Saran Latihan di Rumah</option>
                    <option value="pencapaian">Pujian Prestasi / Milestone</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Isi Catatan untuk Orang Tua
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Tuliskan evaluasi perkembangan ananda hari ini..."
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedStudent(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submittingNote}
                    className="px-5 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold text-xs shadow-md disabled:opacity-60 cursor-pointer"
                  >
                    {submittingNote ? "Menyimpan..." : "Kirim Catatan"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
