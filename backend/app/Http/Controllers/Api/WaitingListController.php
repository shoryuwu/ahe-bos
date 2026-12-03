<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WaitingList;
use App\Models\Pendaftaran;
use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\Orangtua;
use App\Models\User;
use App\Models\LogAktivitas;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class WaitingListController extends Controller
{
    public function index(Request $request)
    {
        $query = WaitingList::with(['pendaftaran', 'program']);

        if ($request->filled('program_id')) {
            $query->where('program_id', $request->program_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        } else {
            $query->where('status', '!=', 'dibatalkan');
        }

        $list = $query->orderBy('urutan_antrian')->get();
        return response()->json(['data' => $list]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'pendaftaran_id' => 'required|string|exists:pendaftaran,id',
        ]);

        $pendaftaran = Pendaftaran::find($request->pendaftaran_id);
        if (!$pendaftaran) {
            return response()->json(['error' => 'Data pendaftaran tidak ditemukan'], 404);
        }

        if ($pendaftaran->status === 'diterima') {
            return response()->json(['error' => 'Pendaftaran ini sudah diterima sebelumnya'], 422);
        }
        if ($pendaftaran->status === 'ditolak') {
            return response()->json(['error' => 'Pendaftaran yang sudah ditolak tidak dapat dimasukkan ke waiting list'], 422);
        }

        $existing = WaitingList::where('pendaftaran_id', $pendaftaran->id)
            ->where('status', 'menunggu')
            ->first();

        if ($existing) {
            $pendaftaran->update(['status' => 'ditunda']);
            return response()->json([
                'success' => true,
                'message' => 'Calon siswa sudah berada di dalam antrean waiting list',
                'data' => $existing->load(['pendaftaran', 'program']),
            ]);
        }

        // Prioritaskan rekomendasi_level hasil observasi trial jika ada, baru fallback ke program_diminati
        $rawProgram = $request->program_id
            ?? $pendaftaran->rekomendasi_level
            ?? $pendaftaran->program_diminati
            ?? 'prg-001';
        $program = \App\Models\Program::where('id', $rawProgram)
            ->orWhere('kode', $rawProgram)
            ->orWhereRaw('LOWER(nama) = ?', [strtolower((string) $rawProgram)])
            ->first() ?? \App\Models\Program::orderBy('urutan')->first();

        if (!$program) {
            return response()->json(['error' => 'Program belajar tidak ditemukan'], 422);
        }

        $pendaftaran->update(['status' => 'ditunda']);

        $programId = $program->id;
        $prefJadwal = $request->preferensi_jadwal ?? $pendaftaran->preferensi_jadwal ?? ['fleksibel'];
        if (is_string($prefJadwal)) {
            $prefJadwal = [$prefJadwal];
        }

        $urutan = WaitingList::where('program_id', $programId)
            ->where('status', 'menunggu')
            ->count() + 1;

        $waiting = WaitingList::create([
            'id' => 'wtl-' . Str::random(8),
            'pendaftaran_id' => $pendaftaran->id,
            'program_id' => $programId,
            'preferensi_jadwal' => $prefJadwal,
            'urutan_antrian' => $urutan,
            'status' => 'menunggu',
        ]);

        LogAktivitas::catat(
            $request->user()?->id,
            'tunda_pendaftaran',
            "Memasukkan pendaftaran {$pendaftaran->no_registrasi} ({$pendaftaran->nama_anak}) ke waiting list",
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'message' => 'Pendaftaran berhasil dimasukkan ke waiting list',
            'data' => $waiting->load(['pendaftaran', 'program']),
        ], 201);
    }

    public function assign(Request $request, $id)
    {
        $request->validate([
            'kelas_id' => 'required|string|exists:kelas,id',
        ]);

        $waiting = WaitingList::with('pendaftaran')->find($id);
        if (!$waiting) {
            return response()->json(['error' => 'Data waiting list tidak ditemukan'], 404);
        }

        if ($waiting->status !== 'menunggu') {
            return response()->json(['error' => 'Antrean waiting list ini sudah diproses sebelumnya'], 422);
        }

        $pd = $waiting->pendaftaran;
        if (!$pd) {
            return response()->json(['error' => 'Data pendaftaran terkait tidak ditemukan'], 404);
        }
        if ($pd->status === 'diterima') {
            $waiting->update(['status' => 'ditempatkan']);
            return response()->json(['error' => 'Pendaftaran terkait sudah diterima sebelumnya'], 422);
        }
        if ($pd->status === 'ditolak') {
            $waiting->update(['status' => 'dibatalkan']);
            return response()->json(['error' => 'Pendaftaran yang sudah ditolak tidak dapat ditempatkan ke kelas'], 422);
        }
        if ($pd->tipe_pendaftaran === 'trial' && $pd->status_trial !== 'selesai') {
            return response()->json([
                'error' => 'Pendaftar Kelas Trial harus menyelesaikan sesi observasi trial terlebih dahulu sebelum ditempatkan ke kelas reguler.'
            ], 422);
        }

        $kelas = Kelas::with(['program', 'guru'])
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

        $programMap = [
            'prg-001' => 'pra-membaca',
            'prg-002' => 'level-1',
            'prg-003' => 'level-2',
            'prg-004' => 'level-3',
            'prg-005' => 'lanjutan',
        ];
        $waiting->loadMissing('program');
        $resolvedLevel = $waiting->program?->kode
            ?? $programMap[$waiting->program_id]
            ?? $pd->rekomendasi_level
            ?? $programMap[$pd->program_diminati]
            ?? $kelas->program?->kode
            ?? 'pra-membaca';
        $kelasLevel = $kelas->program?->kode ?? $programMap[$kelas->program_id] ?? null;

        if ($kelasLevel && strtolower($resolvedLevel) !== strtolower($kelasLevel)) {
            return response()->json([
                'error' => "Program antrean ({$resolvedLevel}) tidak sesuai dengan program kelas {$kelas->nama} ({$kelasLevel}). Pilih kelas yang sesuai level."
            ], 422);
        }

        DB::beginTransaction();
        try {
            // Create parent account if not exists (cek email & no_wa agar tidak duplikat)
            $normalizedEmail = strtolower(trim((string) $pd->email));
            $cleanWa = trim((string) $pd->no_wa);
            $hasValidWa = preg_match('/\d{6,}/', $cleanWa) === 1;

            $user = User::whereRaw('LOWER(email) = ?', [$normalizedEmail])->first();
            if ($user && $user->role !== 'orangtua') {
                DB::rollBack();
                return response()->json([
                    'error' => "Email {$normalizedEmail} sudah digunakan oleh akun {$user->role}. Ubah email wali terlebih dahulu."
                ], 422);
            }

            $isPlaceholderEmail = fn(string $e): bool => (bool) preg_match('/^wali\.[^@]+@ahe\.id$/i', $e);
            $orangtua = null;
            if (!$user && $hasValidWa) {
                $candidateOrtu = Orangtua::where('no_wa', $cleanWa)->first();
                if (
                    $candidateOrtu
                    && ($isPlaceholderEmail($normalizedEmail) || $isPlaceholderEmail((string) $candidateOrtu->email))
                ) {
                    $orangtua = $candidateOrtu;
                    if ($orangtua->user_id) {
                        $linkedUser = User::find($orangtua->user_id);
                        if ($linkedUser && $linkedUser->role === 'orangtua') {
                            $user = $linkedUser;
                        }
                    }
                }
            }

            $isNewUser = false;
            if (!$user) {
                $isNewUser = true;
                $user = User::create([
                    'id' => 'usr-ortu-' . Str::random(8),
                    'name' => $pd->nama_ortu,
                    'nama' => $pd->nama_ortu,
                    'email' => $normalizedEmail,
                    'password' => Hash::make('ortu123'),
                    'role' => 'orangtua',
                    'is_active' => true,
                    'password_reset_required' => true,
                ]);
                $user->assignRole('orangtua');
            } elseif (!$user->is_active) {
                $user->update(['is_active' => true]);
            }

            if (!$orangtua) {
                $orangtua = Orangtua::where('user_id', $user->id)->first();
            }
            if (!$orangtua) {
                $orangtua = Orangtua::create([
                    'id' => 'ort-' . Str::random(8),
                    'user_id' => $user->id,
                    'nama' => $pd->nama_ortu,
                    'no_wa' => $pd->no_wa,
                    'email' => $user->email,
                    'alamat' => $pd->alamat,
                    'hubungan' => $pd->hubungan_ortu ?? 'ibu',
                ]);
            }

            // Create student (level sudah diverifikasi sinkron dengan program kelas)
            $tanggalMasuk = now()->toDateString();
            $siswa = Siswa::create([
                'id' => 'sis-' . Str::random(8),
                'orangtua_id' => $orangtua->id,
                'nama' => $pd->nama_anak,
                'tempat_lahir' => $pd->tempat_lahir,
                'tanggal_lahir' => $pd->tanggal_lahir,
                'jenis_kelamin' => $pd->jenis_kelamin,
                'level_saat_ini' => $resolvedLevel,
                'kelas_id' => $request->kelas_id,
                'status' => 'aktif',
                'tanggal_masuk' => $tanggalMasuk,
            ]);

            \App\Models\RiwayatLevel::create([
                'id' => 'rl-' . Str::random(8),
                'siswa_id' => $siswa->id,
                'level' => $resolvedLevel,
                'tanggal_mulai' => $tanggalMasuk,
                'status' => 'sedang',
                'progress_persen' => 0,
            ]);

            $waiting->update(['status' => 'ditempatkan']);
            $pdUpdates = ['status' => 'diterima', 'siswa_id' => $siswa->id];
            if ($pd->tipe_pendaftaran === 'trial') {
                $pdUpdates['status_trial'] = 'dikonversi';
            }
            $pd->update($pdUpdates);

            // Tutup pendaftaran trial menggantung untuk anak yang sama jika ini reguler
            if ($pd->tipe_pendaftaran === 'reguler') {
                Pendaftaran::where('id', '!=', $pd->id)
                    ->where('tipe_pendaftaran', 'trial')
                    ->whereRaw('LOWER(nama_anak) = ?', [strtolower(trim((string) $pd->nama_anak))])
                    ->where(function ($q) use ($pd) {
                        $q->whereRaw('LOWER(email) = ?', [strtolower(trim((string) $pd->email))])
                          ->orWhere('no_wa', trim((string) $pd->no_wa));
                    })
                    ->whereIn('status', ['menunggu', 'diproses', 'ditunda'])
                    ->update([
                        'status' => 'diterima',
                        'status_trial' => 'dikonversi',
                        'siswa_id' => $siswa->id,
                    ]);
            }

            \App\Models\Notifikasi::kirim(
                $user->id,
                'Kursi Kelas Tersedia — Ananda Ditempatkan!',
                "Ananda {$siswa->nama} dari antrean waiting list telah ditempatkan ke kelas {$kelas->nama}.",
                'sukses',
                '/dashboard'
            );
            if ($kelas->guru && $kelas->guru->user_id) {
                \App\Models\Notifikasi::kirim(
                    $kelas->guru->user_id,
                    'Siswa Baru dari Waiting List',
                    "Ananda {$siswa->nama} telah ditempatkan ke kelas {$kelas->nama}.",
                    'info',
                    '/tutor/siswa'
                );
            }

            LogAktivitas::catat($request->user()?->id, 'assign_waiting_list', "Menempatkan antrian {$waiting->id} ke kelas {$request->kelas_id}", $request->ip());

            DB::commit();
            $siswaData = $siswa->load(['kelas', 'orangtua'])->toArray();
            $passwordLabel = $isNewUser
                ? 'ortu123'
                : (Hash::check('ortu123', $user->password)
                    ? 'ortu123 (akun sudah terdaftar sebelumnya — password bawaan belum diganti)'
                    : 'Password pribadi wali murid (gunakan tombol Reset Sandi di menu Data Orang Tua jika lupa)');
            $siswaData['akun_orangtua'] = [
                'email' => $user->email,
                'password' => $passwordLabel,
                'is_new_user' => $isNewUser,
            ];

            return response()->json([
                'success' => true,
                'message' => 'Siswa dari waiting list berhasil ditempatkan di kelas',
                'data' => $siswaData
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal menempatkan siswa: ' . $e->getMessage()], 500);
        }
    }

    public function destroy(Request $request, $id)
    {
        $waiting = WaitingList::with('pendaftaran')->find($id);
        if (!$waiting) {
            return response()->json(['error' => 'Data tidak ditemukan'], 404);
        }

        $pendaftaran = $waiting->pendaftaran;
        $waiting->delete();

        // Kembalikan status pendaftaran dari 'ditunda' ke 'menunggu' jika belum diterima/ditolak
        if ($pendaftaran && $pendaftaran->status === 'ditunda') {
            $hasOtherActiveWl = WaitingList::where('pendaftaran_id', $pendaftaran->id)
                ->where('status', 'menunggu')
                ->exists();
            if (!$hasOtherActiveWl) {
                $pendaftaran->update(['status' => 'menunggu']);
            }
        }

        LogAktivitas::catat(
            $request->user()?->id,
            'hapus_waiting_list',
            "Menghapus antrean waiting list {$id}" . ($pendaftaran ? " ({$pendaftaran->nama_anak})" : ''),
            $request->ip()
        );

        return response()->json(['success' => true, 'message' => 'Antrian waiting list berhasil dihapus']);
    }
}
