<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Siswa;
use App\Models\Kelas;
use App\Models\RiwayatPindahKelas;
use App\Models\LogAktivitas;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class PindahKelasController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'siswa_id' => 'required|string|exists:siswa,id',
            'ke_kelas_id' => 'required|string|exists:kelas,id',
            'alasan' => 'required|string',
        ]);

        $siswa = Siswa::with(['orangtua', 'kelas.guru'])->find($request->siswa_id);
        $kelasTujuan = Kelas::with(['program', 'guru'])->find($request->ke_kelas_id);

        if ($siswa->status !== 'aktif') {
            return response()->json(['error' => 'Hanya siswa berstatus aktif yang dapat dipindahkan kelasnya'], 422);
        }

        if ($siswa->kelas_id === $kelasTujuan->id) {
            return response()->json(['error' => 'Siswa sudah berada di kelas tujuan tersebut'], 422);
        }

        if ($kelasTujuan->status === 'nonaktif') {
            return response()->json(['error' => "Kelas {$kelasTujuan->nama} sedang nonaktif"], 422);
        }

        // Pastikan level siswa sesuai dengan program kelas tujuan
        $siswaLevel = $this->normalizeLevel($siswa->level_saat_ini);
        $kelasLevel = $kelasTujuan->program?->kode ? $this->normalizeLevel($kelasTujuan->program->kode) : null;
        if ($kelasLevel && $siswaLevel !== $kelasLevel) {
            return response()->json([
                'error' => "Level siswa ({$siswaLevel}) tidak sesuai dengan program kelas tujuan {$kelasTujuan->nama} ({$kelasLevel}). Pilih kelas yang selevel."
            ], 422);
        }

        // Check kapasitas (hanya hitung siswa berstatus aktif)
        $maxKapasitas = $kelasTujuan->kapasitas ?? 2;
        if ($kelasTujuan->siswa()->where('status', 'aktif')->count() >= $maxKapasitas) {
            return response()->json([
                'error' => "Kelas tujuan {$kelasTujuan->nama} sudah penuh (maksimal {$maxKapasitas} anak per guru)"
            ], 422);
        }

        DB::beginTransaction();
        try {
            $dariKelasId = $siswa->kelas_id;
            $kelasLama = $siswa->kelas;

            RiwayatPindahKelas::create([
                'id' => 'rpk-' . Str::random(8),
                'siswa_id' => $siswa->id,
                'dari_kelas_id' => $dariKelasId,
                'ke_kelas_id' => $kelasTujuan->id,
                'alasan' => $request->alasan,
                'catatan' => $request->catatan,
                'dipindah_oleh' => $request->user()?->nama ?? $request->user()?->name ?? 'Admin',
                'tanggal_pindah' => now()->toDateString(),
            ]);

            $siswa->update(['kelas_id' => $kelasTujuan->id]);

            // Kirim notifikasi ke orang tua & tutor kelas tujuan
            if ($siswa->orangtua && $siswa->orangtua->user_id) {
                \App\Models\Notifikasi::kirim(
                    $siswa->orangtua->user_id,
                    'Perubahan Jadwal / Kelas Belajar',
                    "Ananda {$siswa->nama} telah dipindahkan ke kelas {$kelasTujuan->nama}.",
                    'info',
                    '/dashboard'
                );
            }
            if ($kelasTujuan->guru && $kelasTujuan->guru->user_id) {
                \App\Models\Notifikasi::kirim(
                    $kelasTujuan->guru->user_id,
                    'Siswa Pindahan Masuk Kelas',
                    "Ananda {$siswa->nama} telah dipindahkan ke kelas {$kelasTujuan->nama}.",
                    'info',
                    '/tutor/siswa'
                );
            }
            if ($kelasLama && $kelasLama->guru && $kelasLama->guru->user_id && $kelasLama->guru->user_id !== $kelasTujuan->guru?->user_id) {
                \App\Models\Notifikasi::kirim(
                    $kelasLama->guru->user_id,
                    'Siswa Pindah Kelas',
                    "Ananda {$siswa->nama} telah dipindahkan dari kelas {$kelasLama->nama} ke {$kelasTujuan->nama}.",
                    'info',
                    '/tutor/siswa'
                );
            }

            LogAktivitas::catat($request->user()?->id, 'pindah_kelas', "Memindahkan siswa {$siswa->nama} ke kelas {$kelasTujuan->nama}", $request->ip());

            DB::commit();
            return response()->json([
                'message' => 'Siswa berhasil dipindahkan ke kelas baru',
                'data' => $siswa->load('kelas')
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal memindahkan siswa: ' . $e->getMessage()], 500);
        }
    }

    private function normalizeLevel(?string $raw): string
    {
        $val = strtolower(trim((string) $raw));
        $map = [
            'pra membaca' => 'pra-membaca',
            'pra-membaca' => 'pra-membaca',
            'level 0' => 'pra-membaca',
            'level 1' => 'level-1',
            'level-1' => 'level-1',
            'membaca level 1' => 'level-1',
            'level 2' => 'level-2',
            'level-2' => 'level-2',
            'membaca level 2' => 'level-2',
            'level 3' => 'level-3',
            'level-3' => 'level-3',
            'membaca level 3' => 'level-3',
            'lanjutan' => 'lanjutan',
            'level 4' => 'lanjutan',
            'membaca lanjutan' => 'lanjutan',
        ];
        return $map[$val] ?? $val;
    }
}
