<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SesiBelajar;
use App\Models\Absensi;
use App\Models\NilaiSesi;
use App\Models\CatatanGuru;
use App\Models\LogAktivitas;
use App\Models\Notifikasi;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class SesiBelajarController extends Controller
{
    public function index(Request $request)
    {
        $query = SesiBelajar::with(['kelas.program', 'guru', 'guruPengganti', 'modul', 'absensi.siswa', 'nilai.siswa']);

        $user = $request->user();
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            $query->where(function ($q) use ($guruId) {
                $q->where('guru_id', $guruId ?: '__none__')
                  ->orWhere('guru_pengganti_id', $guruId ?: '__none__')
                  ->orWhereHas('kelas', fn($kq) => $kq->where('guru_id', $guruId ?: '__none__'));
            });
        } elseif ($user && $user->role === 'orangtua') {
            $query->where('status_sesi', '!=', 'dibatalkan')
                ->whereHas('absensi.siswa.orangtua', fn($q) => $q->where('user_id', $user->id));
        }

        if ($request->filled('kelas_id')) {
            $query->where('kelas_id', $request->kelas_id);
        }

        if ($request->filled('guru_id')) {
            $query->where(function ($q) use ($request) {
                $q->where('guru_id', $request->guru_id)
                  ->orWhere('guru_pengganti_id', $request->guru_id);
            });
        }

        if ($request->filled('tanggal')) {
            $query->where('tanggal', $request->tanggal);
        }

        if ($request->filled('status')) {
            $query->where('status_sesi', $request->status);
        }

        $sesi = $query->orderBy('tanggal', 'desc')->get()->map(fn($s) => $this->formatSesiResponse($s));
        return response()->json(['data' => $sesi]);
    }

    public function show(Request $request, $id)
    {
        $sesi = SesiBelajar::with([
            'kelas.program',
            'guru',
            'guruPengganti',
            'modul',
            'absensi.siswa',
            'nilai.siswa'
        ])->find($id);

        if (!$sesi) {
            return response()->json(['error' => 'Sesi belajar tidak ditemukan'], 404);
        }

        $user = $request->user();
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            if (!$guruId || ($sesi->guru_id !== $guruId && $sesi->guru_pengganti_id !== $guruId && $sesi->kelas?->guru_id !== $guruId)) {
                return response()->json(['error' => 'Anda tidak memiliki akses terhadap sesi belajar ini'], 403);
            }
        } elseif ($user && $user->role === 'orangtua') {
            $hasChild = $sesi->absensi()->whereHas('siswa.orangtua', fn($q) => $q->where('user_id', $user->id))->exists();
            if (!$hasChild) {
                return response()->json(['error' => 'Anda tidak memiliki akses terhadap sesi belajar ini'], 403);
            }
        }

        return response()->json(['data' => $this->formatSesiResponse($sesi, true)]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'kelas_id' => 'required|string|exists:kelas,id',
            'tanggal' => 'required|date',
            'materi' => 'required|string',
            'modul_id' => 'nullable|string|exists:modul,id',
            'siswa_data' => 'nullable|array',
            'siswa_data.*.siswa_id' => 'required|string|exists:siswa,id',
            'siswa_data.*.status_absensi' => 'nullable|in:hadir,izin,sakit,alpha',
            'siswa_data.*.absensi' => 'nullable|in:hadir,izin,sakit,alpha',
            'siswa_data.*.nilai' => 'nullable|integer|min:0|max:100',
            'siswa_data.*.mood' => 'nullable|integer|min:1|max:5',
            'video_url' => 'nullable|string|max:500',
        ]);

        $kelas = \App\Models\Kelas::find($request->kelas_id);
        $user = $request->user();

        // Cek apakah sudah ada sesi terjadwal untuk kelas + tanggal ini (mis. sesi yang ditugaskan ke Tutor Pengganti)
        $existingNonCancelled = SesiBelajar::where('kelas_id', $request->kelas_id)
            ->whereDate('tanggal', $request->tanggal)
            ->where('status_sesi', '!=', 'dibatalkan')
            ->first();

        $scheduledSesiToComplete = ($existingNonCancelled && $existingNonCancelled->status_sesi === 'terjadwal')
            ? $existingNonCancelled
            : null;

        $tutorGuruId = null;
        if ($user && $user->role === 'tutor') {
            $tutorGuruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            $isMainTutor = $tutorGuruId && $kelas->guru_id === $tutorGuruId;
            $isSubstituteTutor = $tutorGuruId && $scheduledSesiToComplete && $scheduledSesiToComplete->guru_pengganti_id === $tutorGuruId;
            if (!$isMainTutor && !$isSubstituteTutor) {
                return response()->json([
                    'error' => 'Anda tidak ditugaskan mengajar pada kelas ini'
                ], 403);
            }
        }

        if ($existingNonCancelled && !$scheduledSesiToComplete) {
            return response()->json([
                'error' => 'Sesi belajar untuk kelas dan tanggal tersebut sudah tercatat selesai'
            ], 422);
        }

        if ($request->filled('siswa_data') && is_array($request->siswa_data)) {
            $seenSiswaIds = [];
            foreach ($request->siswa_data as $item) {
                $siswaId = $item['siswa_id'] ?? null;
                if (!$siswaId) continue;
                if (in_array($siswaId, $seenSiswaIds, true)) {
                    return response()->json([
                        'error' => "Data siswa {$siswaId} terduplikasi dalam sesi ini"
                    ], 422);
                }
                $seenSiswaIds[] = $siswaId;

                $siswa = \App\Models\Siswa::find($siswaId);
                if (!$siswa || $siswa->kelas_id !== $request->kelas_id) {
                    return response()->json([
                        'error' => "Siswa {$siswaId} tidak terdaftar pada kelas {$kelas->nama}"
                    ], 422);
                }
                if ($siswa->status !== 'aktif') {
                    return response()->json([
                        'error' => "Siswa {$siswa->nama} tidak berstatus aktif sehingga tidak dapat dicatat dalam sesi KBM"
                    ], 422);
                }
            }
        }

        DB::beginTransaction();
        try {
            $guruId = $request->guru_id;
            if ($user && $user->role === 'tutor' && $tutorGuruId) {
                $guruId = $tutorGuruId;
            }
            if (!$guruId) {
                $guruId = $kelas->guru_id;
            }

            if ($scheduledSesiToComplete) {
                // Selesaikan sesi terjadwal yang sudah ada (termasuk sesi Tutor Pengganti)
                $scheduledSesiToComplete->update([
                    'modul_id' => $request->modul_id ?? $scheduledSesiToComplete->modul_id,
                    'materi' => $request->materi,
                    'catatan_umum' => $request->catatan_umum,
                    'video_url' => $request->video_url,
                    'status_sesi' => 'selesai',
                ]);
                $sesi = $scheduledSesiToComplete;
                // Bersihkan absensi/nilai lama jika sebelumnya pernah terisi parsial
                Absensi::where('sesi_id', $sesi->id)->delete();
                NilaiSesi::where('sesi_id', $sesi->id)->delete();
            } else {
                $sesiId = 'ses-' . Str::random(8);
                $sesi = SesiBelajar::create([
                    'id' => $sesiId,
                    'kelas_id' => $request->kelas_id,
                    'guru_id' => $guruId,
                    'modul_id' => $request->modul_id,
                    'tanggal' => $request->tanggal,
                    'materi' => $request->materi,
                    'catatan_umum' => $request->catatan_umum,
                    'video_url' => $request->video_url,
                    'status_sesi' => 'selesai',
                ]);
            }

            if ($request->filled('siswa_data') && is_array($request->siswa_data)) {
                foreach ($request->siswa_data as $item) {
                    $siswaId = $item['siswa_id'] ?? null;
                    if (!$siswaId) continue;

                    $statusAbsensi = $item['status_absensi'] ?? $item['absensi'] ?? 'hadir';

                    // Absensi
                    Absensi::create([
                        'id' => 'abs-' . Str::random(8),
                        'sesi_id' => $sesi->id,
                        'siswa_id' => $siswaId,
                        'status' => $statusAbsensi,
                        'keterangan' => $item['keterangan_absensi'] ?? null,
                    ]);

                    // Penilaian sesi & catatan evaluasi HANYA dicatat jika siswa hadir
                    if ($statusAbsensi === 'hadir') {
                        NilaiSesi::create([
                            'id' => 'nli-' . Str::random(8),
                            'sesi_id' => $sesi->id,
                            'siswa_id' => $siswaId,
                            'nilai' => $item['nilai'] ?? 0,
                            'mood' => $item['mood'] ?? 3,
                            'langkah_selesai' => $item['langkah_selesai'] ?? [1, 2, 3, 4, 5, 6],
                            'catatan' => $item['catatan'] ?? null,
                            'video_url' => $item['video_url'] ?? $request->video_url ?? null,
                        ]);

                        if (!empty($item['catatan'])) {
                            CatatanGuru::create([
                                'id' => 'cg-' . Str::random(8),
                                'siswa_id' => $siswaId,
                                'guru_id' => $guruId,
                                'tanggal' => $request->tanggal,
                                'catatan' => $item['catatan'],
                                'tipe' => 'progress',
                            ]);
                        }
                    }

                    $siswaObj = \App\Models\Siswa::with('orangtua')->find($siswaId);
                    if ($siswaObj && $siswaObj->orangtua && $siswaObj->orangtua->user_id) {
                        $pesanNotif = $statusAbsensi === 'hadir'
                            ? "Sesi belajar ananda {$siswaObj->nama} ({$request->materi}) telah dicatat oleh Tutor."
                            : "Presensi ananda {$siswaObj->nama} pada sesi {$request->tanggal} dicatat dengan status: " . strtoupper($statusAbsensi) . ".";

                        \App\Models\Notifikasi::kirim(
                            $siswaObj->orangtua->user_id,
                            $statusAbsensi === 'hadir' ? 'Laporan Sesi Belajar Baru' : 'Informasi Kehadiran Sesi',
                            $pesanNotif,
                            $statusAbsensi === 'hadir' ? 'sukses' : 'info',
                            '/dashboard'
                        );
                    }
                }
            }

            LogAktivitas::catat($user?->id, 'input_sesi_belajar', "Input sesi belajar tanggal {$request->tanggal} untuk kelas {$request->kelas_id}", $request->ip());

            DB::commit();
            return response()->json([
                'success' => true,
                'message' => 'Sesi belajar berhasil disimpan',
                'data' => $sesi->load(['absensi.siswa', 'nilai.siswa'])
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal menyimpan sesi: ' . $e->getMessage()], 500);
        }
    }

    public function update(Request $request, $id)
    {
        $sesi = SesiBelajar::find($id);
        if (!$sesi) {
            return response()->json(['error' => 'Sesi belajar tidak ditemukan'], 404);
        }

        $user = $request->user();
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            if (!$guruId || ($sesi->guru_id !== $guruId && $sesi->guru_pengganti_id !== $guruId)) {
                return response()->json(['error' => 'Anda tidak memiliki akses untuk mengubah sesi belajar ini'], 403);
            }
        }

        $request->validate([
            'materi' => 'sometimes|required|string',
            'catatan_umum' => 'nullable|string',
            'status_sesi' => 'sometimes|in:terjadwal,selesai,dibatalkan',
            'modul_id' => 'nullable|string|exists:modul,id',
            'tanggal' => 'sometimes|date',
            'video_url' => 'nullable|string|max:500',
        ]);

        $sesi->update($request->only(['materi', 'catatan_umum', 'status_sesi', 'modul_id', 'tanggal', 'video_url']));

        LogAktivitas::catat($request->user()?->id, 'update_sesi', "Mengubah sesi belajar {$sesi->id}", $request->ip());

        return response()->json([
            'message' => 'Sesi belajar berhasil diperbarui',
            'data' => $sesi
        ]);
    }

    public function batalkan(Request $request, $id)
    {
        $sesi = SesiBelajar::with(['kelas.siswa.orangtua'])->find($id);
        if (!$sesi) {
            return response()->json(['error' => 'Sesi belajar tidak ditemukan'], 404);
        }

        $user = $request->user();
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            if (!$guruId || ($sesi->guru_id !== $guruId && $sesi->guru_pengganti_id !== $guruId)) {
                return response()->json(['error' => 'Anda tidak memiliki akses untuk membatalkan sesi belajar ini'], 403);
            }
        }

        $alasan = trim((string) ($request->input('alasan') ?? $request->input('alasan_batal') ?? 'Dibatalkan'));
        $catatanBaru = $sesi->catatan_umum
            ? trim($sesi->catatan_umum . "\n[Dibatalkan] " . $alasan)
            : $alasan;

        $sesi->update([
            'status_sesi' => 'dibatalkan',
            'catatan_umum' => $catatanBaru,
        ]);

        // Kirim notifikasi pembatalan ke wali murid siswa di kelas ini
        if ($sesi->kelas && $sesi->kelas->siswa) {
            $notified = [];
            foreach ($sesi->kelas->siswa->where('status', 'aktif') as $s) {
                $uid = $s->orangtua?->user_id;
                if ($uid && !in_array($uid, $notified, true)) {
                    $notified[] = $uid;
                    Notifikasi::kirim(
                        $uid,
                        'Pembatalan Sesi Belajar',
                        "Sesi kelas {$sesi->kelas->nama} tanggal {$sesi->tanggal} dibatalkan. Alasan: {$alasan}",
                        'peringatan',
                        '/dashboard'
                    );
                }
            }
        }

        LogAktivitas::catat($request->user()?->id, 'batalkan_sesi', "Membatalkan sesi belajar {$sesi->id}", $request->ip());

        return response()->json([
            'message' => 'Sesi belajar berhasil dibatalkan',
            'data' => $sesi
        ]);
    }

    public function setPengganti(Request $request, $id)
    {
        $request->validate([
            'guru_pengganti_id' => 'required|string|exists:guru,id',
        ]);

        $sesi = SesiBelajar::with(['kelas', 'guru'])->find($id);
        if (!$sesi) {
            return response()->json(['error' => 'Sesi belajar tidak ditemukan'], 404);
        }

        if ($sesi->status_sesi !== 'terjadwal') {
            return response()->json(['error' => 'Tutor pengganti hanya dapat ditugaskan pada sesi berstatus terjadwal'], 422);
        }

        if ($request->guru_pengganti_id === $sesi->guru_id) {
            return response()->json(['error' => 'Tutor pengganti tidak boleh sama dengan tutor utama sesi ini'], 422);
        }

        $guruPengganti = \App\Models\Guru::find($request->guru_pengganti_id);
        if (!$guruPengganti || !$guruPengganti->is_active) {
            return response()->json(['error' => 'Tutor pengganti yang dipilih sedang nonaktif'], 422);
        }

        $sesi->update(['guru_pengganti_id' => $request->guru_pengganti_id]);

        if ($guruPengganti->user_id) {
            Notifikasi::kirim(
                $guruPengganti->user_id,
                'Penugasan Tutor Pengganti',
                "Anda ditugaskan sebagai tutor pengganti kelas {$sesi->kelas?->nama} pada tanggal {$sesi->tanggal}.",
                'info',
                '/tutor/jadwal'
            );
        }

        LogAktivitas::catat($request->user()?->id, 'assign_guru_pengganti', "Assign guru pengganti untuk sesi {$sesi->id}", $request->ip());

        return response()->json([
            'message' => 'Guru pengganti berhasil ditentukan',
            'data' => $sesi->load('guruPengganti')
        ]);
    }

    private function formatSesiResponse(SesiBelajar $sesi, bool $includePeserta = false): array
    {
        $absensi = $sesi->absensi ?? collect();
        $nilai = $sesi->nilai ?? collect();

        $totalSiswa = $absensi->count();
        $hadirCount = $absensi->where('status', 'hadir')->count();
        $rataNilai = $nilai->count() > 0 ? round((float) $nilai->avg('nilai'), 1) : null;

        $arr = $sesi->toArray();
        $arr['jam_mulai'] = $sesi->kelas?->jam_mulai ?? '-';
        $arr['jam_selesai'] = $sesi->kelas?->jam_selesai ?? '-';
        $arr['hadir_count'] = $hadirCount;
        $arr['total_siswa'] = $totalSiswa;
        $arr['rata_rata_nilai'] = $rataNilai;

        if ($includePeserta) {
            $nilaiBySiswa = $nilai->keyBy('siswa_id');
            $peserta = [];
            foreach ($absensi as $ab) {
                $n = $nilaiBySiswa->get($ab->siswa_id);
                $peserta[] = [
                    'siswa_id' => $ab->siswa_id,
                    'nama' => $ab->siswa?->nama ?? 'Siswa',
                    'status_absen' => $ab->status,
                    'nilai' => $n?->nilai,
                    'mood' => $n?->mood,
                    'catatan' => $n?->catatan ?? $ab->keterangan,
                ];
            }
            $arr['peserta'] = $peserta;
        }

        return $arr;
    }
}
