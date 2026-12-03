<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class UploadController extends Controller
{
    public function upload(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:jpeg,jpg,png,webp,pdf|max:10240', // 10MB max
            'folder' => 'nullable|string|max:50',
        ]);

        // Sanitasi nama folder agar aman dari path traversal
        $rawFolder = (string) ($request->folder ?? 'uploads');
        $folder = trim(preg_replace('/[^a-zA-Z0-9_-]/', '', $rawFolder)) ?: 'uploads';

        $file = $request->file('file');
        $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $fileName = time() . '_' . Str::random(10) . '.' . $ext;

        // Simpan ke disk 'public' (storage/app/public/{folder}) agar bisa diakses via public/storage symlink
        $path = $file->storeAs($folder, $fileName, 'public');

        // Generate public URL
        $url = asset("storage/{$path}");

        return response()->json([
            'message' => 'File berhasil diupload',
            'url' => $url,
            'path' => $path,
        ], 201);
    }
}
