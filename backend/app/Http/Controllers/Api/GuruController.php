<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Guru;
use App\Models\User;
use App\Models\LogAktivitas;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class GuruController extends Controller
{
    public function index(Request $request)
    {
        $query = Guru::with([
            'user',
            'kelas' => fn($q) => $q->where('status', '!=', 'nonaktif')
                ->withCount(['siswa' => fn($sq) => $sq->where('status', 'aktif')]),
        ]);

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('nama', 'ilike', "%{$s}%")
                  ->orWhere('email', 'ilike', "%{$s}%")
                  ->orWhere('no_wa', 'like', "%{$s}%");
            });
        }

        $guru = $query->orderBy('nama')->get()->map(function ($g) {
            $g->setAttribute('total_kelas', $g->kelas->count());
            $g->setAttribute('total_siswa', (int) $g->kelas->sum('siswa_count'));
            return $g;
        });

        return response()->json(['data' => $guru]);
    }

    public function show($id)
    {
        $guru = Guru::with(['user', 'kelas.program', 'sesiBelajar' => function ($q) {
            $q->orderBy('tanggal', 'desc')->take(10);
        }])->find($id);

        if (!$guru) {
            return response()->json(['error' => 'Guru tidak ditemukan'], 404);
        }

        return response()->json(['data' => $guru]);
    }

    public function store(Request $request)
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->email)),
        ]);

        if ($request->has('spesialisasi') && is_string($request->spesialisasi)) {
            $parsed = array_values(array_filter(array_map('trim', explode(',', $request->spesialisasi))));
            $request->merge(['spesialisasi' => $parsed]);
        }

        $request->validate([
            'nama' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'no_wa' => 'required|string',
            'spesialisasi' => 'nullable|array',
            'spesialisasi.*' => 'string',
        ]);

        DB::beginTransaction();
        try {
            $userId = 'usr-tutor-' . Str::random(6);
            $guruId = 'gru-' . Str::random(8);
            $defaultPassword = $request->password ?? 'tutor123';
            $spesialisasi = $this->normalizeSpesialisasi($request->spesialisasi);

            $user = User::create([
                'id' => $userId,
                'name' => $request->nama,
                'nama' => $request->nama,
                'email' => $request->email,
                'password' => Hash::make($defaultPassword),
                'role' => 'tutor',
                'is_active' => true,
                'password_reset_required' => true,
            ]);
            $user->assignRole('tutor');

            $guru = Guru::create([
                'id' => $guruId,
                'user_id' => $userId,
                'nama' => $request->nama,
                'no_wa' => $request->no_wa,
                'email' => $request->email,
                'spesialisasi' => $spesialisasi,
                'tanggal_gabung' => $request->tanggal_gabung ?? now()->toDateString(),
                'is_active' => true,
            ]);

            LogAktivitas::catat($request->user()?->id, 'tambah_guru', "Menambahkan guru {$guru->nama}", $request->ip());

            DB::commit();
            return response()->json([
                'message' => 'Guru berhasil ditambahkan',
                'data' => $guru->load('user')
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Gagal menambahkan guru: ' . $e->getMessage()], 500);
        }
    }

    public function update(Request $request, $id)
    {
        $guru = Guru::with('user')->find($id);
        if (!$guru) {
            return response()->json(['error' => 'Guru tidak ditemukan'], 404);
        }

        if ($request->has('spesialisasi') && is_string($request->spesialisasi)) {
            $parsed = array_values(array_filter(array_map('trim', explode(',', $request->spesialisasi))));
            $request->merge(['spesialisasi' => $parsed]);
        }

        $request->validate([
            'nama' => 'sometimes|required|string|max:255',
            'no_wa' => 'sometimes|required|string|max:30',
            'spesialisasi' => 'nullable|array',
            'spesialisasi.*' => 'string',
            'is_active' => 'sometimes|boolean',
        ]);

        $payload = $request->only(['nama', 'no_wa', 'is_active']);
        if ($request->has('spesialisasi')) {
            $payload['spesialisasi'] = $this->normalizeSpesialisasi($request->spesialisasi);
        }

        $guru->update($payload);

        if ($guru->user) {
            $userUpdates = [];
            if ($request->filled('nama')) {
                $userUpdates['nama'] = $request->nama;
                $userUpdates['name'] = $request->nama;
            }
            if ($request->has('is_active')) {
                $userUpdates['is_active'] = (bool) $request->is_active;
            }
            if (!empty($userUpdates)) {
                $guru->user->update($userUpdates);
                if (isset($userUpdates['is_active']) && !$userUpdates['is_active']) {
                    $guru->user->tokens()->delete();
                }
            }
        }

        LogAktivitas::catat($request->user()?->id, 'update_guru', "Mengubah data guru {$guru->nama}", $request->ip());

        return response()->json([
            'message' => 'Data guru berhasil diperbarui',
            'data' => $guru->load('user')
        ]);
    }

    public function destroy(Request $request, $id)
    {
        $guru = Guru::with('user')->find($id);
        if (!$guru) {
            return response()->json(['error' => 'Guru tidak ditemukan'], 404);
        }

        $activeClasses = \App\Models\Kelas::where('guru_id', $guru->id)
            ->where('status', '!=', 'nonaktif')
            ->count();
        if ($activeClasses > 0) {
            return response()->json([
                'error' => "Tutor {$guru->nama} masih mengampu {$activeClasses} kelas aktif. Alihkan kelas ke tutor lain terlebih dahulu sebelum menonaktifkan."
            ], 422);
        }

        // Soft delete / set active false + cabut token sesi aktif
        $guru->update(['is_active' => false]);
        if ($guru->user) {
            $guru->user->update(['is_active' => false]);
            $guru->user->tokens()->delete();
        }

        LogAktivitas::catat($request->user()?->id, 'nonaktifkan_guru', "Menonaktifkan guru {$guru->nama}", $request->ip());

        return response()->json(['message' => 'Guru berhasil dinonaktifkan']);
    }

    private function normalizeSpesialisasi(?array $input): array
    {
        $slugMap = [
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
        $cleaned = [];
        foreach ((array) $input as $item) {
            $key = strtolower(trim((string) $item));
            if ($key === '') continue;
            $cleaned[] = $slugMap[$key] ?? $key;
        }
        $cleaned = array_values(array_unique($cleaned));
        return !empty($cleaned) ? $cleaned : ['pra-membaca', 'level-1'];
    }

    public function getTersedia()
    {
        $guru = Guru::where('is_active', true)->orderBy('nama')->get();
        return response()->json(['data' => $guru]);
    }
}
