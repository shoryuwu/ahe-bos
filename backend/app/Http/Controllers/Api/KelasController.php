<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kelas;
use App\Models\LogAktivitas;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class KelasController extends Controller
{
    /**
     * GET /api/kelas/publik
     * Jadwal kelas aktif (read-only publik) untuk panduan pemilihan waktu di /daftar.
     * Tidak mengekspos data siswa, wali murid, maupun kontak pribadi guru.
     */
    public function publicSchedule(Request $request)
    {
        $query = Kelas::with(['program:id,kode,nama', 'guru:id,nama'])
            ->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])
            ->where('status', '!=', 'nonaktif');

        if ($request->filled('program_id')) {
            $query->where('program_id', $request->program_id);
        }

        $items = $query->orderBy('jam_mulai')->get()->map(function ($k) {
            $kap = (int) ($k->kapasitas ?? 2);
            $terisi = (int) ($k->siswa_count ?? 0);
            $sisa = max(0, $kap - $terisi);
            $jamMulai = (string) ($k->jam_mulai ?? '08:00');
            $hour = (int) explode(':', $jamMulai)[0];

            return [
                'id' => $k->id,
                'nama' => $k->nama,
                'program_id' => $k->program_id,
                'program_kode' => $k->program?->kode,
                'program_nama' => $k->program?->nama,
                'guru_nama' => $k->guru?->nama ?? 'Tutor AHE',
                'jadwal_hari' => is_array($k->jadwal_hari) ? $k->jadwal_hari : [],
                'jam_mulai' => $k->jam_mulai,
                'jam_selesai' => $k->jam_selesai,
                'sesi_waktu' => $hour < 12 ? 'pagi' : 'siang',
                'kapasitas' => $kap,
                'terisi' => $terisi,
                'sisa_kuota' => $sisa,
                'tersedia' => $sisa > 0,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }

    public function index(Request $request)
    {
        $query = Kelas::with([
            'program',
            'guru',
            'siswa' => fn($q) => $q->where('status', 'aktif'),
        ])->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')]);

        $user = $request->user();
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            $query->where('guru_id', $guruId ?: '__none__');
        } elseif ($user && $user->role === 'orangtua') {
            $query->whereHas('siswa.orangtua', fn($q) => $q->where('user_id', $user->id));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('program_id')) {
            $query->where('program_id', $request->program_id);
        }

        if ($request->filled('guru_id')) {
            $query->where('guru_id', $request->guru_id);
        }

        $kelas = $query->orderBy('nama')->get();

        return response()->json(['data' => $kelas]);
    }

    public function show(Request $request, $id)
    {
        $kelas = Kelas::with([
            'program',
            'guru',
            'siswa' => fn($q) => $q->where('status', 'aktif')->with('orangtua'),
        ])->withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])->find($id);

        if (!$kelas) {
            return response()->json(['error' => 'Kelas tidak ditemukan'], 404);
        }

        $user = $request->user();
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            if (!$guruId || $kelas->guru_id !== $guruId) {
                return response()->json(['error' => 'Anda tidak memiliki akses terhadap kelas ini'], 403);
            }
        } elseif ($user && $user->role === 'orangtua') {
            $hasChild = $kelas->siswa()->whereHas('orangtua', fn($q) => $q->where('user_id', $user->id))->exists();
            if (!$hasChild) {
                return response()->json(['error' => 'Anda tidak memiliki akses terhadap kelas ini'], 403);
            }
        }

        return response()->json(['data' => $kelas]);
    }

    public function store(Request $request)
    {
        $request->merge([
            'jam_mulai' => $this->normalizeTime((string) $request->jam_mulai),
            'jam_selesai' => $this->normalizeTime((string) $request->jam_selesai),
        ]);

        $request->validate([
            'nama' => 'required|string|max:255',
            'program_id' => 'required|string|exists:program,id',
            'guru_id' => 'required|string|exists:guru,id',
            'jadwal_hari' => 'required|array|min:1',
            'jadwal_hari.*' => 'string|in:Senin,Selasa,Rabu,Kamis,Jumat,Sabtu,Minggu',
            'jam_mulai' => 'required|date_format:H:i',
            'jam_selesai' => 'required|date_format:H:i',
            'kapasitas' => 'nullable|integer|min:1|max:2',
        ]);

        if ($request->jam_selesai <= $request->jam_mulai) {
            return response()->json(['error' => 'Jam selesai harus lebih besar dari jam mulai'], 422);
        }

        $guru = \App\Models\Guru::find($request->guru_id);
        if (!$guru || !$guru->is_active) {
            return response()->json(['error' => 'Tutor yang dipilih tidak aktif dan tidak dapat mengampu kelas baru'], 422);
        }

        $bentrok = $this->checkJadwalBentrok(
            $request->guru_id,
            $request->jadwal_hari,
            $request->jam_mulai,
            $request->jam_selesai
        );
        if ($bentrok) {
            return response()->json(['error' => $bentrok], 422);
        }

        $id = 'kls-' . Str::random(8);

        $kelas = Kelas::create([
            'id' => $id,
            'nama' => $request->nama,
            'program_id' => $request->program_id,
            'guru_id' => $request->guru_id,
            'jadwal_hari' => array_values(array_unique($request->jadwal_hari)),
            'jam_mulai' => $request->jam_mulai,
            'jam_selesai' => $request->jam_selesai,
            'kapasitas' => $request->kapasitas ?? 2,
            'status' => 'aktif',
        ]);

        LogAktivitas::catat($request->user()?->id, 'tambah_kelas', "Menambahkan kelas {$kelas->nama}", $request->ip());

        return response()->json([
            'message' => 'Kelas berhasil dibuat',
            'data' => $kelas->load(['program', 'guru'])
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $kelas = Kelas::withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])->find($id);
        if (!$kelas) {
            return response()->json(['error' => 'Kelas tidak ditemukan'], 404);
        }

        if ($request->filled('jam_mulai')) {
            $request->merge(['jam_mulai' => $this->normalizeTime((string) $request->jam_mulai)]);
        }
        if ($request->filled('jam_selesai')) {
            $request->merge(['jam_selesai' => $this->normalizeTime((string) $request->jam_selesai)]);
        }

        $request->validate([
            'nama' => 'sometimes|required|string|max:255',
            'program_id' => 'sometimes|required|string|exists:program,id',
            'guru_id' => 'sometimes|required|string|exists:guru,id',
            'jadwal_hari' => 'sometimes|required|array|min:1',
            'jadwal_hari.*' => 'string|in:Senin,Selasa,Rabu,Kamis,Jumat,Sabtu,Minggu',
            'jam_mulai' => 'sometimes|required|date_format:H:i',
            'jam_selesai' => 'sometimes|required|date_format:H:i',
            'kapasitas' => 'nullable|integer|min:1|max:2',
            'status' => 'sometimes|in:aktif,penuh,nonaktif',
        ]);

        $targetStatus = $request->status ?? $kelas->status;
        $targetProgramId = $request->program_id ?? $kelas->program_id;
        $targetKapasitas = $request->filled('kapasitas') ? (int) $request->kapasitas : (int) ($kelas->kapasitas ?? 2);
        $guruId = $request->guru_id ?? $kelas->guru_id;
        $jadwalHari = $request->jadwal_hari ?? (array) $kelas->jadwal_hari;
        $jamMulai = $this->normalizeTime((string) ($request->jam_mulai ?? $kelas->jam_mulai));
        $jamSelesai = $this->normalizeTime((string) ($request->jam_selesai ?? $kelas->jam_selesai));

        if ($jamSelesai <= $jamMulai) {
            return response()->json(['error' => 'Jam selesai harus lebih besar dari jam mulai'], 422);
        }

        if ($kelas->siswa_count > 0) {
            if ($targetStatus === 'nonaktif') {
                return response()->json([
                    'error' => "Kelas {$kelas->nama} masih memiliki {$kelas->siswa_count} siswa aktif. Pindahkan siswa terlebih dahulu sebelum menonaktifkan kelas."
                ], 422);
            }
            if ($targetProgramId !== $kelas->program_id) {
                return response()->json([
                    'error' => "Program/level kelas tidak dapat diubah selama masih terdapat {$kelas->siswa_count} siswa aktif di dalam kelas ini."
                ], 422);
            }
            if ($targetKapasitas < $kelas->siswa_count) {
                return response()->json([
                    'error' => "Kapasitas kelas ({$targetKapasitas}) tidak boleh lebih kecil dari jumlah siswa aktif saat ini ({$kelas->siswa_count})."
                ], 422);
            }
        }

        if ($targetStatus !== 'nonaktif') {
            $guru = \App\Models\Guru::find($guruId);
            if (!$guru || !$guru->is_active) {
                return response()->json(['error' => 'Tutor yang dipilih tidak aktif'], 422);
            }
            if ($guruId && is_array($jadwalHari) && $jamMulai && $jamSelesai) {
                $bentrok = $this->checkJadwalBentrok($guruId, $jadwalHari, $jamMulai, $jamSelesai, $id);
                if ($bentrok) {
                    return response()->json(['error' => $bentrok], 422);
                }
            }
        }

        $data = array_filter($request->only([
            'nama', 'program_id', 'guru_id', 'jadwal_hari',
            'jam_mulai', 'jam_selesai', 'kapasitas', 'status'
        ]), function ($val) {
            return !is_null($val) && $val !== '';
        });

        if (isset($data['jadwal_hari']) && is_array($data['jadwal_hari'])) {
            $data['jadwal_hari'] = array_values(array_unique($data['jadwal_hari']));
        }

        $kelas->update($data);

        LogAktivitas::catat($request->user()?->id, 'update_kelas', "Mengubah data kelas {$kelas->nama}", $request->ip());

        return response()->json([
            'message' => 'Kelas berhasil diperbarui',
            'data' => $kelas->load(['program', 'guru'])
        ]);
    }

    public function getSiswa(Request $request, $id)
    {
        $kelas = Kelas::find($id);
        if (!$kelas) {
            return response()->json(['error' => 'Kelas tidak ditemukan'], 404);
        }

        $user = $request->user();
        if ($user && $user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            if (!$guruId || $kelas->guru_id !== $guruId) {
                return response()->json(['error' => 'Anda tidak memiliki akses terhadap kelas ini'], 403);
            }
        } elseif ($user && $user->role === 'orangtua') {
            $siswa = $kelas->siswa()
                ->where('status', 'aktif')
                ->whereHas('orangtua', fn($q) => $q->where('user_id', $user->id))
                ->with('orangtua')
                ->get();
            return response()->json(['data' => $siswa]);
        }

        $siswa = $kelas->siswa()->where('status', 'aktif')->with('orangtua')->get();
        return response()->json(['data' => $siswa]);
    }

    public function destroy(Request $request, $id)
    {
        $kelas = Kelas::withCount(['siswa' => fn($q) => $q->where('status', 'aktif')])->find($id);
        if (!$kelas) {
            return response()->json(['error' => 'Kelas tidak ditemukan'], 404);
        }

        if ($kelas->siswa_count > 0) {
            return response()->json([
                'error' => "Kelas {$kelas->nama} masih memiliki {$kelas->siswa_count} siswa aktif. Pindahkan siswa terlebih dahulu sebelum menonaktifkan kelas."
            ], 422);
        }

        // Soft-deactivate agar riwayat KBM, absensi, nilai, dan pindah kelas tidak ikut terhapus (ON DELETE CASCADE)
        $nama = $kelas->nama;
        $kelas->update(['status' => 'nonaktif']);

        LogAktivitas::catat($request->user()?->id, 'nonaktifkan_kelas', "Menonaktifkan kelas {$nama}", $request->ip());

        return response()->json(['success' => true, 'message' => "Kelas {$nama} berhasil dinonaktifkan"]);
    }

    private function normalizeTime(string $time): string
    {
        $trimmed = trim($time);
        if (preg_match('/^(\d{1,2}):(\d{2})(?::\d{2})?$/', $trimmed, $m)) {
            return str_pad($m[1], 2, '0', STR_PAD_LEFT) . ':' . $m[2];
        }
        return $trimmed;
    }

    private function checkJadwalBentrok(string $guruId, array $jadwalHari, string $jamMulai, string $jamSelesai, ?string $ignoreKelasId = null): ?string
    {
        $existing = Kelas::where('guru_id', $guruId)
            ->where('status', '!=', 'nonaktif')
            ->when($ignoreKelasId, fn($q) => $q->where('id', '!=', $ignoreKelasId))
            ->get();

        foreach ($existing as $k) {
            $hariIrisan = array_intersect($jadwalHari, (array) $k->jadwal_hari);
            if (empty($hariIrisan)) continue;

            $exStart = $this->normalizeTime((string) $k->jam_mulai);
            $exEnd = $this->normalizeTime((string) $k->jam_selesai);

            // Overlap: newStart < existingEnd && newEnd > existingStart
            if ($jamMulai < $exEnd && $jamSelesai > $exStart) {
                $hariStr = implode(', ', $hariIrisan);
                return "Jadwal bentrok: Guru sudah mengajar di kelas '{$k->nama}' pada hari {$hariStr} jam {$exStart} - {$exEnd} WITA. Kebijakan AHE: 1 guru maksimal mengajar 2 anak dalam rentang 1 jam tatap muka.";
            }
        }

        // Cek juga bentrok dengan sesi Kelas Trial aktif milik guru tersebut
        $dayMap = [
            0 => 'Minggu', 1 => 'Senin', 2 => 'Selasa', 3 => 'Rabu',
            4 => 'Kamis', 5 => 'Jumat', 6 => 'Sabtu',
        ];
        $activeTrials = \App\Models\Pendaftaran::where('tipe_pendaftaran', 'trial')
            ->where('guru_trial_id', $guruId)
            ->where('status_trial', 'terjadwal')
            ->whereDate('tanggal_trial', '>=', now()->toDateString())
            ->whereIn('status', ['menunggu', 'diproses', 'ditunda'])
            ->get();

        foreach ($activeTrials as $trial) {
            if (!$trial->tanggal_trial || !$trial->jam_trial) continue;
            $trialDay = $dayMap[$trial->tanggal_trial->dayOfWeek] ?? null;
            if (!$trialDay || !in_array($trialDay, $jadwalHari, true)) continue;

            $tParts = array_map('trim', explode('-', str_replace(['WITA', 'wita', 'WIB', 'wib'], '', (string) $trial->jam_trial)));
            if (count($tParts) >= 2) {
                $tStart = $this->normalizeTime($tParts[0]);
                $tEnd = $this->normalizeTime($tParts[1]);
                if ($jamMulai < $tEnd && $jamSelesai > $tStart) {
                    return "Jadwal bentrok: Guru memiliki sesi Kelas Trial terjadwal ({$trial->nama_anak}) pada hari {$trialDay} ({$trial->tanggal_trial->format('Y-m-d')}) pukul {$tStart} - {$tEnd} WITA.";
                }
            }
        }

        return null;
    }
}
