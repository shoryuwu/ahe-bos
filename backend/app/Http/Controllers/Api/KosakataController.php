<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kosakata;
use App\Models\Siswa;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class KosakataController extends Controller
{
    public function indexSiswa(Request $request, $siswaId)
    {
        $siswa = Siswa::with(['orangtua', 'kelas'])->find($siswaId);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap data kosakata anak ini'], 403);
        }

        $kosakata = Kosakata::where('siswa_id', $siswaId)->orderBy('kata')->get();
        return response()->json(['data' => $kosakata]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'siswa_id' => 'required|string|exists:siswa,id',
            'kata' => 'required|string',
            'kategori' => 'required|in:huruf,suku-kata,kata,kalimat',
        ]);

        $siswa = Siswa::with('kelas')->find($request->siswa_id);
        if (!$siswa || $this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda hanya dapat menambahkan kosakata untuk siswa di kelas Anda'], 403);
        }

        $kosakata = Kosakata::create([
            'id' => 'ks-' . Str::random(8),
            'siswa_id' => $request->siswa_id,
            'kata' => $request->kata,
            'kategori' => $request->kategori,
            'dikuasai' => $request->dikuasai ?? false,
            'tanggal_dikuasai' => $request->dikuasai ? now() : null,
        ]);

        return response()->json([
            'message' => 'Kosakata berhasil ditambahkan',
            'data' => $kosakata
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $kosakata = Kosakata::with('siswa.kelas')->find($id);
        if (!$kosakata) {
            return response()->json(['error' => 'Kosakata tidak ditemukan'], 404);
        }

        if ($kosakata->siswa && $this->deniesAccess($request, $kosakata->siswa)) {
            return response()->json(['error' => 'Anda hanya dapat mengubah kosakata untuk siswa di kelas Anda'], 403);
        }

        $dikuasai = $request->has('dikuasai') ? filter_var($request->dikuasai, FILTER_VALIDATE_BOOLEAN) : $kosakata->dikuasai;

        $kosakata->update([
            'dikuasai' => $dikuasai,
            'tanggal_dikuasai' => $dikuasai ? now() : null,
        ]);

        return response()->json([
            'message' => 'Status kosakata berhasil diperbarui',
            'data' => $kosakata
        ]);
    }

    private function deniesAccess(Request $request, Siswa $siswa): bool
    {
        $user = $request->user();
        if (!$user || $user->role === 'admin') return false;
        if ($user->role === 'orangtua') {
            return !$siswa->orangtua || $siswa->orangtua->user_id !== $user->id;
        }
        if ($user->role === 'tutor') {
            $guruId = $user->guru?->id ?? \App\Models\Guru::where('email', $user->email)->value('id');
            return !$guruId || !$siswa->kelas || $siswa->kelas->guru_id !== $guruId;
        }
        return false;
    }
}
