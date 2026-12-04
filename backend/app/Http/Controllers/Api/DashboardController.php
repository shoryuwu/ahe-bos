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
use App\Models\WaitingList;
use App\Models\Pengaturan;
use App\Models\Faq;
use App\Models\Testimoni;
use App\Models\Galeri;
use App\Models\LogAktivitas;
use App\Models\Program;
use App\Models\User;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * GET /api/dashboard/admin/bootstrap
     * Mengembalikan seluruh data panel Admin dalam 1 permintaan HTTP tunggal
     * (menggantikan 16 permintaan terpisah yang sebelumnya antre serial di PHP dev server).
     */
    public function adminBootstrap()
    {
        $now = Carbon::now();

        $siswa = Siswa::with(['orangtua', 'kelas.program', 'kelas.guru'])
            ->orderBy('nama')
            ->get();

        $guru = Guru::with([
            'user',
            'kelas' => fn($q) => $q->where('status', '!=', 'nonaktif')
                ->withCount(['siswa' => fn($sq) => $sq->where('status', 'aktif')]),
        ])->orderBy('nama')->get()->map(function ($g) {
            $g->setAttribute('total_kelas', $g->kelas->count());
            $g->setAttribute('total_siswa', (int) $g->kelas->sum('siswa_count'));
            return $g;
        });

        $kelas = Kelas::with([
            'program',
            'guru',
            'siswa' => fn($q) => $q->where('status', 'aktif'),
        ])->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])
            ->orderBy('nama')
            ->get();

        $pendaftaran = Pendaftaran::with(['program', 'guruTrial', 'kelasPilihan'])
            ->orderBy('created_at', 'desc')
            ->get();

        $asesmen = Asesmen::with(['siswa.orangtua', 'guru'])
            ->orderBy('created_at', 'desc')
            ->get();

        $orangtua = Orangtua::with(['user', 'siswa.kelas.program'])
            ->orderBy('nama')
            ->get();

        $sesi = SesiBelajar::with(['kelas.program', 'guru', 'guruPengganti', 'modul', 'absensi', 'nilai'])
            ->orderBy('tanggal', 'desc')
            ->take(100)
            ->get()
            ->map(function ($s) {
                $abs = $s->absensi ?? collect();
                $nil = $s->nilai ?? collect();
                $arr = $s->toArray();
                $arr['jam_mulai'] = $s->kelas?->jam_mulai ?? '-';
                $arr['jam_selesai'] = $s->kelas?->jam_selesai ?? '-';
                $arr['hadir_count'] = $abs->where('status', 'hadir')->count();
                $arr['total_siswa'] = $abs->count();
                $arr['rata_rata_nilai'] = $nil->count() > 0 ? round((float) $nil->avg('nilai'), 1) : null;
                return $arr;
            });

        $waitingList = WaitingList::with(['pendaftaran', 'program'])
            ->where('status', '!=', 'dibatalkan')
            ->orderBy('urutan_antrian')
            ->get();

        $pengaturan = Pengaturan::all()->pluck('value', 'key');
        $faq = Faq::orderBy('urutan')->get();
        $testimoni = Testimoni::orderBy('created_at', 'desc')->get();
        $galeri = Galeri::orderBy('urutan')->get();
        $logAktivitas = LogAktivitas::with('user')->orderBy('created_at', 'desc')->take(50)->get();
        $program = Program::with(['modul'])->withCount(['kelas'])->orderBy('urutan')->get();
        $akun = User::with(['roles', 'guru', 'orangtua'])->orderBy('nama')->get();

        // Hitung stats langsung dari koleksi yang sudah di-load + 1 query agregat kehadiran bulan ini
        $siswaAktif = $siswa->where('status', 'aktif');
        $distribusiLevel = $siswaAktif
            ->groupBy('level_saat_ini')
            ->map(fn($group, $lvl) => ['level_saat_ini' => $lvl, 'count' => $group->count()])
            ->values();

        $absMonth = Absensi::select(
            DB::raw('COUNT(*) as total'),
            DB::raw("SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) as hadir")
        )->whereHas('sesi', function ($q) use ($now) {
            $q->where('status_sesi', '!=', 'dibatalkan')
              ->whereMonth('tanggal', $now->month)
              ->whereYear('tanggal', $now->year);
        })->first();

        $totalAbsMonth = (int) ($absMonth->total ?? 0);
        $hadirMonth = (int) ($absMonth->hadir ?? 0);
        $persentaseKehadiran = $totalAbsMonth > 0 ? round(($hadirMonth / $totalAbsMonth) * 100, 1) : 100;

        return response()->json([
            'success' => true,
            'data' => [
                'stats' => [
                    'stats' => [
                        'total_siswa' => $siswaAktif->count(),
                        'total_guru' => $guru->where('is_active', true)->count(),
                        'total_kelas' => $kelas->whereIn('status', ['aktif', 'penuh'])->count(),
                        'pendaftaran_menunggu' => $pendaftaran->where('status', 'menunggu')->count(),
                        'asesmen_menunggu' => $asesmen->where('status', 'menunggu')->count(),
                        'persentase_kehadiran' => $persentaseKehadiran,
                    ],
                    'distribusi_level' => $distribusiLevel,
                    'pendaftaran_terbaru' => $pendaftaran->take(5)->values(),
                    'asesmen_pending' => $asesmen->where('status', 'menunggu')->take(5)->values(),
                ],
                'pendaftaran' => $pendaftaran,
                'siswa' => $siswa,
                'orangtua' => $orangtua,
                'guru' => $guru,
                'kelas' => $kelas,
                'sesi' => $sesi,
                'asesmen' => $asesmen,
                'waiting_list' => $waitingList,
                'pengaturan' => $pengaturan,
                'faq' => $faq,
                'testimoni' => $testimoni,
                'galeri' => $galeri,
                'log_aktivitas' => $logAktivitas,
                'program' => $program,
                'akun' => $akun,
            ],
        ]);
    }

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

        // 1 query agregat kehadiran untuk SEMUA anak sekaligus (menghilangkan 5N+1 query)
        $siswaIds = $allSiswa->pluck('id')->all();
        $absCountsBySiswa = [];
        if (!empty($siswaIds)) {
            $rows = Absensi::select('siswa_id', 'status', DB::raw('COUNT(*) as cnt'))
                ->whereIn('siswa_id', $siswaIds)
                ->whereHas('sesi', fn($sq) => $sq->where('status_sesi', '!=', 'dibatalkan'))
                ->groupBy('siswa_id', 'status')
                ->get();
            foreach ($rows as $row) {
                $absCountsBySiswa[$row->siswa_id][$row->status] = (int) $row->cnt;
            }
        }

        // Batch load sesi terakhir hanya untuk anak yang tidak punya kelas aktif (lulus/nonaktif)
        $fallbackSesiIds = $allSiswa
            ->filter(fn($s) => !$s->kelas && $s->absensi->isNotEmpty() && $s->absensi->first()->sesi_id)
            ->map(fn($s) => $s->absensi->first()->sesi_id)
            ->unique()
            ->values()
            ->all();
        $fallbackSesiMap = !empty($fallbackSesiIds)
            ? SesiBelajar::with(['kelas.program', 'guru'])->whereIn('id', $fallbackSesiIds)->get()->keyBy('id')
            : collect();

        // Reshape each siswa to include computed fields expected by frontend
        $children = $allSiswa->map(function ($s) use ($absCountsBySiswa, $fallbackSesiMap) {
            $kelasResolved = $s->kelas;
            $tutorResolved = $s->kelas?->guru;

            // Fallback kelas & tutor terakhir untuk anak yang sudah lulus / nonaktif
            if (!$kelasResolved) {
                $lastAbs = $s->absensi->first();
                if ($lastAbs && $lastAbs->sesi_id) {
                    $lastSesi = $fallbackSesiMap->get($lastAbs->sesi_id);
                    $kelasResolved = $lastSesi?->kelas;
                    $tutorResolved = $lastSesi?->guru ?? $lastSesi?->kelas?->guru;
                }
            }
            if (!$tutorResolved && $s->asesmen->isNotEmpty()) {
                $tutorResolved = $s->asesmen->first()->guru;
            }

            // Rekap penuh seluruh absensi dari 1 query agregat
            $counts = $absCountsBySiswa[$s->id] ?? [];
            $hadirAbs = $counts['hadir'] ?? 0;
            $izinAbs = $counts['izin'] ?? 0;
            $sakitAbs = $counts['sakit'] ?? 0;
            $alphaAbs = $counts['alpha'] ?? 0;
            $totalAbs = $hadirAbs + $izinAbs + $sakitAbs + $alphaAbs;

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
