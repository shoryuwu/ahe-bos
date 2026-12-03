<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pencapaian;
use App\Models\Siswa;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PencapaianController extends Controller
{
    public function indexSiswa(Request $request, $siswaId)
    {
        $siswa = Siswa::with(['orangtua', 'kelas'])->find($siswaId);
        if (!$siswa) {
            return response()->json(['error' => 'Siswa tidak ditemukan'], 404);
        }

        if ($this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda tidak memiliki akses terhadap pencapaian anak ini'], 403);
        }

        $pencapaian = Pencapaian::where('siswa_id', $siswaId)->orderBy('tanggal_raih', 'desc')->get();
        return response()->json(['data' => $pencapaian]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'siswa_id' => 'required|string|exists:siswa,id',
            'nama_badge' => 'required|string',
            'ikon' => 'required|string',
            'kategori' => 'required|string',
            'deskripsi' => 'required|string',
        ]);

        $siswa = Siswa::with('kelas')->find($request->siswa_id);
        if (!$siswa || $this->deniesAccess($request, $siswa)) {
            return response()->json(['error' => 'Anda hanya dapat memberikan badge untuk siswa di kelas Anda'], 403);
        }

        $badge = Pencapaian::create([
            'id' => 'ach-' . Str::random(8),
            'siswa_id' => $request->siswa_id,
            'nama_badge' => $request->nama_badge,
            'ikon' => $request->ikon,
            'kategori' => $request->kategori,
            'deskripsi' => $request->deskripsi,
            'tanggal_raih' => $request->tanggal_raih ?? now()->toDateString(),
        ]);

        return response()->json([
            'message' => 'Badge berhasil diberikan',
            'data' => $badge
        ], 201);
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
