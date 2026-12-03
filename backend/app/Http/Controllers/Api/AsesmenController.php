<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Asesmen;
use App\Models\Siswa;
use App\Models\RiwayatLevel;
use App\Models\Pencapaian;
use App\Models\Notifikasi;
use App\Models\LogAktivitas;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class AsesmenController extends Controller
{
    public function index(Request $request)
    {
        $query = Asesmen::with(['siswa.orangtua', 'guru']);

        $user = $request->user();
        if ($user && $user->role === 'orangtua') {
            $query->whereHas('siswa.orangtua', fn($q) => $q->where('user_id', $user->id));
        } elseif ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            $query->where(function ($q) use ($guruId) {
                $q->where('guru_id', $guruId ?: '__none__')
                  ->orWhereHas('siswa.kelas', fn($kq) => $kq->where('guru_id', $guruId ?: '__none__'));
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('siswa_id')) {
            $query->where('siswa_id', $request->siswa_id);
        }

        $asesmen = $query->orderBy('created_at', 'desc')->get();
        return response()->json(['data' => $asesmen]);
    }

    public function store(Request $request)
    {
        $siswa = Siswa::with('kelas')->find($request->siswa_id);
        $user = $request->user();
        $tutorGuruId = $user && $user->role === 'tutor'
            ? ($user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id'))
            : null;

        // Jika pengaju adalah tutor, paksa guru_id menggunakan ID tutor yang sedang login (anti-spoofing)
        $guruId = ($user && $user->role === 'tutor')
            ? $tutorGuruId
            : ($request->input('guru_id') ?? $siswa?->kelas?->guru_id);

        if ($guruId) {
            $request->merge(['guru_id' => $guruId]);
        }

        $dariLevel = $this->normalizeLevel($request->input('dari_level'));
        $keLevel = $this->normalizeLevel($request->input('ke_level'));
        $request->merge([
            'dari_level' => $dariLevel,
            'ke_level' => $keLevel,
        ]);

        $request->validate([
            'siswa_id' => 'required|string|exists:siswa,id',
            'guru_id' => 'required|string|exists:guru,id',
            'dari_level' => 'required|in:pra-membaca,level-1,level-2,level-3,lanjutan',
            'ke_level' => 'required|in:level-1,level-2,level-3,lanjutan,lulus',
            'nilai_tertulis' => 'required|integer|min:0|max:100',
            'nilai_praktik' => 'required|integer|min:0|max:100',
            'rekomendasi' => 'required|in:lulus,belum-siap',
        ]);

        if (!$siswa || $siswa->status !== 'aktif') {
            return response()->json(['error' => 'Asesmen hanya dapat diajukan untuk siswa berstatus aktif'], 422);
        }

        if ($user && $user->role === 'tutor') {
            if (!$tutorGuruId || !$siswa->kelas || $siswa->kelas->guru_id !== $tutorGuruId) {
                return response()->json(['error' => 'Anda hanya dapat mengajukan asesmen untuk siswa di kelas Anda'], 403);
            }
        }

        $siswaLevel = $this->normalizeLevel($siswa->level_saat_ini);
        if ($dariLevel !== $siswaLevel) {
            return response()->json([
                'error' => "Level awal asesmen ({$dariLevel}) harus sesuai dengan level siswa saat ini ({$siswaLevel})."
            ], 422);
        }

        $levelRanks = [
            'pra-membaca' => 0,
            'level-1' => 1,
            'level-2' => 2,
            'level-3' => 3,
            'lanjutan' => 4,
            'lulus' => 5,
        ];
        if (($levelRanks[$keLevel] ?? -1) <= ($levelRanks[$dariLevel] ?? -1)) {
            return response()->json(['error' => 'Level tujuan harus lebih tinggi dari level saat ini (tidak boleh sama atau turun level)'], 422);
        }
        if ($keLevel === 'lulus' && $dariLevel !== 'lanjutan') {
            return response()->json(['error' => 'Status kelulusan penuh hanya berlaku untuk siswa pada level Membaca Lanjutan'], 422);
        }

        $existingPending = Asesmen::where('siswa_id', $request->siswa_id)
            ->where('status', 'menunggu')
            ->exists();
        if ($existingPending) {
            return response()->json(['error' => 'Siswa ini masih memiliki pengajuan asesmen yang menunggu verifikasi Admin'], 422);
        }

        $id = 'asm-' . Str::random(8);

        $asesmen = Asesmen::create([
            'id' => $id,
            'siswa_id' => $request->siswa_id,
            'guru_id' => $guruId,
            'dari_level' => $dariLevel,
            'ke_level' => $keLevel,
            'tanggal_pengajuan' => now()->toDateString(),
            'nilai_tertulis' => $request->nilai_tertulis,
            'nilai_praktik' => $request->nilai_praktik,
            'checklist_indikator' => $request->checklist_indikator,
            'catatan_evaluasi' => $request->catatan_evaluasi ?? $request->catatan,
            'rekomendasi' => $request->rekomendasi,
            'status' => 'menunggu',
        ]);

        LogAktivitas::catat($request->user()?->id, 'ajukan_asesmen', "Mengajukan asesmen kenaikan level untuk {$siswa->nama}", $request->ip());

        $admins = \App\Models\User::where('role', 'admin')->get();
        foreach ($admins as $admin) {
            Notifikasi::kirim(
                $admin->id,
                'Pengajuan Kenaikan Level',
                "Tutor mengajukan asesmen kenaikan level untuk {$siswa->nama} ({$dariLevel} ke {$keLevel})",
                'info',
                '/admin?tab=kenaikan-level'
            );
        }

        return response()->json([
            'message' => 'Pengajuan asesmen berhasil disimpan',
            'data' => $asesmen->load(['siswa', 'guru'])
        ], 201);
    }

    public function approve(Request $request, $id)
    {
        $request->validate([
            'ke_kelas_id' => 'nullable|string|exists:kelas,id',
            'catatan' => 'nullable|string',
            'force_approve' => 'nullable|boolean',
        ]);

        $asesmen = Asesmen::with(['siswa.orangtua', 'guru'])->find($id);
        if (!$asesmen) {
            return response()->json(['error' => 'Asesmen tidak ditemukan'], 404);
        }

        if ($asesmen->status !== 'menunggu') {
            return response()->json([
                'error' => $asesmen->status === 'disetujui'
                    ? 'Asesmen ini sudah disetujui sebelumnya'
                    : 'Asesmen yang sudah ditolak tidak dapat disetujui'
            ], 422);
        }

        if ($asesmen->rekomendasi !== 'lulus' && !$request->boolean('force_approve')) {
            return response()->json([
                'error' => 'Asesmen dengan rekomendasi "belum-siap" tidak dapat disetujui untuk naik level. Tolak pengajuan agar tutor dapat mengajukan ulang setelah siswa siap.'
            ], 422);
        }

        $siswa = $asesmen->siswa;
        if (!$siswa || $siswa->status !== 'aktif') {
            return response()->json(['error' => 'Siswa sudah tidak aktif sehingga asesmen tidak dapat disetujui'], 422);
        }

        $keLevel = $this->normalizeLevel($asesmen->ke_level);
        $isGraduation = $keLevel === 'lulus';
        $kelasTujuan = null;

        if (!$isGraduation && $request->filled('ke_kelas_id')) {
            $kelasTujuan = \App\Models\Kelas::with('program')
                ->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])
                ->find($request->ke_kelas_id);
            if (!$kelasTujuan || $kelasTujuan->status === 'nonaktif') {
                return response()->json(['error' => 'Kelas tujuan tidak valid atau sedang nonaktif'], 422);
            }
            if ($kelasTujuan->id !== $siswa->kelas_id) {
                $maxKapasitas = $kelasTujuan->kapasitas ?? 2;
                if ($kelasTujuan->siswa_count >= $maxKapasitas) {
                    return response()->json([
                        'error' => "Kelas tujuan {$kelasTujuan->nama} sudah penuh (maksimal {$maxKapasitas} anak per guru)"
                    ], 422);
                }
            }
            $kelasLevel = $kelasTujuan->program?->kode ? $this->normalizeLevel($kelasTujuan->program->kode) : null;
            if ($kelasLevel && $kelasLevel !== $keLevel) {
                return response()->json([
                    'error' => "Kelas tujuan {$kelasTujuan->nama} ({$kelasLevel}) tidak sesuai dengan level baru siswa ({$keLevel})."
                ], 422);
            }
        }

        DB::beginTransaction();
        try {
            $user = $request->user();
            $catatanFinal = $asesmen->catatan_evaluasi;
            if ($request->filled('catatan')) {
                $catatanFinal = trim(($catatanFinal ? $catatanFinal . "\n" : '') . '[Admin] ' . $request->catatan);
            }

            $asesmen->update([
                'status' => 'disetujui',
                'disetujui_oleh' => $user?->nama ?? $user?->name ?? 'Admin',
                'tanggal_persetujuan' => now()->toDateString(),
                'catatan_evaluasi' => $catatanFinal,
            ]);

            // Update riwayat level sebelumnya
            RiwayatLevel::where('siswa_id', $siswa->id)
                ->where('status', 'sedang')
                ->update([
                    'status' => 'selesai',
                    'tanggal_selesai' => now()->toDateString(),
                    'progress_persen' => 100,
                ]);

            if ($isGraduation) {
                $siswa->update([
                    'status' => 'lulus',
                    'kelas_id' => null,
                    'tanggal_keluar' => now()->toDateString(),
                ]);
            } else {
                $siswaUpdates = ['level_saat_ini' => $keLevel];
                if ($kelasTujuan && $kelasTujuan->id !== $siswa->kelas_id) {
                    \App\Models\RiwayatPindahKelas::create([
                        'id' => 'rpk-' . Str::random(8),
                        'siswa_id' => $siswa->id,
                        'dari_kelas_id' => $siswa->kelas_id,
                        'ke_kelas_id' => $kelasTujuan->id,
                        'alasan' => "Kenaikan level dari {$asesmen->dari_level} ke {$keLevel}",
                        'dipindah_oleh' => $user?->nama ?? $user?->name ?? 'Admin',
                        'tanggal_pindah' => now()->toDateString(),
                    ]);
                    $siswaUpdates['kelas_id'] = $kelasTujuan->id;
                }
                $siswa->update($siswaUpdates);

                RiwayatLevel::create([
                    'id' => 'rl-' . Str::random(8),
                    'siswa_id' => $siswa->id,
                    'level' => $keLevel,
                    'tanggal_mulai' => now()->toDateString(),
                    'status' => 'sedang',
                    'progress_persen' => 0,
                ]);
            }

            // Buat badge pencapaian
            Pencapaian::create([
                'id' => 'ach-' . Str::random(8),
                'siswa_id' => $siswa->id,
                'nama_badge' => $isGraduation ? 'Lulus Program AHE' : "Lulus {$asesmen->dari_level}",
                'ikon' => '🎓',
                'kategori' => 'milestone',
                'deskripsi' => $isGraduation
                    ? 'Berhasil menuntaskan seluruh level kurikulum AHE Karang Joang'
                    : "Berhasil menyelesaikan dan naik level ke {$keLevel}",
                'tanggal_raih' => now()->toDateString(),
            ]);

            // Kirim notifikasi ke orang tua
            if ($siswa->orangtua && $siswa->orangtua->user_id) {
                Notifikasi::kirim(
                    $siswa->orangtua->user_id,
                    $isGraduation ? 'Selamat! Ananda Lulus Program AHE' : 'Selamat! Kenaikan Level',
                    $isGraduation
                        ? "Ananda {$siswa->nama} telah resmi lulus seluruh program AHE Karang Joang!"
                        : ("Ananda {$siswa->nama} telah resmi naik level ke {$keLevel}" . ($kelasTujuan ? " dan ditempatkan di kelas {$kelasTujuan->nama}!" : '!')),
                    'sukses',
                    '/dashboard'
                );
            }

            // Kirim notifikasi ke tutor pengaju
            if ($asesmen->guru && $asesmen->guru->user_id) {
                Notifikasi::kirim(
                    $asesmen->guru->user_id,
                    'Asesmen Kenaikan Level Disetujui',
                    "Pengajuan kenaikan level {$siswa->nama} ({$asesmen->dari_level} → {$keLevel}) telah disetujui Admin.",
                    'sukses',
                    '/tutor/asesmen'
                );
            }

            LogAktivitas::catat($user?->id, 'approve_asesmen', "Menyetujui kenaikan level siswa {$siswa->nama} ke {$keLevel}", $request->ip());

            DB::commit();
            return response()->json([
                'message' => $isGraduation
                    ? 'Asesmen disetujui dan siswa dinyatakan Lulus Program AHE'
                    : 'Asesmen berhasil disetujui dan level siswa telah diperbarui',
                'data' => $asesmen->load(['siswa.kelas', 'guru'])
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal menyetujui asesmen: ' . $e->getMessage()], 500);
        }
    }

    public function reject(Request $request, $id)
    {
        $asesmen = Asesmen::with(['siswa', 'guru'])->find($id);
        if (!$asesmen) {
            return response()->json(['error' => 'Asesmen tidak ditemukan'], 404);
        }

        if ($asesmen->status !== 'menunggu') {
            return response()->json([
                'error' => $asesmen->status === 'disetujui'
                    ? 'Asesmen yang sudah disetujui tidak dapat ditolak'
                    : 'Asesmen ini sudah ditolak sebelumnya'
            ], 422);
        }

        $alasan = trim((string) ($request->input('alasan') ?? $request->input('catatan') ?? 'Belum memenuhi kriteria kelulusan'));
        $catatanFinal = trim(($asesmen->catatan_evaluasi ? $asesmen->catatan_evaluasi . "\n" : '') . '[Ditolak Admin] ' . $alasan);

        $asesmen->update([
            'status' => 'ditolak',
            'catatan_evaluasi' => $catatanFinal,
            'disetujui_oleh' => $request->user()?->nama ?? $request->user()?->name,
            'tanggal_persetujuan' => now()->toDateString(),
        ]);

        if ($asesmen->guru && $asesmen->guru->user_id) {
            Notifikasi::kirim(
                $asesmen->guru->user_id,
                'Asesmen Kenaikan Level Ditolak',
                "Pengajuan kenaikan level {$asesmen->siswa?->nama} ditolak Admin. Alasan: {$alasan}",
                'peringatan',
                '/tutor/asesmen'
            );
        }

        LogAktivitas::catat($request->user()?->id, 'reject_asesmen', "Menolak asesmen kenaikan level siswa {$asesmen->siswa?->nama}: {$alasan}", $request->ip());

        return response()->json([
            'message' => 'Asesmen ditolak',
            'data' => $asesmen
        ]);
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
            'lulus' => 'lulus',
            'lulus program ahe' => 'lulus',
        ];
        return $map[$val] ?? $val;
    }
}
