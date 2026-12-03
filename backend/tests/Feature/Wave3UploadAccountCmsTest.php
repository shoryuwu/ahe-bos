<?php

namespace Tests\Feature;

use App\Models\Faq;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Wave3UploadAccountCmsTest extends TestCase
{
    use DatabaseTransactions;

    private function makeUser(string $role, string $prefix): User
    {
        Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        $user = User::create([
            'id' => 'usr-w3-' . Str::random(8),
            'name' => ucfirst($role) . ' W3',
            'nama' => ucfirst($role) . ' W3',
            'email' => $prefix . '.' . Str::random(6) . '@test.ahe.id',
            'password' => Hash::make('secret123'),
            'role' => $role,
            'is_active' => true,
        ]);
        $user->assignRole($role);
        return $user;
    }

    public function test_upload_stores_on_public_disk_sanitizes_folder_and_blocks_orangtua(): void
    {
        Storage::fake('public');

        $admin = $this->makeUser('admin', 'admin.up');
        $ortu = $this->makeUser('orangtua', 'ortu.up');

        // Orangtua tidak boleh upload file CMS/KBM -> 403
        Sanctum::actingAs($ortu);
        $this->postJson('/api/upload', [
            'file' => UploadedFile::fake()->create('blocked.png', 10, 'image/png'),
            'folder' => 'galeri',
        ])->assertStatus(403);

        // Admin upload file -> tersimpan di disk 'public' dengan folder tersanitasi
        Sanctum::actingAs($admin);
        $res = $this->postJson('/api/upload', [
            'file' => UploadedFile::fake()->create('kegiatan.png', 50, 'image/png'),
            'folder' => '../galeri/../../evil',
        ])->assertStatus(201);

        $path = $res->json('path');
        $this->assertStringStartsWith('galerievil/', $path);
        Storage::disk('public')->assertExists($path);
        $this->assertStringContainsString("/storage/{$path}", $res->json('url'));
    }

    public function test_creating_tutor_and_orangtua_via_akun_controller_auto_creates_linked_profiles(): void
    {
        Role::firstOrCreate(['name' => 'tutor', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'orangtua', 'guard_name' => 'web']);
        $admin = $this->makeUser('admin', 'admin.akn');

        Sanctum::actingAs($admin);

        // 1. Buat akun tutor via /api/akun -> harus langsung bisa akses /api/dashboard/tutor/jadwal (200, bukan 404)
        $tutorEmail = 'tutor.akn.' . Str::random(6) . '@test.ahe.id';
        $tRes = $this->postJson('/api/akun', [
            'nama' => 'Bu Tutor Akun W3',
            'email' => $tutorEmail,
            'password' => 'tutor123',
            'role' => 'tutor',
        ])->assertStatus(201);

        $tutorUser = User::find($tRes->json('data.id'));
        $this->assertNotNull($tutorUser->guru);
        Sanctum::actingAs($tutorUser);
        $this->getJson('/api/dashboard/tutor/jadwal')->assertStatus(200);

        // 2. Buat akun orangtua via /api/akun -> harus langsung bisa akses /api/dashboard/parent/me (200, bukan 404)
        Sanctum::actingAs($admin);
        $ortuEmail = 'ortu.akn.' . Str::random(6) . '@test.ahe.id';
        $oRes = $this->postJson('/api/akun', [
            'nama' => 'Ibu Ortu Akun W3',
            'email' => $ortuEmail,
            'password' => 'ortu123',
            'role' => 'orangtua',
        ])->assertStatus(201);

        $ortuUser = User::find($oRes->json('data.id'));
        $this->assertNotNull($ortuUser->orangtua);
        Sanctum::actingAs($ortuUser);
        $this->getJson('/api/dashboard/parent/me')->assertStatus(200);
    }

    public function test_pengaturan_public_sync_and_faq_edit_toggle(): void
    {
        $admin = $this->makeUser('admin', 'admin.set');
        Sanctum::actingAs($admin);

        // Simpan pengaturan termasuk kepala_unit & kontak_wa
        $this->putJson('/api/pengaturan', [
            'nama_bimbel' => 'AHE Karang Joang Uji',
            'kontak_wa' => '628111222333',
            'kepala_unit' => 'Bu Kepala Unit W3, S.Pd.',
        ])->assertStatus(200);

        // Endpoint publik GET /api/pengaturan harus langsung mengembalikan nilai terbaru
        $pub = $this->getJson('/api/pengaturan')->assertStatus(200);
        $this->assertEquals('AHE Karang Joang Uji', $pub->json('data.nama_bimbel'));
        $this->assertEquals('628111222333', $pub->json('data.kontak_wa'));
        $this->assertEquals('Bu Kepala Unit W3, S.Pd.', $pub->json('data.kepala_unit'));

        // FAQ create -> edit -> toggle hide -> verify hidden from public
        $faq = Faq::create([
            'id' => 'faq-w3-' . Str::random(6),
            'pertanyaan' => 'Pertanyaan Awal W3?',
            'jawaban' => 'Jawaban Awal W3.',
            'urutan' => 50,
            'is_aktif' => true,
        ]);

        $this->putJson("/api/faq/{$faq->id}", [
            'pertanyaan' => 'Pertanyaan Revisi W3?',
            'jawaban' => 'Jawaban Revisi W3.',
            'is_aktif' => false,
        ])->assertStatus(200);

        $this->assertEquals('Pertanyaan Revisi W3?', $faq->fresh()->pertanyaan);
        $pubFaqIds = collect($this->getJson('/api/faq')->assertStatus(200)->json('data'))->pluck('id')->all();
        $this->assertNotContains($faq->id, $pubFaqIds);
    }
}
