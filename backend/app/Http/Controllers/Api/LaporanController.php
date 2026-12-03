<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Siswa;
use App\Models\Absensi;
use Illuminate\Http\Request;
use Carbon\Carbon;

class LaporanController extends Controller
{
    /**
     * GET /api/laporan/rapor/{siswaId}
     * Compile rapor data for print page.
     */
    public function rapor(Request $request, string $siswaId)
    {
        $siswa = Siswa::with([
            'orangtua',
            'kelas.guru',
            'kelas.program',
            'pencapaian',
            'catatan' => fn($q) => $q->with('guru')->orderBy('tanggal', 'desc')->take(5),
            'absensi' => fn($q) => $q->whereHas('sesi', fn($sq) => $sq->where('status_sesi', '!=', 'dibatalkan'))->orderBy('created_at', 'desc'),
            'nilaiSesi' => fn($q) => $q->whereHas('sesi', fn($sq) => $sq->where('status_sesi', '!=', 'dibatalkan'))->orderBy('created_at', 'desc'),
            'asesmen' => fn($q) => $q->where('status', 'disetujui')->with('guru')->orderBy('tanggal_persetujuan', 'desc'),
            'progressIndikator' => fn($q) => $q->orderBy('bulan', 'desc')->take(1),
        ])->find($siswaId);

        if (!$siswa) {
            return response()->json(['success' => false, 'message' => 'Siswa tidak ditemukan'], 404);
        }

        $user = $request->user();
        if ($user && $user->role === 'orangtua' && (!$siswa->orangtua || $siswa->orangtua->user_id !== $user->id)) {
            return response()->json(['success' => false, 'error' => 'Anda tidak memiliki akses terhadap rapor anak ini'], 403);
        }
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            if (!$guruId || !$siswa->kelas || $siswa->kelas->guru_id !== $guruId) {
                return response()->json(['success' => false, 'error' => 'Anda hanya dapat melihat rapor siswa di kelas Anda'], 403);
            }
        }

        // Fallback kelas & guru terakhir untuk siswa yang sudah lulus / nonaktif (kelas_id = null)
        $kelasRapor = $siswa->kelas;
        $guruRapor = $siswa->kelas?->guru;
        if (!$kelasRapor) {
            $lastAbs = $siswa->absensi->first();
            if ($lastAbs && $lastAbs->sesi_id) {
                $lastSesi = \App\Models\SesiBelajar::with(['kelas.program', 'guru'])->find($lastAbs->sesi_id);
                $kelasRapor = $lastSesi?->kelas;
                $guruRapor = $lastSesi?->guru ?? $lastSesi?->kelas?->guru;
            }
        }
        if (!$guruRapor && $siswa->asesmen->isNotEmpty()) {
            $guruRapor = $siswa->asesmen->first()->guru;
        }

        // --- Kehadiran recap ---
        $absensiAll = $siswa->absensi;
        $hadir  = $absensiAll->where('status', 'hadir')->count();
        $izin   = $absensiAll->where('status', 'izin')->count();
        $sakit  = $absensiAll->where('status', 'sakit')->count();
        $alpha  = $absensiAll->where('status', 'alpha')->count();
        $total  = $absensiAll->count();
        $persen = $total > 0 ? round(($hadir / $total) * 100, 1) : 0;

        // --- Progress indikator (latest month) ---
        $latestIndikator = $siswa->progressIndikator->first();
        $indikator = [
            'bulan'            => $latestIndikator?->bulan ?? Carbon::now()->format('Y-m'),
            'mengenal_huruf'   => $latestIndikator?->mengenal_huruf ?? 0,
            'membaca_suku_kata'=> $latestIndikator?->membaca_suku_kata ?? 0,
            'membaca_kata'     => $latestIndikator?->membaca_kata ?? 0,
            'membaca_kalimat'  => $latestIndikator?->membaca_kalimat ?? 0,
            'membaca_cerita'   => $latestIndikator?->membaca_cerita ?? 0,
        ];

        // --- Catatan evaluasi (latest notes joined) ---
        $catatanEvaluasi = $siswa->catatan
            ->pluck('catatan')
            ->take(3)
            ->implode(' | ');

        if (!$catatanEvaluasi) {
            $catatanEvaluasi = $total > 0
                ? 'Siswa mengikuti kegiatan belajar dengan baik. Belum ada catatan tambahan dari tutor.'
                : 'Belum ada sesi belajar atau catatan evaluasi yang tercatat untuk siswa ini.';
        }

        // --- Ringkasan Nilai Sesi ---
        $nilaiAll = $siswa->nilaiSesi;
        $totalDinilai = $nilaiAll->count();
        $rataRataNilai = $totalDinilai > 0 ? round($nilaiAll->avg('nilai'), 1) : 0;
        $rataRataMood = $totalDinilai > 0 ? round($nilaiAll->avg('mood'), 1) : 0;

        return response()->json([
            'success' => true,
            'data' => [
                'siswa'            => array_merge($siswa->toArray(), ['level' => $siswa->level_saat_ini]),
                'orangtua'         => $siswa->orangtua,
                'kelas'            => $kelasRapor,
                'guru'             => $guruRapor,
                'kehadiran'        => compact('hadir', 'izin', 'sakit', 'alpha', 'total', 'persen'),
                'nilai_ringkasan'  => [
                    'total_sesi_dinilai' => $totalDinilai,
                    'rata_rata_nilai' => $rataRataNilai,
                    'rata_rata_mood' => $rataRataMood,
                ],
                'asesmen_lulus'    => $siswa->asesmen,
                'indikator'        => $indikator,
                'catatan_evaluasi' => $catatanEvaluasi,
            ],
        ]);
    }
}
