<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Siswa;
use App\Models\Guru;
use App\Models\Kelas;
use App\Models\Pendaftaran;
use App\Models\Asesmen;
use App\Models\Absensi;
use App\Models\SesiBelajar;
use App\Models\Orangtua;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function adminStats()
    {
        $totalSiswa = Siswa::where('status', 'aktif')->count();
        $totalGuru = Guru::where('is_active', true)->count();
        $totalKelas = Kelas::whereIn('status', ['aktif', 'penuh'])->count();
        $pendaftaranMenunggu = Pendaftaran::where('status', 'menunggu')->count();
        $asesmenMenunggu = Asesmen::where('status', 'menunggu')->count();

        // Kehadiran bulan ini (hanya sesi yang tidak dibatalkan, berdasarkan tanggal sesi)
        $now = Carbon::now();
        $absensiAktifBulanIni = Absensi::whereHas('sesi', function ($q) use ($now) {
            $q->where('status_sesi', '!=', 'dibatalkan')
              ->whereMonth('tanggal', $now->month)
              ->whereYear('tanggal', $now->year);
        });
        $totalAbsensiBulanIni = (clone $absensiAktifBulanIni)->count();
        $hadirBulanIni = (clone $absensiAktifBulanIni)->where('status', 'hadir')->count();

        $persentaseKehadiran = $totalAbsensiBulanIni > 0
            ? round(($hadirBulanIni / $totalAbsensiBulanIni) * 100, 1)
            : 100;

        // Distribusi Level Siswa
        $levelDistribution = Siswa::where('status', 'aktif')
            ->select('level_saat_ini', DB::raw('count(*) as count'))
            ->groupBy('level_saat_ini')
            ->get();

        // Siswa perlu perhatian (alpha >= 3 bulan ini, kecualikan sesi dibatalkan)
        $siswaAlpha = Siswa::where('status', 'aktif')->whereHas('absensi', function ($q) use ($now) {
            $q->where('status', 'alpha')
              ->whereHas('sesi', function ($sq) use ($now) {
                  $sq->where('status_sesi', '!=', 'dibatalkan')
                     ->whereMonth('tanggal', $now->month)
                     ->whereYear('tanggal', $now->year);
              });
        }, '>=', 3)->with(['orangtua', 'kelas'])->get();

        // Pendaftaran terbaru
        $pendaftaranTerbaru = Pendaftaran::orderBy('created_at', 'desc')->take(5)->get();

        // Asesmen pending
        $asesmenPending = Asesmen::with(['siswa', 'guru'])->where('status', 'menunggu')->take(5)->get();

        return response()->json([
            'stats' => [
                'total_siswa' => $totalSiswa,
                'total_guru' => $totalGuru,
                'total_kelas' => $totalKelas,
                'pendaftaran_menunggu' => $pendaftaranMenunggu,
                'asesmen_menunggu' => $asesmenMenunggu,
                'persentase_kehadiran' => $persentaseKehadiran,
            ],
            'distribusi_level' => $levelDistribution,
            'siswa_perlu_perhatian' => $siswaAlpha,
            'pendaftaran_terbaru' => $pendaftaranTerbaru,
            'asesmen_pending' => $asesmenPending,
        ]);
    }

    public function parentMe(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        $orangtua = Orangtua::where('user_id', $user->id)->first()
            ?? Orangtua::where('email', $user->email)->first();

        if (!$orangtua) {
            return response()->json([
                'success' => false,
                'message' => 'Data profil orang tua belum terhubung',
            ], 404);
        }

        $allSiswa = Siswa::with([
            'kelas.program',
            'kelas.guru',
            'riwayatLevel',
            'pencapaian',
            'kosakata',
            'progressIndikator' => function ($q) {
                $q->orderBy('bulan', 'desc')->take(6);
            },
            'catatan' => function ($q) {
                $q->with('guru')->orderBy('tanggal', 'desc')->take(10);
            },
            'nilaiSesi' => function ($q) {
                $q->whereHas('sesi', fn($sq) => $sq->where('status_sesi', '!=', 'dibatalkan'))
                  ->with('sesi')
                  ->orderBy('created_at', 'desc')
                  ->take(15);
            },
            'absensi' => function ($q) {
                $q->whereHas('sesi', fn($sq) => $sq->where('status_sesi', '!=', 'dibatalkan'))
                  ->with('sesi')
                  ->orderBy('created_at', 'desc')
                  ->take(20);
            },
            'asesmen' => function ($q) {
                $q->with('guru')->orderBy('tanggal_pengajuan', 'desc')->take(10);
            }
        ])->where('orangtua_id', $orangtua->id)->get();

        // Reshape each siswa to include computed fields expected by frontend
        $children = $allSiswa->map(function ($s) {
            $kelasResolved = $s->kelas;
            $tutorResolved = $s->kelas?->guru;

            // Fallback kelas & tutor terakhir untuk anak yang sudah lulus / nonaktif
            if (!$kelasResolved) {
                $lastAbs = $s->absensi->first();
                if ($lastAbs && $lastAbs->sesi_id) {
                    $lastSesi = SesiBelajar::with(['kelas.program', 'guru'])->find($lastAbs->sesi_id);
                    $kelasResolved = $lastSesi?->kelas;
                    $tutorResolved = $lastSesi?->guru ?? $lastSesi?->kelas?->guru;
                }
            }
            if (!$tutorResolved && $s->asesmen->isNotEmpty()) {
                $tutorResolved = $s->asesmen->first()->guru;
            }

            // Rekap penuh seluruh absensi (tidak terpotong limit take(20))
            $absAllQuery = Absensi::where('siswa_id', $s->id)
                ->whereHas('sesi', fn($sq) => $sq->where('status_sesi', '!=', 'dibatalkan'));
            $totalAbs = (clone $absAllQuery)->count();
            $hadirAbs = (clone $absAllQuery)->where('status', 'hadir')->count();
            $izinAbs = (clone $absAllQuery)->where('status', 'izin')->count();
            $sakitAbs = (clone $absAllQuery)->where('status', 'sakit')->count();
            $alphaAbs = (clone $absAllQuery)->where('status', 'alpha')->count();

            return array_merge($s->toArray(), [
                'kelas' => $kelasResolved,
                'tutor' => $tutorResolved,
                'kehadiran_summary' => [
                    'total' => $totalAbs,
                    'hadir' => $hadirAbs,
                    'izin' => $izinAbs,
                    'sakit' => $sakitAbs,
                    'alpha' => $alphaAbs,
                    'persen' => $totalAbs > 0 ? round(($hadirAbs / $totalAbs) * 100, 1) : 0,
                ],
            ]);
        });

        // Pick which child to detail: query param or first child
        $targetId = $request->query('siswa_id');
        $childDetail = $targetId
            ? $children->firstWhere('id', $targetId)
            : $children->first();

        // Daftar pendaftaran Kelas Trial milik orang tua ini yang masih aktif (belum diterima/ditolak)
        $emailLower = strtolower(trim((string) ($orangtua->email ?: $user->email)));
        $cleanWa = trim((string) ($orangtua->no_wa ?? ''));
        $hasValidWa = preg_match('/\d{6,}/', $cleanWa) === 1;
        $trialRegistrations = Pendaftaran::with(['program', 'guruTrial'])
            ->where('tipe_pendaftaran', 'trial')
            ->where(function ($q) use ($emailLower, $cleanWa, $hasValidWa) {
                $q->whereRaw('LOWER(email) = ?', [$emailLower]);
                if ($hasValidWa) {
                    $q->orWhere('no_wa', $cleanWa);
                }
            })
            ->whereIn('status', ['menunggu', 'diproses', 'ditunda'])
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'ortu'               => $orangtua,
                'children'           => $children,
                'childDetail'        => $childDetail,
                'trialRegistrations' => $trialRegistrations,
            ],
        ]);
    }


    public function tutorJadwal(Request $request)
    {
        $user = $request->user();
        $guru = Guru::where('user_id', $user->id)->first();
        if (!$guru) {
            $guru = Guru::where('email', $user->email)->first();
        }

        if (!$guru) {
            return response()->json(['error' => 'Data guru belum terhubung'], 404);
        }

        $kelas = Kelas::with(['program', 'siswa' => fn($q) => $q->where('status', 'aktif')])
            ->where('guru_id', $guru->id)
            ->whereIn('status', ['aktif', 'penuh'])
            ->get();

        $today = Carbon::today()->toDateString();
        $sesiHariIni = SesiBelajar::with(['kelas.program', 'absensi.siswa', 'nilai.siswa'])
            ->where(function ($q) use ($guru) {
                $q->where('guru_id', $guru->id)
                  ->orWhere('guru_pengganti_id', $guru->id);
            })
            ->where('tanggal', $today)
            ->get();

        $sesiBaseQuery = SesiBelajar::where('status_sesi', '!=', 'dibatalkan')
            ->where(function ($q) use ($guru) {
                $q->where('guru_id', $guru->id)
                  ->orWhere('guru_pengganti_id', $guru->id);
            });
        $totalSesi = (clone $sesiBaseQuery)->count();

        $sesiTerakhir = (clone $sesiBaseQuery)
            ->with(['kelas.program', 'absensi', 'nilai'])
            ->orderBy('tanggal', 'desc')
            ->take(10)
            ->get()
            ->map(function ($s) {
                $arr = $s->toArray();
                $arr['hadir_count'] = $s->absensi->where('status', 'hadir')->count();
                $arr['total_siswa'] = $s->absensi->count();
                $arr['rata_rata_nilai'] = $s->nilai->count() > 0
                    ? round((float) $s->nilai->avg('nilai'), 1)
                    : null;
                return $arr;
            });

        // Sesi terjadwal di mana tutor ini ditugaskan sebagai tutor pengganti
        $sesiPengganti = SesiBelajar::with([
                'kelas.program',
                'kelas.siswa' => fn($q) => $q->where('status', 'aktif'),
                'guru',
            ])
            ->where('guru_pengganti_id', $guru->id)
            ->where('status_sesi', 'terjadwal')
            ->orderBy('tanggal', 'asc')
            ->get();

        $trialTerjadwal = Pendaftaran::with(['program', 'guruTrial'])
            ->where('tipe_pendaftaran', 'trial')
            ->where('guru_trial_id', $guru->id)
            ->whereIn('status', ['menunggu', 'diproses'])
            ->orderBy('tanggal_trial', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $kelas,
            'guru' => $guru,
            'kelas' => $kelas,
            'total_sesi' => $totalSesi,
            'sesi_hari_ini' => $sesiHariIni,
            'sesi_terakhir' => $sesiTerakhir,
            'sesi_pengganti' => $sesiPengganti,
            'trial_terjadwal' => $trialTerjadwal,
        ]);
    }
}
