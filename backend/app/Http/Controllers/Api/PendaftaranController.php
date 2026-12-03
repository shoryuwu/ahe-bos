<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pendaftaran;
use App\Models\Siswa;
use App\Models\Orangtua;
use App\Models\User;
use App\Models\Kelas;
use App\Models\WaitingList;
use App\Models\LogAktivitas;
use App\Models\Notifikasi;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class PendaftaranController extends Controller
{
    public function index(Request $request)
    {
        $query = Pendaftaran::with(['program', 'guruTrial', 'kelasPilihan']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('tipe')) {
            $query->where('tipe_pendaftaran', $request->tipe);
        }

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('no_registrasi', 'ilike', "%{$s}%")
                  ->orWhere('nama_anak', 'ilike', "%{$s}%")
                  ->orWhere('nama_ortu', 'ilike', "%{$s}%")
                  ->orWhere('no_wa', 'like', "%{$s}%");
            });
        }

        $pendaftaran = $query->orderBy('created_at', 'desc')->get();
        return response()->json(['data' => $pendaftaran]);
    }

    public function show($id)
    {
        $pendaftaran = Pendaftaran::with(['program', 'guruTrial', 'kelasPilihan', 'siswa'])->find($id);
        if (!$pendaftaran) {
            return response()->json(['error' => 'Pendaftaran tidak ditemukan'], 404);
        }

        return response()->json(['data' => $pendaftaran]);
    }

    public function store(Request $request)
    {
        $noWa = $request->input('no_wa') ?? $request->input('no_wa_ortu');
        $email = $request->input('email') ?? $request->input('email_ortu');
        $hubungan = $request->input('hubungan_ortu') ?? $request->input('hubungan') ?? 'ibu';

        if ($noWa !== null && !$request->filled('no_wa')) {
            $request->merge(['no_wa' => $noWa]);
        }

        if (!$request->filled('email')) {
            if (!empty($email)) {
                $request->merge(['email' => $email]);
            } elseif ($request->has('email_ortu') && !empty($noWa)) {
                $cleanWa = preg_replace('/[^0-9]/', '', (string) $noWa) ?: Str::random(6);
                $request->merge(['email' => "wali.{$cleanWa}@ahe.id"]);
            }
        }

        $kelasPilihanId = $request->input('kelas_pilihan_id') ?? $request->input('selected_kelas_id');
        if ($kelasPilihanId === '') {
            $kelasPilihanId = null;
        }
        $request->merge([
            'hubungan_ortu' => $hubungan,
            'kelas_pilihan_id' => $kelasPilihanId,
        ]);

        $request->validate([
            'tipe_pendaftaran' => 'nullable|in:reguler,trial',
            'nama_anak' => 'required|string|max:255',
            'tanggal_lahir' => 'required|date|before_or_equal:today',
            'jenis_kelamin' => 'required|in:L,P',
            'nama_ortu' => 'required|string|max:255',
            'hubungan_ortu' => 'nullable|string',
            'no_wa' => 'required|string',
            'email' => 'required|email',
            'alamat' => 'required|string',
            'program_diminati' => 'required|string|exists:program,id',
            'kelas_pilihan_id' => 'nullable|string|exists:kelas,id',
        ]);

        $usiaAnak = \Carbon\Carbon::parse($request->tanggal_lahir)->age;
        if ($usiaAnak < 3 || $usiaAnak > 8) {
            return response()->json([
                'success' => false,
                'error' => 'Usia calon siswa harus berada pada rentang 3 hingga 8 tahun.'
            ], 422);
        }

        $tipe = $request->tipe_pendaftaran ?? 'reguler';

        // Blokir jika anak sudah resmi diterima (baik lewat trial maupun reguler),
        // atau sudah memiliki pendaftaran aktif pada tipe yang sama / reguler.
        // Tetap izinkan anak trial yang belum diterima (menunggu/diproses/ditunda) untuk mendaftar reguler.
        $duplikat = Pendaftaran::whereRaw('LOWER(nama_anak) = ?', [strtolower(trim($request->nama_anak))])
            ->where(function ($q) use ($request) {
                $q->whereRaw('LOWER(email) = ?', [strtolower(trim($request->email))])
                  ->orWhere('no_wa', trim((string) $request->no_wa));
            })
            ->whereDate('tanggal_lahir', $request->tanggal_lahir)
            ->where(function ($q) use ($tipe) {
                $q->where('status', 'diterima')
                  ->orWhere(function ($q2) use ($tipe) {
                      $q2->whereIn('status', ['menunggu', 'diproses', 'ditunda'])
                         ->where(function ($q3) use ($tipe) {
                             $q3->where('tipe_pendaftaran', $tipe)
                                ->orWhere('tipe_pendaftaran', 'reguler');
                         });
                  });
            })
            ->exists();

        if ($duplikat) {
            return response()->json([
                'success' => false,
                'error' => $tipe === 'trial'
                    ? 'Anak dengan data tersebut sudah terdaftar aktif atau sudah memiliki pendaftaran trial/reguler di sistem'
                    : 'Anak dengan data tersebut sudah terdaftar aktif atau memiliki pendaftaran reguler yang sedang diproses'
            ], 422);
        }

        // Jika kelas_pilihan_id dipilih, pastikan sesuai program_diminati dan tidak nonaktif
        $validKelasPilihanId = null;
        if ($kelasPilihanId) {
            $kelasPilihan = Kelas::find($kelasPilihanId);
            if ($kelasPilihan && $kelasPilihan->status !== 'nonaktif' && $kelasPilihan->program_id === $request->program_diminati) {
                $validKelasPilihanId = $kelasPilihan->id;
            }
        }

        $year = date('Y');
        $prefix = ($tipe === 'trial') ? "TRL-{$year}-" : "REG-{$year}-";

        $existingRegs = Pendaftaran::where('no_registrasi', 'like', "{$prefix}%")->pluck('no_registrasi');
        $maxSeq = 0;
        foreach ($existingRegs as $regNo) {
            $suffix = (int) substr($regNo, strlen($prefix));
            if ($suffix > $maxSeq) {
                $maxSeq = $suffix;
            }
        }
        $noRegistrasi = $prefix . str_pad($maxSeq + 1, 3, '0', STR_PAD_LEFT);

        $id = 'reg-' . Str::random(8);

        $prefJadwal = $request->preferensi_jadwal;
        if (is_string($prefJadwal) && $prefJadwal !== '') {
            $prefJadwal = [$prefJadwal];
        }

        $catatanKhusus = $request->catatan_khusus;
        if (!$catatanKhusus && ($request->filled('pengalaman') || $request->filled('sumber_info'))) {
            $parts = [];
            if ($request->filled('pengalaman')) $parts[] = "Pengalaman: {$request->pengalaman}";
            if ($request->filled('sumber_info')) $parts[] = "Sumber info: {$request->sumber_info}";
            $catatanKhusus = implode(' | ', $parts);
        }

        $pendaftaran = Pendaftaran::create([
            'id' => $id,
            'no_registrasi' => $noRegistrasi,
            'tipe_pendaftaran' => $tipe,
            'nama_anak' => $request->nama_anak,
            'tempat_lahir' => $request->tempat_lahir,
            'tanggal_lahir' => $request->tanggal_lahir,
            'jenis_kelamin' => $request->jenis_kelamin,
            'nama_ortu' => $request->nama_ortu,
            'hubungan_ortu' => $request->hubungan_ortu ?? 'ibu',
            'no_wa' => $request->no_wa,
            'email' => strtolower(trim($request->email)),
            'alamat' => $request->alamat,
            'program_diminati' => $request->program_diminati,
            'kelas_pilihan_id' => $validKelasPilihanId,
            'preferensi_jadwal' => $prefJadwal,
            'catatan_khusus' => $catatanKhusus,
            'status' => 'menunggu',
            'status_trial' => $tipe === 'trial' ? 'belum_dijadwalkan' : null,
        ]);

        // Notifikasi ke admin
        $admins = User::where('role', 'admin')->get();
        foreach ($admins as $admin) {
            Notifikasi::kirim(
                $admin->id,
                $tipe === 'trial' ? 'Pendaftaran Kelas Trial Baru' : 'Pendaftaran Reguler Baru',
                $tipe === 'trial'
                    ? "Permintaan Kelas Trial Gratis atas nama {$pendaftaran->nama_anak} ({$pendaftaran->no_registrasi})"
                    : "Pendaftaran reguler baru atas nama {$pendaftaran->nama_anak} ({$pendaftaran->no_registrasi})",
                'info',
                "/admin?tab=pendaftaran"
            );
        }

        $pesan = ($pendaftaran->tipe_pendaftaran === 'trial')
            ? 'Pendaftaran kelas trial gratis Anda telah kami terima dan sedang menunggu konfirmasi jadwal dari Admin AHE Karang Joang.'
            : 'Berkas pendaftaran reguler Anda telah berhasil tercatat dan sedang dalam proses verifikasi oleh Admin AHE Karang Joang.';

        return response()->json([
            'success' => true,
            'message' => 'Pendaftaran berhasil dikirim',
            'data' => array_merge($pendaftaran->toArray(), [
                'pesan' => $pesan,
            ])
        ], 201);
    }

    public function jadwalTrial(Request $request, $id)
    {
        $request->validate([
            'tanggal_trial' => 'required|date',
            'jam_trial' => 'required|string|max:30',
            'guru_trial_id' => 'required|string|exists:guru,id',
            'catatan_admin' => 'nullable|string',
        ]);

        $pendaftaran = Pendaftaran::find($id);
        if (!$pendaftaran) {
            return response()->json(['error' => 'Pendaftaran tidak ditemukan'], 404);
        }

        if ($pendaftaran->tipe_pendaftaran !== 'trial') {
            return response()->json(['error' => 'Penjadwalan trial hanya berlaku untuk pendaftar bertipe Kelas Trial'], 422);
        }

        if (in_array($pendaftaran->status, ['diterima', 'ditolak'], true)) {
            return response()->json(['error' => 'Pendaftaran yang sudah diterima/ditolak tidak dapat dijadwalkan trial'], 422);
        }

        $guru = \App\Models\Guru::find($request->guru_trial_id);
        if (!$guru || !$guru->is_active) {
            return response()->json(['error' => 'Tutor yang dipilih tidak aktif'], 422);
        }

        // Cek anti-bentrok jadwal tutor pada tanggal & jam trial yang dipilih
        $jamParts = array_map('trim', explode('-', (string) $request->jam_trial));
        $startTime = (count($jamParts) >= 2 && preg_match('/^\d{2}:\d{2}$/', $jamParts[0])) ? $jamParts[0] : null;
        $endTime = (count($jamParts) >= 2 && preg_match('/^\d{2}:\d{2}$/', $jamParts[1])) ? $jamParts[1] : null;

        if ($startTime && $endTime) {
            if ($endTime <= $startTime) {
                return response()->json(['error' => 'Jam selesai trial harus lebih akhir daripada jam mulai'], 422);
            }

            $dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
            $dayOfWeek = $dayNames[\Carbon\Carbon::parse($request->tanggal_trial)->dayOfWeek];
            $programMap = [
                'prg-001' => 'pra-membaca',
                'prg-002' => 'level-1',
                'prg-003' => 'level-2',
                'prg-004' => 'level-3',
                'prg-005' => 'lanjutan',
            ];
            $targetSlug = $programMap[$pendaftaran->program_diminati] ?? $pendaftaran->program?->kode ?? '';

            // 1. Cek bentrok dengan kelas reguler tutor pada hari tersebut
            //    (boleh sit-in hanya jika level sama & belum penuh; selain itu dianggap sibuk/bentrok)
            $tutorClasses = Kelas::with('program')
                ->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])
                ->where('guru_id', $guru->id)
                ->where('status', '!=', 'nonaktif')
                ->get();

            foreach ($tutorClasses as $k) {
                $hariList = is_array($k->jadwal_hari) ? $k->jadwal_hari : [];
                if (!in_array($dayOfWeek, $hariList, true)) {
                    continue;
                }
                $kStart = substr((string) $k->jam_mulai, 0, 5);
                $kEnd = substr((string) $k->jam_selesai, 0, 5);
                if (!$kStart || !$kEnd) {
                    continue;
                }
                if ($startTime < $kEnd && $endTime > $kStart) {
                    $kelasSlug = $k->program?->kode ?? ($programMap[$k->program_id] ?? '');
                    $kap = (int) ($k->kapasitas ?? 2);
                    $isSameLevelWithSlot = ($targetSlug !== '' && strtolower($kelasSlug) === strtolower($targetSlug))
                        && ((int) $k->siswa_count < $kap);

                    if (!$isSameLevelWithSlot) {
                        return response()->json([
                            'error' => "Tutor {$guru->nama} sedang mengajar pada hari {$dayOfWeek} pukul {$kStart}–{$kEnd} WITA. Silakan pilih jam lain yang tersedia."
                        ], 422);
                    }
                }
            }

            // 2. Cek bentrok dengan sesi trial lain milik tutor yang sama pada tanggal yang sama
            $otherTrials = Pendaftaran::where('tipe_pendaftaran', 'trial')
                ->where('id', '!=', $pendaftaran->id)
                ->where('guru_trial_id', $guru->id)
                ->whereDate('tanggal_trial', $request->tanggal_trial)
                ->where('status', 'diproses')
                ->where('status_trial', 'terjadwal')
                ->get();

            foreach ($otherTrials as $ot) {
                $oParts = array_map('trim', explode('-', (string) $ot->jam_trial));
                if (count($oParts) >= 2 && preg_match('/^\d{2}:\d{2}$/', $oParts[0]) && preg_match('/^\d{2}:\d{2}$/', $oParts[1])) {
                    if ($startTime < $oParts[1] && $endTime > $oParts[0]) {
                        return response()->json([
                            'error' => "Tutor {$guru->nama} sudah memiliki jadwal sesi trial lain pada {$request->tanggal_trial} pukul {$oParts[0]}–{$oParts[1]} WITA."
                        ], 422);
                    }
                }
            }
        }

        DB::beginTransaction();
        try {
            // Buat atau pakai ulang akun Portal Orang Tua (cek email & no_wa agar tidak duplikat)
            [$user, $orangtua, $isNewUser, $parentError] = $this->findOrCreateParentAccount($pendaftaran);
            if ($parentError) {
                DB::rollBack();
                return response()->json(['error' => $parentError], 422);
            }

            $pendaftaran->update([
                'status' => 'diproses',
                'status_trial' => 'terjadwal',
                'tanggal_trial' => $request->tanggal_trial,
                'jam_trial' => $request->jam_trial,
                'guru_trial_id' => $guru->id,
                'catatan_admin' => $request->catatan_admin ?? $pendaftaran->catatan_admin,
            ]);

            if ($guru->user_id) {
                Notifikasi::kirim(
                    $guru->user_id,
                    'Jadwal Kelas Trial Baru',
                    "Anda ditugaskan mengampu sesi Kelas Trial untuk ananda {$pendaftaran->nama_anak} pada {$request->tanggal_trial} pukul {$request->jam_trial}.",
                    'info',
                    '/tutor/jadwal'
                );
            }

            // Kirim notifikasi ke akun portal orang tua
            Notifikasi::kirim(
                $user->id,
                'Jadwal Kelas Trial Ditetapkan',
                "Sesi Kelas Trial ananda {$pendaftaran->nama_anak} dijadwalkan pada {$request->tanggal_trial} pukul {$request->jam_trial} bersama Tutor {$guru->nama}.",
                'info',
                '/dashboard'
            );

            LogAktivitas::catat(
                $request->user()?->id,
                'jadwal_trial',
                "Menjadwalkan sesi trial {$pendaftaran->no_registrasi} ({$pendaftaran->nama_anak}) pada {$request->tanggal_trial} {$request->jam_trial} bersama {$guru->nama}",
                $request->ip()
            );

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Jadwal sesi Kelas Trial & akun portal wali murid berhasil disiapkan (tanpa memakan kuota kelas reguler)',
                'data' => $pendaftaran->fresh(['program', 'guruTrial']),
                'akun_dibuat' => [
                    'email' => $user->email,
                    'password_default' => $this->describeParentPassword($user, $isNewUser),
                    'is_new_user' => $isNewUser,
                ],
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal menjadwalkan trial: ' . $e->getMessage()], 500);
        }
    }

    public function observasiTrial(Request $request, $id)
    {
        $request->validate([
            'status_trial' => 'required|in:selesai,tidak_hadir',
            'hasil_observasi_trial' => 'nullable|string',
            'rekomendasi_level' => 'nullable|in:pra-membaca,level-1,level-2,level-3,lanjutan',
        ]);

        $pendaftaran = Pendaftaran::with('guruTrial')->find($id);
        if (!$pendaftaran) {
            return response()->json(['error' => 'Pendaftaran tidak ditemukan'], 404);
        }

        if ($pendaftaran->tipe_pendaftaran !== 'trial') {
            return response()->json(['error' => 'Observasi trial hanya berlaku untuk pendaftar bertipe Kelas Trial'], 422);
        }

        if (in_array($pendaftaran->status, ['diterima', 'ditolak'], true)) {
            return response()->json(['error' => 'Pendaftaran ini sudah selesai diproses sebelumnya'], 422);
        }

        $user = $request->user();
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            if (!$guruId || $pendaftaran->guru_trial_id !== $guruId) {
                return response()->json(['error' => 'Anda bukan tutor yang ditugaskan untuk sesi trial ini'], 403);
            }
        }

        $pendaftaran->update([
            'status' => 'diproses',
            'status_trial' => $request->status_trial,
            'hasil_observasi_trial' => $request->hasil_observasi_trial,
            'rekomendasi_level' => $request->status_trial === 'selesai' ? $request->rekomendasi_level : null,
        ]);

        if ($request->status_trial === 'selesai') {
            $admins = User::where('role', 'admin')->get();
            foreach ($admins as $admin) {
                Notifikasi::kirim(
                    $admin->id,
                    'Observasi Trial Selesai',
                    "Sesi trial & asesmen awal {$pendaftaran->nama_anak} selesai. Rekomendasi level: " . ($request->rekomendasi_level ?? '-') . ". Siap dikonversi ke siswa reguler.",
                    'sukses',
                    '/admin?tab=pendaftaran'
                );
            }
        }

        // Kirim notifikasi hasil observasi ke akun Portal Orang Tua (mode Trial)
        $ortuUser = User::whereRaw('LOWER(email) = ?', [strtolower(trim((string) $pendaftaran->email))])
            ->where('role', 'orangtua')
            ->first();
        if ($ortuUser) {
            Notifikasi::kirim(
                $ortuUser->id,
                $request->status_trial === 'selesai' ? 'Hasil Observasi Kelas Trial Tersedia' : 'Informasi Jadwal Ulang Trial',
                $request->status_trial === 'selesai'
                    ? "Sesi Kelas Trial ananda {$pendaftaran->nama_anak} telah selesai! Rekomendasi level awal: " . strtoupper(str_replace('-', ' ', (string) ($request->rekomendasi_level ?? '-'))) . ". Lihat detail observasi di Dashboard Anda."
                    : "Ananda {$pendaftaran->nama_anak} tercatat berhalangan hadir pada jadwal trial. Hubungi Admin AHE untuk penjadwalan ulang.",
                $request->status_trial === 'selesai' ? 'sukses' : 'info',
                '/dashboard'
            );
        }

        LogAktivitas::catat(
            $user?->id,
            'observasi_trial',
            "Mencatat hasil observasi trial {$pendaftaran->no_registrasi} ({$request->status_trial})",
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'message' => $request->status_trial === 'selesai'
                ? 'Hasil observasi & asesmen awal trial berhasil disimpan. Admin kini dapat mengonversi ke siswa reguler.'
                : 'Status ketidakhadiran sesi trial berhasil dicatat.',
            'data' => $pendaftaran->fresh(['program', 'guruTrial']),
        ]);
    }

    public function terima(Request $request, $id)
    {
        $request->validate([
            'kelas_id' => 'required|string',
            'level' => 'nullable|string',
            'konversi_reguler' => 'nullable|boolean',
        ]);

        $pendaftaran = Pendaftaran::find($id);
        if (!$pendaftaran) {
            return response()->json(['error' => 'Pendaftaran tidak ditemukan'], 404);
        }

        if ($pendaftaran->status === 'diterima') {
            return response()->json(['error' => 'Pendaftaran ini sudah diterima sebelumnya'], 422);
        }
        if ($pendaftaran->status === 'ditolak') {
            return response()->json(['error' => 'Pendaftaran yang sudah ditolak tidak dapat diterima'], 422);
        }
        if (
            $pendaftaran->tipe_pendaftaran === 'trial'
            && $pendaftaran->status_trial !== 'selesai'
        ) {
            return response()->json([
                'error' => 'Pendaftar Kelas Trial harus dijadwalkan & diselesaikan sesi trial-nya terlebih dahulu sebelum dikonversi menjadi siswa reguler.'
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
        $rawLevel = $request->level
            ?? $pendaftaran->rekomendasi_level
            ?? $programMap[$pendaftaran->program_diminati]
            ?? $pendaftaran->program?->kode
            ?? $kelas->program?->kode
            ?? $programMap[$kelas->program_id]
            ?? 'pra-membaca';
        $resolvedLevel = $this->normalizeLevelSlug($rawLevel);
        $kelasLevel = $this->normalizeLevelSlug($kelas->program?->kode ?? $programMap[$kelas->program_id] ?? '');

        if ($kelasLevel && $resolvedLevel !== $kelasLevel) {
            return response()->json([
                'error' => "Penempatan level awal ({$resolvedLevel}) tidak sesuai dengan program kelas {$kelas->nama} ({$kelasLevel}). Pilih kelas yang sesuai level atau buat kelas baru terlebih dahulu."
            ], 422);
        }

        DB::beginTransaction();
        try {
            // Find or create Orangtua & User account (cek email & no_wa agar tidak duplikat)
            [$user, $orangtua, $isNewUser, $parentError] = $this->findOrCreateParentAccount($pendaftaran);
            if ($parentError) {
                DB::rollBack();
                return response()->json(['error' => $parentError], 422);
            }

            // Create Siswa (level sudah diverifikasi sinkron dengan program kelas)
            $siswaId = 'sis-' . Str::random(8);
            $tanggalMasuk = now()->toDateString();
            $siswa = Siswa::create([
                'id' => $siswaId,
                'orangtua_id' => $orangtua->id,
                'nama' => $pendaftaran->nama_anak,
                'tempat_lahir' => $pendaftaran->tempat_lahir,
                'tanggal_lahir' => $pendaftaran->tanggal_lahir,
                'jenis_kelamin' => $pendaftaran->jenis_kelamin,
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

            // Update Pendaftaran & sinkronkan antrean waiting list jika ada
            $pendaftaranUpdates = [
                'status' => 'diterima',
                'siswa_id' => $siswa->id,
            ];
            if ($pendaftaran->tipe_pendaftaran === 'trial') {
                $pendaftaranUpdates['status_trial'] = 'dikonversi';
            }
            $pendaftaran->update($pendaftaranUpdates);
            \App\Models\WaitingList::where('pendaftaran_id', $pendaftaran->id)
                ->where('status', 'menunggu')
                ->update(['status' => 'ditempatkan']);

            // Jika pendaftar reguler ini sebelumnya punya pendaftaran trial yang belum dikonversi, tutup otomatis agar tidak menggantung di portal ortu
            if ($pendaftaran->tipe_pendaftaran === 'reguler') {
                $staleTrialIds = Pendaftaran::where('id', '!=', $pendaftaran->id)
                    ->where('tipe_pendaftaran', 'trial')
                    ->whereRaw('LOWER(nama_anak) = ?', [strtolower(trim((string) $pendaftaran->nama_anak))])
                    ->where(function ($q) use ($pendaftaran) {
                        $q->whereRaw('LOWER(email) = ?', [strtolower(trim((string) $pendaftaran->email))])
                          ->orWhere('no_wa', trim((string) $pendaftaran->no_wa));
                    })
                    ->whereIn('status', ['menunggu', 'diproses', 'ditunda'])
                    ->pluck('id');

                if ($staleTrialIds->isNotEmpty()) {
                    Pendaftaran::whereIn('id', $staleTrialIds)->update([
                        'status' => 'diterima',
                        'status_trial' => 'dikonversi',
                        'siswa_id' => $siswa->id,
                    ]);
                    WaitingList::whereIn('pendaftaran_id', $staleTrialIds)
                        ->where('status', 'menunggu')
                        ->update(['status' => 'ditempatkan']);
                }
            }

            // Kirim notifikasi ke orang tua & tutor pengampu kelas
            Notifikasi::kirim(
                $user->id,
                'Pendaftaran Diterima — Selamat Bergabung!',
                "Ananda {$siswa->nama} resmi terdaftar di kelas {$kelas->nama} (level {$resolvedLevel}). Pantau perkembangan belajar melalui Portal Orang Tua.",
                'sukses',
                '/dashboard'
            );
            if ($kelas->guru && $kelas->guru->user_id) {
                Notifikasi::kirim(
                    $kelas->guru->user_id,
                    'Siswa Baru Ditempatkan di Kelas',
                    "Ananda {$siswa->nama} telah ditempatkan ke kelas {$kelas->nama}.",
                    'info',
                    '/tutor/siswa'
                );
            }

            LogAktivitas::catat($request->user()?->id, 'terima_pendaftaran', "Menerima pendaftaran {$pendaftaran->no_registrasi} dan membuat siswa {$siswa->nama}", $request->ip());

            DB::commit();
            return response()->json([
                'success' => true,
                'message' => 'Pendaftaran berhasil diterima dan siswa baru telah dibuat',
                'data' => [
                    'pendaftaran' => $pendaftaran,
                    'siswa' => $siswa,
                    'orangtua' => $orangtua,
                    'akun_dibuat' => [
                        'email' => $user->email,
                        'password_default' => $this->describeParentPassword($user, $isNewUser),
                        'is_new_user' => $isNewUser,
                    ],
                ]
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal menerima pendaftaran: ' . $e->getMessage()], 500);
        }
    }

    public function tolak(Request $request, $id)
    {
        if ($request->filled('alasan_tolak') && !$request->filled('alasan_penolakan')) {
            $request->merge(['alasan_penolakan' => $request->alasan_tolak]);
        }

        $request->validate([
            'alasan_penolakan' => 'required|string',
        ]);

        $pendaftaran = Pendaftaran::find($id);
        if (!$pendaftaran) {
            return response()->json(['error' => 'Pendaftaran tidak ditemukan'], 404);
        }

        if ($pendaftaran->status === 'diterima') {
            return response()->json(['error' => 'Pendaftaran ini sudah diterima sebelumnya'], 422);
        }

        $pendaftaran->update([
            'status' => 'ditolak',
            'alasan_penolakan' => $request->alasan_penolakan,
        ]);

        WaitingList::where('pendaftaran_id', $pendaftaran->id)
            ->where('status', 'menunggu')
            ->update(['status' => 'dibatalkan']);

        // Jika pendaftar Trial ditolak & orang tua tidak punya siswa aktif/lulus maupun pendaftaran aktif lain, nonaktifkan akun trial
        if ($pendaftaran->tipe_pendaftaran === 'trial') {
            $emailLower = strtolower(trim((string) $pendaftaran->email));
            $cleanWa = trim((string) ($pendaftaran->no_wa ?? ''));
            $hasValidWa = preg_match('/\d{6,}/', $cleanWa) === 1;
            $isPlaceholderEmail = fn(string $e): bool => (bool) preg_match('/^wali\.[^@]+@ahe\.id$/i', $e);

            $ortuUser = User::whereRaw('LOWER(email) = ?', [$emailLower])
                ->where('role', 'orangtua')
                ->first();
            $ortuRecord = $ortuUser ? Orangtua::where('user_id', $ortuUser->id)->first() : null;

            if (!$ortuUser && $hasValidWa) {
                $candidateOrtu = Orangtua::where('no_wa', $cleanWa)->first();
                if (
                    $candidateOrtu
                    && ($isPlaceholderEmail($emailLower) || $isPlaceholderEmail((string) $candidateOrtu->email))
                    && $candidateOrtu->user_id
                ) {
                    $linkedUser = User::find($candidateOrtu->user_id);
                    if ($linkedUser && $linkedUser->role === 'orangtua') {
                        $ortuUser = $linkedUser;
                        $ortuRecord = $candidateOrtu;
                    }
                }
            }

            if ($ortuUser) {
                $hasRegularChild = $ortuRecord
                    ? Siswa::where('orangtua_id', $ortuRecord->id)->whereIn('status', ['aktif', 'lulus'])->exists()
                    : false;

                $emailsToCheck = array_values(array_unique(array_filter([
                    $emailLower,
                    strtolower(trim((string) ($ortuUser->email ?? ''))),
                    strtolower(trim((string) ($ortuRecord?->email ?? ''))),
                ])));
                $waToCheck = trim((string) ($ortuRecord?->no_wa ?: $cleanWa));
                $hasAccountWa = preg_match('/\d{6,}/', $waToCheck) === 1;

                $hasOtherActiveReg = Pendaftaran::where('id', '!=', $pendaftaran->id)
                    ->whereIn('status', ['menunggu', 'diproses', 'ditunda', 'diterima'])
                    ->where(function ($q) use ($emailsToCheck, $waToCheck, $hasAccountWa) {
                        if (!empty($emailsToCheck)) {
                            $q->whereIn(DB::raw('LOWER(email)'), $emailsToCheck);
                        }
                        if ($hasAccountWa) {
                            $q->orWhere('no_wa', $waToCheck);
                        }
                    })
                    ->exists();

                if (!$hasRegularChild && !$hasOtherActiveReg) {
                    $ortuUser->update(['is_active' => false]);
                }
            }
        }

        LogAktivitas::catat($request->user()?->id, 'tolak_pendaftaran', "Menolak pendaftaran {$pendaftaran->no_registrasi}: {$request->alasan_penolakan}", $request->ip());

        return response()->json([
            'message' => 'Pendaftaran berhasil ditolak',
            'data' => $pendaftaran
        ]);
    }

    public function tunda(Request $request, $id)
    {
        $pendaftaran = Pendaftaran::find($id);
        if (!$pendaftaran) {
            return response()->json(['error' => 'Pendaftaran tidak ditemukan'], 404);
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
                'message' => 'Pendaftaran sudah berada di waiting list',
                'data' => $pendaftaran,
            ]);
        }

        // Prioritaskan rekomendasi_level hasil observasi trial (jika ada) di atas program_diminati
        $targetProgramKey = $pendaftaran->rekomendasi_level ?: $pendaftaran->program_diminati;
        $program = \App\Models\Program::where('id', $targetProgramKey)
            ->orWhere('kode', $targetProgramKey)
            ->orWhereRaw('LOWER(nama) = ?', [strtolower((string) $targetProgramKey)])
            ->first()
            ?? \App\Models\Program::where('id', $pendaftaran->program_diminati)->first()
            ?? \App\Models\Program::orderBy('urutan')->first();

        if (!$program) {
            return response()->json(['error' => 'Program belajar tidak ditemukan di sistem'], 422);
        }

        $pendaftaran->update(['status' => 'ditunda']);

        $urutan = WaitingList::where('program_id', $program->id)
            ->where('status', 'menunggu')
            ->count() + 1;

        WaitingList::create([
            'id' => 'wtl-' . Str::random(8),
            'pendaftaran_id' => $pendaftaran->id,
            'program_id' => $program->id,
            'preferensi_jadwal' => $pendaftaran->preferensi_jadwal,
            'urutan_antrian' => $urutan,
            'status' => 'menunggu',
        ]);

        LogAktivitas::catat($request->user()?->id, 'tunda_pendaftaran', "Menunda pendaftaran {$pendaftaran->no_registrasi} ke waiting list", $request->ip());

        return response()->json([
            'message' => 'Pendaftaran ditunda dan dimasukkan ke waiting list',
            'data' => $pendaftaran
        ]);
    }

    public function cekStatus($noRegistrasi)
    {
        $pendaftaran = Pendaftaran::with('guruTrial')->where('no_registrasi', $noRegistrasi)->first();
        if (!$pendaftaran) {
            return response()->json(['success' => false, 'error' => 'Nomor registrasi tidak ditemukan'], 404);
        }

        $namaProgram = \App\Models\Program::where('id', $pendaftaran->program_diminati)->value('nama')
            ?? $pendaftaran->program_diminati;

        $keterangan = match ($pendaftaran->status) {
            'diterima' => $pendaftaran->tipe_pendaftaran === 'trial'
                ? 'Selamat! Ananda telah menyelesaikan Kelas Trial dan resmi dikonversi menjadi siswa reguler AHE Karang Joang.'
                : 'Selamat! Pendaftaran telah disetujui dan siswa telah ditempatkan pada kelas belajar.',
            'ditolak' => $pendaftaran->alasan_penolakan ?: 'Pendaftaran belum dapat diterima.',
            'ditunda' => 'Pendaftaran masuk ke dalam daftar tunggu (Waiting List) kuota kelas.',
            'diproses' => match ($pendaftaran->status_trial) {
                'terjadwal' => 'Jadwal Kelas Trial telah ditetapkan pada ' . ($pendaftaran->tanggal_trial?->format('d M Y') ?? '-') . ' pukul ' . ($pendaftaran->jam_trial ?? '-') . ' bersama Tutor ' . ($pendaftaran->guruTrial?->nama ?? 'AHE') . '.',
                'selesai' => 'Sesi Kelas Trial & Asesmen Awal telah selesai. Rekomendasi penempatan level: ' . ($pendaftaran->rekomendasi_level ?? '-') . '. Admin akan menghubungi Anda untuk konfirmasi kelas reguler.',
                'tidak_hadir' => 'Ananda berhalangan hadir pada jadwal trial sebelumnya. Silakan hubungi Admin AHE untuk penjadwalan ulang.',
                default => 'Pendaftaran sedang diproses oleh Admin AHE Karang Joang.',
            },
            default => $pendaftaran->tipe_pendaftaran === 'trial'
                ? 'Permintaan Kelas Trial Gratis sedang menunggu penjadwalan sesi oleh Admin AHE Karang Joang.'
                : 'Berkas pendaftaran sedang dalam antrean verifikasi Admin AHE Karang Joang.',
        };

        return response()->json([
            'success' => true,
            'data' => [
                'no_registrasi' => $pendaftaran->no_registrasi,
                'tipe_pendaftaran' => $pendaftaran->tipe_pendaftaran,
                'nama_anak' => $pendaftaran->nama_anak,
                'program_diminati' => $namaProgram,
                'status' => $pendaftaran->status,
                'status_trial' => $pendaftaran->status_trial,
                'tanggal_trial' => $pendaftaran->tanggal_trial?->format('Y-m-d'),
                'jam_trial' => $pendaftaran->jam_trial,
                'guru_trial_nama' => $pendaftaran->guruTrial?->nama,
                'rekomendasi_level' => $pendaftaran->rekomendasi_level,
                'hasil_observasi_trial' => $pendaftaran->hasil_observasi_trial,
                'alasan_penolakan' => $pendaftaran->alasan_penolakan,
                'keterangan' => $keterangan,
                'tanggal_daftar' => $pendaftaran->created_at?->format('Y-m-d'),
                'created_at' => $pendaftaran->created_at,
            ]
        ]);
    }

    /**
     * Cari atau buat akun User + Orangtua berdasarkan email (case-insensitive) atau no_wa
     * agar tidak terjadi duplikasi ketika pendaftaran trial & reguler memakai email berbeda namun WA sama.
     *
     * @return array{0: ?User, 1: ?Orangtua, 2: bool, 3: ?string}
     */
    private function findOrCreateParentAccount(Pendaftaran $pendaftaran): array
    {
        $normalizedEmail = strtolower(trim((string) $pendaftaran->email));
        $cleanWa = trim((string) $pendaftaran->no_wa);
        $hasValidWa = preg_match('/\d{6,}/', $cleanWa) === 1;

        $user = User::whereRaw('LOWER(email) = ?', [$normalizedEmail])->first();
        if ($user && $user->role !== 'orangtua') {
            return [null, null, false, "Email {$normalizedEmail} sudah digunakan oleh akun {$user->role}. Ubah email wali terlebih dahulu."];
        }

        // Jika email belum ketemu, cek apakah ada Orangtua terdaftar dengan WA sama
        // HANYA bila salah satu email berupa placeholder otomatis (wali.<wa>@ahe.id)
        // agar 2 keluarga berbeda dengan email asli berbeda tidak tertukar bila memakai nomor WA dummy.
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
                'name' => $pendaftaran->nama_ortu,
                'nama' => $pendaftaran->nama_ortu,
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
                'nama' => $pendaftaran->nama_ortu,
                'no_wa' => $pendaftaran->no_wa,
                'email' => $user->email,
                'alamat' => $pendaftaran->alamat,
                'hubungan' => $pendaftaran->hubungan_ortu ?? 'ibu',
            ]);
        }

        return [$user, $orangtua, $isNewUser, null];
    }

    private function normalizeLevelSlug(?string $raw): string
    {
        $val = strtolower(trim((string) $raw));
        $map = [
            'pra membaca' => 'pra-membaca',
            'pra-membaca' => 'pra-membaca',
            'level 0' => 'pra-membaca',
            'prg-001' => 'pra-membaca',
            'level 1' => 'level-1',
            'level-1' => 'level-1',
            'membaca level 1' => 'level-1',
            'prg-002' => 'level-1',
            'level 2' => 'level-2',
            'level-2' => 'level-2',
            'membaca level 2' => 'level-2',
            'prg-003' => 'level-2',
            'level 3' => 'level-3',
            'level-3' => 'level-3',
            'membaca level 3' => 'level-3',
            'prg-004' => 'level-3',
            'lanjutan' => 'lanjutan',
            'level 4' => 'lanjutan',
            'membaca lanjutan' => 'lanjutan',
            'prg-005' => 'lanjutan',
        ];
        return $map[$val] ?? ($val ?: 'pra-membaca');
    }

    private function describeParentPassword(User $user, bool $isNewUser): string
    {
        if ($isNewUser) {
            return 'ortu123';
        }
        if (Hash::check('ortu123', $user->password)) {
            return 'ortu123 (akun sudah terdaftar sebelumnya — password bawaan belum diganti)';
        }
        return 'Password pribadi wali murid (gunakan tombol Reset Sandi di menu Data Orang Tua jika lupa)';
    }
}
