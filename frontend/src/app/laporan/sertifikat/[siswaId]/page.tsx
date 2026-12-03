"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Printer, ArrowLeft, Award, Loader2 } from "lucide-react";
import { usePublicSettings, formatIndonesianDate } from "@/hooks/usePublicSettings";

export default function SertifikatPrintPage() {
  const params = useParams();
  const siswaId = params.siswaId as string;
  const settings = usePublicSettings();

  const [data, setData] = useState<any | null>(null);
  const [selectedAsesmenId, setSelectedAsesmenId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const token = localStorage.getItem("ahe_token");
        const headers: HeadersInit = { Accept: "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`/api/siswa/${siswaId}`, { headers });
        const json = await res.json();
        if (json.success) {
          setData(json.data);
        }
      } catch (err) {
        console.error("Gagal memuat sertifikat:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [siswaId]);


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <p className="text-sm text-slate-600">Data sertifikat tidak ditemukan.</p>
      </div>
    );
  }

  // Tentukan seluruh asesmen lulus (untuk mendukung pemilihan level bila lulus > 1 jenjang)
  const approvedAsesmenList = Array.isArray(data.asesmen)
    ? data.asesmen.filter((a: any) => a.status === "disetujui")
    : [];
  const approvedAsesmen =
    (selectedAsesmenId
      ? approvedAsesmenList.find((a: any) => a.id === selectedAsesmenId)
      : null) ||
    approvedAsesmenList[0] ||
    null;

  const completedHistory = Array.isArray(data.riwayat_level)
    ? [...data.riwayat_level].reverse().find((r: any) => r.status === "selesai")
    : null;
  const graduatedLevel: string | null =
    approvedAsesmen?.dari_level ||
    completedHistory?.level ||
    (data.status === "lulus" ? data.level_saat_ini : null);

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
    } else if (typeof window !== "undefined") {
      window.close();
    }
  };

  if (!graduatedLevel) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Sertifikat Kelulusan Belum Tersedia</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Ananda <strong>{data.nama}</strong> saat ini masih menempuh level{" "}
            <strong className="uppercase">{String(data.level_saat_ini || "-").replace("-", " ")}</strong>{" "}
            dan belum memiliki asesmen kenaikan level yang disetujui Admin.
          </p>
          <button
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
        </div>
      </div>
    );
  }

  const ttlFormatted = [data.tempat_lahir, formatIndonesianDate(data.tanggal_lahir)]
    .filter((v) => v && v !== "-")
    .join(", ");
  const certDateStr = approvedAsesmen?.tanggal_persetujuan
    ? formatIndonesianDate(approvedAsesmen.tanggal_persetujuan)
    : completedHistory?.tanggal_selesai
    ? formatIndonesianDate(completedHistory.tanggal_selesai)
    : new Date().toLocaleDateString("id-ID", { dateStyle: "long" });
  const certYear = approvedAsesmen?.tanggal_persetujuan
    ? String(approvedAsesmen.tanggal_persetujuan).slice(0, 4)
    : String(new Date().getFullYear());

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 print:bg-white print:p-0">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm;
          }
        }
      `}</style>
      {/* Top action bar (hidden on print) */}
      <div className="max-w-4xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>

        <div className="flex items-center gap-2.5">
          {approvedAsesmenList.length > 1 && (
            <select
              value={approvedAsesmen?.id || ""}
              onChange={(e) => setSelectedAsesmenId(e.target.value)}
              className="text-xs font-semibold border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-800"
              title="Pilih Sertifikat Level Kelulusan"
            >
              {approvedAsesmenList.map((a: any) => (
                <option key={a.id} value={a.id}>
                  Lulus {String(a.dari_level || "").replace("-", " ").toUpperCase()} ({formatIndonesianDate(a.tanggal_persetujuan)})
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md cursor-pointer transition-all"
          >
            <Printer className="w-4 h-4" />
            Cetak Sertifikat / Simpan PDF
          </button>
        </div>
      </div>

      {/* Certificate Frame (Landscape orientation) */}
      <div className="max-w-4xl mx-auto bg-white p-8 sm:p-14 rounded-3xl shadow-lg border-8 border-double border-amber-300 relative overflow-hidden print:border-8 print:shadow-none print:rounded-none">
        {/* Decorative corner patterns */}
        <div className="absolute top-2 left-2 w-12 h-12 border-t-2 border-l-2 border-amber-500" />
        <div className="absolute top-2 right-2 w-12 h-12 border-t-2 border-r-2 border-amber-500" />
        <div className="absolute bottom-2 left-2 w-12 h-12 border-b-2 border-l-2 border-amber-500" />
        <div className="absolute bottom-2 right-2 w-12 h-12 border-b-2 border-r-2 border-amber-500" />

        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-amber-100 text-amber-600 mx-auto shadow-inner">
            <Award className="w-8 h-8" />
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-widest font-extrabold text-amber-700 mb-1">
              {settings.nama_bimbel}
            </h4>
            <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900 tracking-wide uppercase">
              SERTIFIKAT KELULUSAN
            </h1>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Nomor: AHE-KJ/SERT/{certYear}/{data.id.substring(4)}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 italic max-w-lg mx-auto pt-2">
            Dengan bangga dan penuh apresiasi memberikan sertifikat penghargaan kelulusan kepada:
          </p>

          {/* Student Name */}
          <div className="py-2">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-purple-900 tracking-tight underline decoration-amber-400 decoration-4 underline-offset-8">
              {data.nama}
            </h2>
            <p className="text-xs text-slate-500 mt-3 font-mono">
              Tempat, Tanggal Lahir: {ttlFormatted || "-"}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 max-w-xl mx-auto leading-relaxed">
            Telah dinyatakan <strong>LULUS DENGAN PREDIKAT BAIK</strong> pada tahapan kurikulum membaca:
          </p>

          <div className="inline-block bg-linear-to-r from-purple-100 via-fuchsia-100 to-orange-100 border border-purple-200 px-6 py-2 rounded-2xl">
            <span className="text-base font-extrabold uppercase text-purple-900 tracking-wider">
              {graduatedLevel.replace("-", " ").toUpperCase()}
            </span>
          </div>

          {approvedAsesmen && (
            <p className="text-xs text-slate-600 font-semibold">
              Nilai Praktik: {approvedAsesmen.nilai_praktik}/100 &bull; Nilai Tertulis: {approvedAsesmen.nilai_tertulis}/100
            </p>
          )}

          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Semoga ilmu yang didapat menjadi fondasi kecintaan membaca sepanjang hayat bagi ananda.
          </p>

          {/* Signatures */}
          <div className="pt-10 grid grid-cols-2 gap-8 text-xs text-center max-w-lg mx-auto">
            <div>
              <p className="text-slate-500 mb-14">
                Balikpapan, {certDateStr}
                <br />
                <strong>Tutor Pengajar,</strong>
              </p>
              <p className="font-bold text-slate-900 underline">
                {approvedAsesmen?.guru?.nama || data.kelas?.guru?.nama || data.kelas?.guru_nama || "Tutor AHE"}
              </p>
            </div>

            <div>
              <p className="text-slate-500 mb-14">
                Mengetahui,
                <br />
                <strong>Kepala Unit,</strong>
              </p>
              <p className="font-bold text-slate-900 underline">{settings.kepala_unit}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
