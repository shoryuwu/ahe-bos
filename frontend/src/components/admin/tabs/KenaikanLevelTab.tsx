"use client";

import React from "react";
import {
  Award,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AsesmenAdminItem } from "@/types/admin";

interface KenaikanLevelTabProps {
  asesmenList: AsesmenAdminItem[];
  onApproveAssessment: (id: string) => void;
  onRejectAssessment: (id: string) => void;
}

export function KenaikanLevelTab({
  asesmenList,
  onApproveAssessment,
  onRejectAssessment,
}: KenaikanLevelTabProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "disetujui":
        return (
          <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 uppercase text-[10px] font-bold">
            Disetujui
          </Badge>
        );
      case "ditolak":
        return (
          <Badge variant="outline" className="bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 uppercase text-[10px] font-bold">
            Ditolak
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 uppercase text-[10px] font-bold">
            {status || "Menunggu"}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-bold text-foreground">
          Pengajuan Asesmen Kenaikan Level
        </h3>
        <p className="text-xs text-muted-foreground">
          Verifikasi kelulusan siswa dan terbitkan pengakuan kenaikan jenjang membaca
        </p>
      </div>

      <div className="flex items-center gap-2.5 p-3.5 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900 rounded-2xl text-xs text-purple-900 dark:text-purple-200">
        <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
        <span>
          <strong>Kebijakan Tutor AHE:</strong> Saat kenaikan level disetujui, anak otomatis tetap dibimbing oleh tutor yang sama untuk menjaga rasa percaya &amp; kenyamanan belajar. Pergantian tutor bersifat opsional melalui menu pindah kelas jika ada kebutuhan khusus.
        </span>
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10.5px] font-semibold tracking-wider">
              <tr>
                <th className="px-5 py-3">Nama Siswa</th>
                <th className="px-5 py-3">Kenaikan Level</th>
                <th className="px-5 py-3 text-center">Nilai Ujian</th>
                <th className="px-5 py-3">Tutor Penguji</th>
                <th className="px-5 py-3">Catatan Tutor</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {asesmenList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
                    <Award className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="font-semibold text-xs text-foreground">Belum ada pengajuan asesmen</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Pengajuan evaluasi membaca dari tutor akan muncul di sini untuk verifikasi admin.
                    </p>
                  </td>
                </tr>
              ) : (
                asesmenList.map((asm) => (
                  <tr key={asm.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs shrink-0">
                          {(asm.siswa?.nama || asm.siswa_nama || "S").charAt(0)}
                        </div>
                        <div>
                          <span className="font-bold text-foreground block">
                            {asm.siswa?.nama || asm.siswa_nama || "-"}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            ID: {asm.siswa_id}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <Badge variant="outline" className="bg-muted text-muted-foreground border-border uppercase text-[10px]">
                          {asm.dari_level?.replace("-", " ")}
                        </Badge>
                        <ArrowRight className="w-3 h-3 text-muted-foreground" />
                        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 uppercase text-[10px] font-bold">
                          {asm.ke_level?.replace("-", " ")}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <div className="inline-flex items-center gap-2 text-xs font-mono">
                        <span className="text-muted-foreground">Tulis: <strong className="text-foreground">{asm.nilai_tertulis}</strong></span>
                        <span className="text-muted-foreground/50">•</span>
                        <span className="text-muted-foreground">Praktik: <strong className="text-primary">{asm.nilai_praktik}</strong></span>
                      </div>
                      {(asm as any).rekomendasi && (
                        <div className="mt-1">
                          <Badge
                            variant="outline"
                            className={
                              (asm as any).rekomendasi === "lulus"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-[9.5px] uppercase font-bold"
                                : "bg-orange-50 text-orange-700 border-orange-200 text-[9.5px] uppercase font-bold"
                            }
                          >
                            Rekomendasi: {(asm as any).rekomendasi === "lulus" ? "Lulus" : "Belum Siap"}
                          </Badge>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-foreground font-medium">
                      {asm.guru?.nama || asm.guru_nama || "-"}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground max-w-xs text-xs">
                      <p className="line-clamp-2 whitespace-pre-line">
                        {(asm as any).catatan_evaluasi || asm.catatan || "-"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      {getStatusBadge(asm.status)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {asm.status === "menunggu" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="xs"
                            disabled={(asm as any).rekomendasi === "belum-siap"}
                            title={
                              (asm as any).rekomendasi === "belum-siap"
                                ? "Tutor merekomendasikan belum siap naik level"
                                : "Setujui kenaikan level"
                            }
                            onClick={() => onApproveAssessment(asm.id)}
                            className="gap-1 font-bold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Setujui</span>
                          </Button>
                          <Button
                            size="xs"
                            variant="destructive"
                            onClick={() => onRejectAssessment(asm.id)}
                            className="gap-1 font-bold"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </Button>
                        </div>
                      ) : asm.status === "ditolak" ? (
                        <span className="text-xs text-rose-700 dark:text-rose-400 font-semibold">
                          Ditolak
                        </span>
                      ) : (
                        <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                          Telah Disetujui
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}