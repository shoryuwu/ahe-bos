<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Siswa;
use App\Models\Orangtua;
use App\Models\User;
use App\Models\Kelas;
use App\Models\RiwayatLevel;
use App\Models\LogAktivitas;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class SiswaController extends Controller
{
    private function normalizeLevel(?string $level, ?Kelas $kelas = null): string
    {
        $map = [
            'prg-001' => 'pra-membaca',
            'prg-002' => 'level-1',
            'prg-003' => 'level-2',
            'prg-004' => 'level-3',
            'prg-005' => 'lanjutan',
            'pra membaca' => 'pra-membaca',
            'pra-membaca' => 'pra-membaca',
            'level 1' => 'level-1',
            'level-1' => 'level-1',
            'level 2' => 'level-2',
            'level-2' => 'level-2',
            'level 3' => 'level-3',
            'level-3' => 'level-3',
            'lanjutan' => 'lanjutan',
        ];

        if ($level) {
            $key = strtolower(trim($level));
            if (isset($map[$key])) {
                return $map[$key];
            }
            $slug = Str::slug($level);
            if (isset($map[$slug])) {
                return $map[$slug];
            }
            return $slug ?: 'pra-membaca';
        }

        if ($kelas) {
            $kelas->loadMissing('program');
            if ($kelas->program?->kode) {
                return $this->normalizeLevel($kelas->program->kode);
            }
            if ($kelas->program_id && isset($map[strtolower($kelas->program_id)])) {
                return $map[strtolower($kelas->program_id)];
            }
        }

        return 'pra-membaca';
    }

    private function deniesAccess(Request $request, Siswa $siswa): bool
    {
        $user = $request->user();
        if (!$user) {
            return false;
        }
        if ($user->role === 'orangtua') {
            $siswa->loadMissing('orangtua');
            return !$siswa->orangtua || $siswa->orangtua->user_id !== $user->id;
        }
        if ($user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            $siswa->loadMissing('kelas');
            return !$guruId || !$siswa->kelas || $siswa->kelas->guru_id !== $guruId;
        }
        return false;
    }

    public function index(Request $request)
    {
        $query = Siswa::with(['orangtua', 'kelas.program', 'kelas.guru']);

        $user = $request->user();
        if ($user && $user->role === 'orangtua') {
            $query->whereHas('orangtua', function ($oq) use ($user) {
                $oq->where('user_id', $user->id);
            });
        } elseif ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            $query->where('status', 'aktif')
                ->whereHas('kelas', fn($kq) => $kq->where('guru_id', $guruId ?: '__none__'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('kelas_id')) {
            $query->where('kelas_id', $request->kelas_id);
        }

        if ($request->filled('level')) {
            $levelParam = $request->level;
            $normalized = $this->normalizeLevel($levelParam);
            $query->where(function ($q) use ($levelParam, $normalized) {
                $q->where('level_saat_ini', $normalized)
                  ->orWhere('level_saat_ini', $levelParam);
            });
        }

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('nama', 'ilike', "%{$s}%")
                  ->orWhereHas('orangtua', function ($oq) use ($s) {
                      $oq->where('nama', 'ilike', "%{$s}%");
                  });
            });
        }

        $siswa = $query->orderBy('nama')->get();

        return response()->json(['data' => $siswa]);
    }

    public function show(Request $request, $id)
    {
        $siswa = Siswa::with([
            'orangtua',
            'kelas.program',
            'kelas.guru',
            'riwayatLevel',
            'asesmen' => function ($q) {
                $q->with('guru')->orderBy('tanggal_persetujuan', 'desc');
            },
            'pencapaian',
            'progressIndikator' => function ($q) {
                $q->orderBy('bulan', 'desc');
            },
            'catatan' => function ($q) {
                $q->with('guru')->orderBy('tanggal', 'desc');
            },
            'absensi' => function ($q) {
                $q->whereHas('sesi', fn($sq) => $sq->where('status_sesi', '!=', 'dibatalkan'))
                  ->with('sesi')
                  ->orderBy('created_at', 'desc')
                  ->take(12);
            },
            'nilaiSesi' => function ($q) {
                $q->whereHas('sesi', fn($sq) => $sq->where('status_sesi', '!=', 'dibatalkan'));
            },
        ])->find($id);

        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap data anak ini'], 403);
        }

        $nilaiBySesi = $siswa->nilaiSesi->keyBy('sesi_id');
        $riwayatSesi = $siswa->absensi
            ->sortByDesc(fn($ab) => $ab->sesi?->tanggal ?? $ab->created_at)
            ->values()
            ->map(function ($ab) use ($nilaiBySesi) {
                $n = $nilaiBySesi->get($ab->sesi_id);
                return [
                    'id' => $ab->sesi_id,
                    'tanggal' => $ab->sesi?->tanggal?->format('Y-m-d') ?? (string) $ab->sesi?->tanggal,
                    'materi' => $ab->sesi?->materi ?? 'Sesi Rutin',
                    'status_hadir' => $ab->status,
                    'nilai' => $n?->nilai,
                    'mood' => $n?->mood,
                ];
            });

        $payload = $siswa->toArray();
        $payload['tutor'] = $siswa->kelas?->guru;
        $payload['riwayat_sesi'] = $riwayatSesi;

        return response()->json(['data' => $payload]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'nama' => 'required|string|max:255',
            'tempat_lahir' => 'nullable|string|max:120',
            'tanggal_lahir' => 'required|date|before_or_equal:today',
            'jenis_kelamin' => 'required|in:L,P',
            'orangtua_id' => 'nullable|string|exists:orangtua,id',
            'nama_ortu' => 'required_without:orangtua_id|nullable|string|max:255',
            'no_wa_ortu' => 'nullable|string|max:30',
            'email_ortu' => 'nullable|email|max:255',
            'alamat_ortu' => 'nullable|string|max:500',
            'hubungan_ortu' => 'nullable|in:ayah,ibu,wali',
            'kelas_id' => 'nullable|string|exists:kelas,id',
            'level_saat_ini' => 'nullable|string|max:100',
            'tanggal_masuk' => 'nullable|date',
        ]);

        $usiaAnak = \Carbon\Carbon::parse($request->tanggal_lahir)->age;
        if ($usiaAnak < 3 || $usiaAnak > 8) {
            return response()->json([
                'error' => 'Usia siswa harus berada pada rentang 3 hingga 8 tahun.'
            ], 422);
        }

        $kelas = null;
        if ($request->filled('kelas_id')) {
            $kelas = Kelas::with('program')
                ->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])
                ->find($request->kelas_id);

            if (!$kelas) {
                return response()->json(['error' => 'Kelas tidak ditemukan'], 404);
            }
            if ($kelas->status === 'nonaktif') {
                return response()->json(['error' => "Kelas {$kelas->nama} sedang nonaktif"], 422);
            }
            $maxKapasitas = $kelas->kapasitas ?? 2;
            if ($kelas->siswa_count >= $maxKapasitas) {
                return response()->json([
                    'error' => "Kelas {$kelas->nama} sudah penuh (maksimal {$maxKapasitas} anak per guru)"
                ], 422);
            }
            if ($request->filled('level_saat_ini')) {
                $requestedLevel = $this->normalizeLevel($request->input('level_saat_ini'));
                $kelasLevel = $this->normalizeLevel(null, $kelas);
                if ($requestedLevel !== $kelasLevel) {
                    return response()->json([
                        'error' => "Level awal siswa ({$requestedLevel}) tidak sesuai dengan program kelas {$kelas->nama} ({$kelasLevel}). Pilih kelas yang sesuai level atau kosongkan alokasi kelas."
                    ], 422);
                }
            }
        }

        DB::beginTransaction();
        try {
            $orangtuaId = $request->input('orangtua_id');
            $akunDibuat = null;

            if (!$orangtuaId) {
                $rawNoWa = trim((string) $request->input('no_wa_ortu', ''));
                $hasValidWa = $rawNoWa !== '' && $rawNoWa !== '-';
                $digitsWa = preg_replace('/[^0-9]/', '', $rawNoWa);

                $rawEmail = strtolower(trim((string) $request->input('email_ortu', '')));
                $emailOrtu = $rawEmail !== ''
                    ? $rawEmail
                    : ('wali.' . ($digitsWa ?: Str::lower(Str::random(6))) . '@ahe.id');
                $noWaOrtu = $hasValidWa ? $rawNoWa : '-';

                $orangtuaQuery = Orangtua::whereRaw('LOWER(email) = ?', [$emailOrtu]);
                if ($hasValidWa) {
                    $orangtuaQuery->orWhere('no_wa', $noWaOrtu);
                }
                $orangtua = $orangtuaQuery->first();

                $isNewUser = false;
                if (!$orangtua) {
                    $user = User::whereRaw('LOWER(email) = ?', [$emailOrtu])->first();
                    if ($user && $user->role !== 'orangtua') {
                        DB::rollBack();
                        return response()->json([
                            'error' => "Email {$emailOrtu} sudah digunakan oleh akun {$user->role}. Gunakan email lain untuk wali murid."
                        ], 422);
                    }
                    if (!$user) {
                        $isNewUser = true;
                        $user = User::create([
                            'id' => 'usr-ortu-' . Str::random(8),
                            'name' => $request->nama_ortu,
                            'nama' => $request->nama_ortu,
                            'email' => $emailOrtu,
                            'password' => Hash::make('ortu123'),
                            'role' => 'orangtua',
                            'is_active' => true,
                            'password_reset_required' => true,
                        ]);
                        $user->assignRole('orangtua');
                    } elseif (!$user->is_active) {
                        $user->update(['is_active' => true]);
                    }
                    $orangtua = Orangtua::create([
                        'id' => 'ort-' . Str::random(8),
                        'user_id' => $user->id,
                        'nama' => $request->nama_ortu,
                        'no_wa' => $noWaOrtu,
                        'email' => $emailOrtu,
                        'alamat' => trim((string) $request->input('alamat_ortu', '')) ?: '-',
                        'hubungan' => $request->input('hubungan_ortu') ?: 'ibu',
                    ]);

                    $akunDibuat = [
                        'email' => $user->email,
                        'password_default' => $isNewUser
                            ? 'ortu123'
                            : (Hash::check('ortu123', $user->password)
                                ? 'ortu123 (akun sudah terdaftar sebelumnya — password bawaan belum diganti)'
                                : 'Password pribadi wali murid (gunakan tombol Reset Sandi di menu Data Orang Tua jika lupa)'),
                        'is_new_user' => $isNewUser,
                    ];
                } else {
                    $existingUser = $orangtua->user_id ? User::find($orangtua->user_id) : null;
                    if ($existingUser && !$existingUser->is_active && $existingUser->role === 'orangtua') {
                        $existingUser->update(['is_active' => true]);
                    }
                    $akunDibuat = [
                        'email' => $existingUser?->email ?? $orangtua->email,
                        'password_default' => ($existingUser && Hash::check('ortu123', $existingUser->password))
                            ? 'ortu123 (akun sudah terdaftar sebelumnya — password bawaan belum diganti)'
                            : 'Password pribadi wali murid (gunakan tombol Reset Sandi di menu Data Orang Tua jika lupa)',
                        'is_new_user' => false,
                    ];
                }

                $orangtuaId = $orangtua->id;
            } else {
                $existingOrtu = Orangtua::find($orangtuaId);
                if ($existingOrtu) {
                    $existingUser = $existingOrtu->user_id ? User::find($existingOrtu->user_id) : null;
                    if ($existingUser && !$existingUser->is_active && $existingUser->role === 'orangtua') {
                        $existingUser->update(['is_active' => true]);
                    }
                    $akunDibuat = [
                        'email' => $existingUser?->email ?? $existingOrtu->email,
                        'password_default' => ($existingUser && Hash::check('ortu123', $existingUser->password))
                            ? 'ortu123 (akun sudah terdaftar sebelumnya — password bawaan belum diganti)'
                            : 'Password pribadi wali murid (gunakan tombol Reset Sandi di menu Data Orang Tua jika lupa)',
                        'is_new_user' => false,
                    ];
                }
            }

            $resolvedLevel = $this->normalizeLevel($request->input('level_saat_ini'), $kelas);
            $tanggalMasuk = $request->input('tanggal_masuk') ?? now()->toDateString();

            $siswa = Siswa::create([
                'id' => 'sis-' . Str::random(8),
                'orangtua_id' => $orangtuaId,
                'nama' => $request->nama,
                'tempat_lahir' => $request->tempat_lahir,
                'tanggal_lahir' => $request->tanggal_lahir,
                'jenis_kelamin' => $request->jenis_kelamin,
                'level_saat_ini' => $resolvedLevel,
                'kelas_id' => $request->filled('kelas_id') ? $request->kelas_id : null,
                'status' => 'aktif',
                'tanggal_masuk' => $tanggalMasuk,
            ]);

            RiwayatLevel::create([
                'id' => 'rl-' . Str::random(8),
                'siswa_id' => $siswa->id,
                'level' => $resolvedLevel,
                'tanggal_mulai' => $tanggalMasuk,
                'status' => 'sedang',
                'progress_persen' => 0,
            ]);

            LogAktivitas::catat($request->user()?->id, 'tambah_siswa', "Menambahkan siswa {$siswa->nama}", $request->ip());

            DB::commit();

            return response()->json([
                'message' => 'Siswa berhasil ditambahkan',
                'data' => $siswa->load(['orangtua', 'kelas']),
                'akun_dibuat' => $akunDibuat,
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal menambahkan siswa: ' . $e->getMessage()], 500);
        }
    }

    public function update(Request $request, $id)
    {
        $siswa = Siswa::find($id);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        $request->validate([
            'nama' => 'sometimes|required|string|max:255',
            'tempat_lahir' => 'nullable|string|max:120',
            'tanggal_lahir' => 'sometimes|required|date|before_or_equal:today',
            'jenis_kelamin' => 'sometimes|in:L,P',
            'level_saat_ini' => 'sometimes|required|string|max:100',
            'kelas_id' => 'nullable|string|exists:kelas,id',
            'status' => 'sometimes|in:aktif,nonaktif,lulus',
            'tanggal_masuk' => 'nullable|date',
            'tanggal_keluar' => 'nullable|date',
        ]);

        $payload = $request->only([
            'nama', 'tempat_lahir', 'tanggal_lahir', 'jenis_kelamin',
            'level_saat_ini', 'kelas_id', 'status', 'tanggal_masuk', 'tanggal_keluar'
        ]);

        $targetStatus = $payload['status'] ?? $siswa->status;
        $targetLevel = isset($payload['level_saat_ini'])
            ? $this->normalizeLevel($payload['level_saat_ini'])
            : $this->normalizeLevel($siswa->level_saat_ini);
        if (isset($payload['level_saat_ini'])) {
            $payload['level_saat_ini'] = $targetLevel;
        }

        if (in_array($targetStatus, ['nonaktif', 'lulus'], true)) {
            $payload['kelas_id'] = null;
            $payload['tanggal_keluar'] = $payload['tanggal_keluar'] ?? now()->toDateString();
        } else {
            $targetKelasId = array_key_exists('kelas_id', $payload) ? $payload['kelas_id'] : $siswa->kelas_id;
            if ($targetKelasId) {
                $kelasBaru = Kelas::with('program')
                    ->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])
                    ->find($targetKelasId);
                if (!$kelasBaru || $kelasBaru->status === 'nonaktif') {
                    return response()->json(['error' => 'Kelas tujuan tidak valid atau sedang nonaktif'], 422);
                }
                if ($targetKelasId !== $siswa->kelas_id) {
                    $maxKapasitas = $kelasBaru->kapasitas ?? 2;
                    if ($kelasBaru->siswa_count >= $maxKapasitas) {
                        return response()->json([
                            'error' => "Kelas {$kelasBaru->nama} sudah penuh (maksimal {$maxKapasitas} anak per guru)"
                        ], 422);
                    }
                }
                $kelasLevel = $kelasBaru->program?->kode ? $this->normalizeLevel($kelasBaru->program->kode) : null;
                if ($kelasLevel && $targetLevel !== $kelasLevel) {
                    return response()->json([
                        'error' => "Level siswa ({$targetLevel}) tidak sesuai dengan program kelas {$kelasBaru->nama} ({$kelasLevel}). Pindahkan siswa ke kelas yang sesuai level atau kosongkan kelas terlebih dahulu."
                    ], 422);
                }
            }
        }

        $oldLevel = $this->normalizeLevel($siswa->level_saat_ini);
        $siswa->update($payload);

        if ($targetLevel !== $oldLevel) {
            RiwayatLevel::where('siswa_id', $siswa->id)
                ->where('status', 'sedang')
                ->update([
                    'status' => 'selesai',
                    'tanggal_selesai' => now()->toDateString(),
                ]);
            RiwayatLevel::create([
                'id' => 'rl-' . Str::random(8),
                'siswa_id' => $siswa->id,
                'level' => $targetLevel,
                'tanggal_mulai' => now()->toDateString(),
                'status' => 'sedang',
                'progress_persen' => 0,
            ]);
        }

        // Sinkronkan status aktif akun orang tua bila status siswa berubah lewat update()
        if (isset($payload['status'])) {
            $this->syncParentUserActiveStatus($siswa->fresh('orangtua'), $payload['status']);
        }

        LogAktivitas::catat($request->user()?->id, 'update_siswa', "Mengubah data siswa {$siswa->nama}", $request->ip());

        return response()->json([
            'message' => 'Data siswa berhasil diperbarui',
            'data' => $siswa->load(['orangtua', 'kelas'])
        ]);
    }

    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:aktif,nonaktif,lulus',
            'kelas_id' => 'nullable|string|exists:kelas,id',
        ]);

        $siswa = Siswa::with('orangtua')->find($id);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        DB::beginTransaction();
        try {
            $updates = [
                'status' => $request->status,
                'tanggal_keluar' => in_array($request->status, ['nonaktif', 'lulus'], true) ? now()->toDateString() : null,
            ];

            if (in_array($request->status, ['nonaktif', 'lulus'], true)) {
                // Lepas kursi kelas agar kuota rombel langsung terbuka kembali
                $updates['kelas_id'] = null;
            } elseif ($request->filled('kelas_id')) {
                $kelasBaru = Kelas::with('program')
                    ->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])
                    ->find($request->kelas_id);
                if (!$kelasBaru || $kelasBaru->status === 'nonaktif') {
                    DB::rollBack();
                    return response()->json(['error' => 'Kelas tidak valid atau sedang nonaktif'], 422);
                }
                $maxKapasitas = $kelasBaru->kapasitas ?? 2;
                if ($kelasBaru->siswa_count >= $maxKapasitas) {
                    DB::rollBack();
                    return response()->json([
                        'error' => "Kelas {$kelasBaru->nama} sudah penuh (maksimal {$maxKapasitas} anak per guru)"
                    ], 422);
                }
                $siswaLevel = $this->normalizeLevel($siswa->level_saat_ini);
                $kelasLevel = $kelasBaru->program?->kode ? $this->normalizeLevel($kelasBaru->program->kode) : null;
                if ($kelasLevel && $siswaLevel !== $kelasLevel) {
                    DB::rollBack();
                    return response()->json([
                        'error' => "Level siswa ({$siswaLevel}) tidak sesuai dengan program kelas {$kelasBaru->nama} ({$kelasLevel})."
                    ], 422);
                }
                $updates['kelas_id'] = $kelasBaru->id;
            }

            $siswa->update($updates);

            // Sinkronkan status aktif akun orang tua berdasarkan apakah masih punya anak aktif/lulus atau pendaftaran aktif
            $this->syncParentUserActiveStatus($siswa, $request->status);

            LogAktivitas::catat($request->user()?->id, 'ubah_status_siswa', "Mengubah status siswa {$siswa->nama} ke {$request->status}", $request->ip());

            DB::commit();

            return response()->json([
                'message' => "Status siswa berhasil diubah menjadi {$request->status}",
                'data' => $siswa->fresh(['orangtua', 'kelas'])
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal mengubah status siswa: ' . $e->getMessage()], 500);
        }
    }

    public function getAbsensi(Request $request, $id)
    {
        $siswa = Siswa::with('orangtua')->find($id);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap data anak ini'], 403);
        }

        $absensi = $siswa->absensi()
            ->whereHas('sesi', fn($q) => $q->where('status_sesi', '!=', 'dibatalkan'))
            ->with('sesi.guru')
            ->orderBy('created_at', 'desc')
            ->get();
        return response()->json(['data' => $absensi]);
    }

    public function getNilai(Request $request, $id)
    {
        $siswa = Siswa::with('orangtua')->find($id);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap data anak ini'], 403);
        }

        $nilai = $siswa->nilaiSesi()
            ->whereHas('sesi', fn($q) => $q->where('status_sesi', '!=', 'dibatalkan'))
            ->with('sesi.guru')
            ->orderBy('created_at', 'desc')
            ->get();
        return response()->json(['data' => $nilai]);
    }

    public function getKosakata(Request $request, $id)
    {
        $siswa = Siswa::with('orangtua')->find($id);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap data anak ini'], 403);
        }

        $kosakata = $siswa->kosakata()->orderBy('kata')->get();
        return response()->json(['data' => $kosakata]);
    }

    public function getProgress(Request $request, $id)
    {
        $siswa = Siswa::with('orangtua')->find($id);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap data anak ini'], 403);
        }

        $progress = $siswa->progressIndikator()->orderBy('bulan', 'asc')->get();
        return response()->json(['data' => $progress]);
    }

    public function getCatatan(Request $request, $id)
    {
        $siswa = Siswa::with('orangtua')->find($id);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap data anak ini'], 403);
        }

        $catatan = $siswa->catatan()->with('guru')->orderBy('tanggal', 'desc')->get();
        return response()->json(['data' => $catatan]);
    }

    public function getPencapaian(Request $request, $id)
    {
        $siswa = Siswa::with('orangtua')->find($id);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap data anak ini'], 403);
        }

        $pencapaian = $siswa->pencapaian()->orderBy('tanggal_raih', 'desc')->get();
        return response()->json(['data' => $pencapaian]);
    }

    private function syncParentUserActiveStatus(?Siswa $siswa, string $newStatus): void
    {
        if (!$siswa || !$siswa->orangtua || !$siswa->orangtua->user_id) {
            return;
        }
        $ortuUser = User::find($siswa->orangtua->user_id);
        if (!$ortuUser || $ortuUser->role !== 'orangtua') {
            return;
        }

        if ($newStatus === 'aktif') {
            if (!$ortuUser->is_active) {
                $ortuUser->update(['is_active' => true]);
            }
            return;
        }

        if ($newStatus === 'nonaktif') {
            $hasOtherActiveOrGrad = Siswa::where('orangtua_id', $siswa->orangtua_id)
                ->where('id', '!=', $siswa->id)
                ->whereIn('status', ['aktif', 'lulus'])
                ->exists();

            $emailLower = strtolower(trim((string) ($siswa->orangtua->email ?: $ortuUser->email)));
            $cleanWa = trim((string) ($siswa->orangtua->no_wa ?? ''));
            $hasValidWa = preg_match('/\d{6,}/', $cleanWa) === 1;

            $hasActivePendaftaran = \App\Models\Pendaftaran::where(function ($q) use ($emailLower, $cleanWa, $hasValidWa) {
                $q->whereRaw('LOWER(email) = ?', [$emailLower]);
                if ($hasValidWa) {
                    $q->orWhere('no_wa', $cleanWa);
                }
            })
                ->whereIn('status', ['menunggu', 'diproses', 'ditunda'])
                ->exists();

            if (!$hasOtherActiveOrGrad && !$hasActivePendaftaran) {
                $ortuUser->update(['is_active' => false]);
                $ortuUser->tokens()->delete();
            }
        }
    }
}
