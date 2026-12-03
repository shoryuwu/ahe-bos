"use client";

import React, { useState } from "react";
import {
  Users,
  Phone,
  CheckCircle,
  Clock3,
  Calendar,
  ClipboardCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PendaftaranItem, WaitingListItem, KelasAdminItem } from "@/types/admin";

interface PendaftaranTabProps {
  pendaftaranList: PendaftaranItem[];
  waitingList: WaitingListItem[];
  kelasList: KelasAdminItem[];
  pendaftaranSubtab: "berkas" | "waiting-list";
  setPendaftaranSubtab: (subtab: "berkas" | "waiting-list") => void;
  onOpenAcceptModal: (pendaftaran: PendaftaranItem) => void;
  onOpenScheduleTrialModal: (pendaftaran: PendaftaranItem) => void;
  onOpenObserveTrialModal: (pendaftaran: PendaftaranItem) => void;
  onAddToWaitingList: (pendaftaran: PendaftaranItem) => void;
  onRejectRegistration: (id: string) => void;
  onOpenAssignWaitingListModal: (wlItem: WaitingListItem) => void;
  onDeleteWaitingList: (id: string) => void;
}

export function PendaftaranTab({
  pendaftaranList,
  waitingList,
  pendaftaranSubtab,
  setPendaftaranSubtab,
  onOpenAcceptModal,
  onOpenScheduleTrialModal,
  onOpenObserveTrialModal,
  onAddToWaitingList,
  onRejectRegistration,
  onOpenAssignWaitingListModal,
  onDeleteWaitingList,
}: PendaftaranTabProps) {
  const [tipeFilter, setTipeFilter] = useState<"semua" | "reguler" | "trial">("semua");

  const isTrialReg = (p: PendaftaranItem) =>
    p.tipe_pendaftaran === "trial" || p.no_registrasi?.startsWith("TRL-");

  const trialCount = pendaftaranList.filter(isTrialReg).length;
  const regulerCount = pendaftaranList.length - trialCount;

  const filteredPendaftaran = pendaftaranList.filter((p) => {
    if (tipeFilter === "trial") return isTrialReg(p);
    if (tipeFilter === "reguler") return !isTrialReg(p);
    return true;
  });

  const getStatusBadge = (p: PendaftaranItem) => {
    const isTrial = isTrialReg(p);
    if (isTrial && p.status === "diproses") {
      if (p.status_trial === "terjadwal") {
        return (
          <Badge variant="outline" className="bg-violet-50 text-violet-800 border-violet-200 font-bold uppercase text-[10px]">
            Trial Terjadwal
          </Badge>
        );
      }
      if (p.status_trial === "selesai") {
        return (
          <Badge variant="outline" className="bg-teal-50 text-teal-800 border-teal-200 font-bold uppercase text-[10px]">
            Trial Selesai (Siap Konversi)
          </Badge>
        );
      }
      if (p.status_trial === "tidak_hadir") {
        return (
          <Badge variant="outline" className="bg-orange-50 text-orange-800 border-orange-200 font-bold uppercase text-[10px]">
            Trial Tidak Hadir
          </Badge>
        );
      }
    }

    switch (p.status) {
      case "diterima":
        return (
          <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 font-bold uppercase text-[10px]">
            {isTrial ? "Dikonversi Reguler" : "Diterima"}
          </Badge>
        );
      case "ditolak":
        return (
          <Badge variant="outline" className="bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 font-bold uppercase text-[10px]">
            Ditolak
          </Badge>
        );
      case "ditunda":
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 font-bold uppercase text-[10px]">
            Waiting List
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-bold uppercase text-[10px]">
            {isTrial ? "Menunggu Jadwal Trial" : p.status || "Menunggu"}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-foreground">
            Penerimaan Siswa Baru, Kelas Trial & Antrean
          </h3>
          <p className="text-xs text-muted-foreground">
            Verifikasi pendaftaran reguler, jadwalkan sesi Kelas Trial & asesmen awal, serta kelola waiting list
          </p>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex items-center gap-1 bg-muted p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setPendaftaranSubtab("berkas")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              pendaftaranSubtab === "berkas"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Berkas Masuk ({pendaftaranList.length})
          </button>
          <button
            type="button"
            onClick={() => setPendaftaranSubtab("waiting-list")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              pendaftaranSubtab === "waiting-list"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Waiting List</span>
            {waitingList.length > 0 && (
              <span className="w-5 h-5 rounded-full bg-ahe-orange text-white font-black text-[10px] flex items-center justify-center">
                {waitingList.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {pendaftaranSubtab === "berkas" && (
        <div className="space-y-3">
          {/* Filter Tipe: Semua / Reguler / Kelas Trial */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "semua", label: `Semua Berkas (${pendaftaranList.length})` },
                { id: "reguler", label: `Reguler (${regulerCount})` },
                { id: "trial", label: `Kelas Trial (${trialCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTipeFilter(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  tipeFilter === opt.id
                    ? opt.id === "trial"
                      ? "bg-violet-600 text-white border-violet-600"
                      : "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

        <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10.5px] font-semibold tracking-wider">
                <tr>
                  <th className="px-5 py-3">No. Reg & Tipe</th>
                  <th className="px-5 py-3">Calon Siswa</th>
                  <th className="px-5 py-3">Wali Murid & Kontak</th>
                  <th className="px-5 py-3">Program & Info Trial</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredPendaftaran.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="font-semibold text-xs text-foreground">Belum ada berkas pendaftaran</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Semua berkas via formulir PPDB online akan muncul di sini</p>
                    </td>
                  </tr>
                ) : (
                  filteredPendaftaran.map((p) => {
                    const isTrial = isTrialReg(p);
                    return (
                    <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono font-bold text-foreground block">
                          {p.no_registrasi}
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            isTrial
                              ? "mt-1 bg-violet-50 text-violet-800 border-violet-200 font-bold uppercase text-[9.5px]"
                              : "mt-1 bg-sky-50 text-sky-800 border-sky-200 font-bold uppercase text-[9.5px]"
                          }
                        >
                          {isTrial ? "Kelas Trial" : "Reguler"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-foreground block">{p.nama_anak}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {p.tempat_lahir},{" "}
                          {p.tanggal_lahir
                            ? new Date(p.tanggal_lahir).toLocaleDateString("id-ID", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "-"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-foreground block">{p.nama_ortu}</span>
                        <a
                          href={`https://wa.me/${(p.no_wa_ortu || p.no_wa || "").replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold hover:underline inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          {p.no_wa_ortu || p.no_wa || "-"}
                        </a>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-foreground block">
                          {p.program_nama || (typeof (p as any).program === "object" ? (p as any).program?.nama : (p as any).program) || (typeof p.program_diminati === "object" ? (p.program_diminati as any)?.nama : p.program_diminati)}
                        </span>
                        <span className="text-[10px] text-muted-foreground capitalize block">
                          Waktu: {Array.isArray(p.preferensi_jadwal) ? p.preferensi_jadwal.join(", ") : p.preferensi_jadwal || "-"}
                        </span>
                        {p.catatan_khusus && (
                          <span className="text-[10px] text-slate-600 block mt-0.5 line-clamp-2" title={p.catatan_khusus}>
                            {p.catatan_khusus}
                          </span>
                        )}
                        {isTrial && p.tanggal_trial && (
                          <div className="mt-1.5 p-1.5 rounded-lg bg-violet-50/70 border border-violet-100 text-[10px] text-violet-900 space-y-0.5">
                            <div className="font-semibold">
                              Jadwal: {new Date(p.tanggal_trial).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })} &bull; {p.jam_trial || "-"}
                            </div>
                            <div>Tutor: {p.guru_trial_nama || p.guru_trial?.nama || "-"}</div>
                            {p.rekomendasi_level && (
                              <div className="font-bold text-teal-800">
                                Rekomendasi Level: <span className="uppercase">{p.rekomendasi_level}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {getStatusBadge(p)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {p.status === "diterima" || p.status === "ditolak" ? (
                          <span className="text-xs text-muted-foreground italic">Selesai diverifikasi</span>
                        ) : p.status === "ditunda" ? (
                          <span className="text-xs text-amber-700 font-semibold italic">Di Waiting List</span>
                        ) : isTrial ? (
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {p.status_trial === "selesai" ? (
                              <>
                                <Button
                                  size="xs"
                                  onClick={() => onOpenAcceptModal(p)}
                                  className="gap-1 font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                  <span>Konversi Reguler</span>
                                </Button>
                                <Button
                                  size="xs"
                                  variant="outline"
                                  onClick={() => onAddToWaitingList(p)}
                                  className="gap-1"
                                >
                                  <Clock3 className="w-3.5 h-3.5" />
                                  <span>Antrean</span>
                                </Button>
                              </>
                            ) : p.status_trial === "terjadwal" ? (
                              <>
                                <Button
                                  size="xs"
                                  onClick={() => onOpenObserveTrialModal(p)}
                                  className="gap-1 font-bold bg-violet-600 hover:bg-violet-700 text-white"
                                >
                                  <ClipboardCheck className="w-3.5 h-3.5" />
                                  <span>Input Observasi</span>
                                </Button>
                                <Button
                                  size="xs"
                                  variant="outline"
                                  onClick={() => onOpenScheduleTrialModal(p)}
                                  className="gap-1"
                                >
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span>Ubah Jadwal</span>
                                </Button>
                              </>
                            ) : (
                              <Button
                                size="xs"
                                onClick={() => onOpenScheduleTrialModal(p)}
                                className="gap-1 font-bold bg-violet-600 hover:bg-violet-700 text-white"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                <span>{p.status_trial === "tidak_hadir" ? "Jadwal Ulang" : "Jadwalkan Trial"}</span>
                              </Button>
                            )}
                            <Button
                              size="xs"
                              variant="destructive"
                              onClick={() => onRejectRegistration(p.id)}
                            >
                              <span>Tolak</span>
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="xs"
                              onClick={() => onOpenAcceptModal(p)}
                              className="gap-1 font-bold"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Terima</span>
                            </Button>
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => onAddToWaitingList(p)}
                              title="Masukkan ke antrean daftar tunggu"
                              className="gap-1"
                            >
                              <Clock3 className="w-3.5 h-3.5" />
                              <span>Antrean</span>
                            </Button>
                            <Button
                              size="xs"
                              variant="destructive"
                              onClick={() => onRejectRegistration(p.id)}
                            >
                              <span>Tolak</span>
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {pendaftaranSubtab === "waiting-list" && (
        <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10.5px] font-semibold tracking-wider">
                <tr>
                  <th className="px-5 py-3 text-center">Antrean</th>
                  <th className="px-5 py-3">Calon Siswa & No. Reg</th>
                  <th className="px-5 py-3">Wali Murid</th>
                  <th className="px-5 py-3">Program & Waktu</th>
                  <th className="px-5 py-3">Catatan / Status</th>
                  <th className="px-5 py-3 text-right">Aksi Alokasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {waitingList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                      <Clock3 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="font-semibold text-xs text-foreground">Antrean Waiting List Kosong</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 max-w-md mx-auto">
                        Saat rombel kelas 2/2 penuh, calon siswa dapat dialihkan ke waiting list agar mendapatkan prioritas rombel berikutnya.
                      </p>
                    </td>
                  </tr>
                ) : (
                  waitingList.map((w) => (
                    <tr key={w.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5 text-center">
                        <span className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-black text-xs inline-flex items-center justify-center">
                          #{w.urutan_antrian}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-foreground block">
                          {w.pendaftaran?.nama_anak || "-"}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {w.pendaftaran?.no_registrasi || "-"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-foreground block">
                          {w.pendaftaran?.nama_ortu || "-"}
                        </span>
                        <a
                          href={`https://wa.me/${(w.pendaftaran?.no_wa_ortu || (w.pendaftaran as any)?.no_wa || "").replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold hover:underline inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          {w.pendaftaran?.no_wa_ortu || (w.pendaftaran as any)?.no_wa || "-"}
                        </a>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-foreground block">
                          {w.program?.nama || "Level Program"}
                        </span>
                        <span className="text-[10px] text-muted-foreground capitalize">
                          Waktu: {Array.isArray(w.preferensi_jadwal) ? w.preferensi_jadwal.join(", ") : w.preferensi_jadwal || "-"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant="outline"
                          className={
                            w.status === "ditempatkan"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 uppercase text-[10px]"
                              : "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 uppercase text-[10px]"
                          }
                        >
                          {w.status}
                        </Badge>
                        {w.catatan && (
                          <p className="text-[11px] text-muted-foreground max-w-xs truncate mt-0.5">
                            {w.catatan}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {w.status === "menunggu" && (
                            <Button
                              size="xs"
                              onClick={() => onOpenAssignWaitingListModal(w)}
                              className="gap-1 font-bold"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Alokasikan</span>
                            </Button>
                          )}
                          <Button
                            size="xs"
                            variant="destructive"
                            onClick={() => onDeleteWaitingList(w.id)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}