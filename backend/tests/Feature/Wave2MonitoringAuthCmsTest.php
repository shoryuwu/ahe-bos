<?php

namespace Tests\Feature;

use App\Models\Absensi;
use App\Models\Faq;
use App\Models\Guru;
use App\Models\Kelas;
use App\Models\NilaiSesi;
use App\Models\Orangtua;
use App\Models\Program;
use App\Models\SesiBelajar;
use App\Models\Siswa;
use App\Models\Testimoni;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Wave2MonitoringAuthCmsTest extends TestCase
{
    use DatabaseTransactions;

    private function makeUser(string $role, string $prefix, bool $active = true): User
    {
        Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        $user = User::create([
            'id' => 'usr-w2-' . Str::random(8),
            'name' => ucfirst($role) . ' W2',
            'nama' => ucfirst($role) . ' W2',
            'email' => $prefix . '.' . Str::random(6) . '@test.ahe.id',
            'password' => Hash::make('secret123'),
            'role' => $role,
            'is_active' => $active,
        ]);
        $user->assignRole($role);
        return $user;
    }

    public function test_monitoring_kbm_student_detail_and_tutor_overview_computed_fields(): void
    {
        $admin = $this->makeUser('admin', 'admin.mon');
        $tutorUser = $this->makeUser('tutor', 'tutor.mon');
        $ortuUser = $this->makeUser('orangtua', 'ortu.mon');
        $prg = Program::firstOrCreate(['id' => 'prg-001'], ['kode' => 'pra-membaca', 'nama' => 'Pra Membaca', 'urutan' => 1]);

        $guru = Guru::create([
            'id' => 'gru-w2-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Bu Monitor W2',
            'email' => $tutorUser->email,
            'no_wa' => '081234568001',
            'spesialisasi' => ['pra-membaca'],
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        $kelas = Kelas::create([
            'id' => 'kls-w2-' . Str::random(6),
            'nama' => 'Kelas Monitor W2',
            'program_id' => $prg->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Senin', 'Rabu'],
            'jam_mulai' => '08:30',
            'jam_selesai' => '09:30',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        $ortu = Orangtua::create([
            'id' => 'ort-w2-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ibu Monitor',
            'no_wa' => '081234568002',
            'email' => $ortuUser->email,
            'alamat' => 'Balikpapan',
            'hubungan' => 'ibu',
        ]);

        $siswa = Siswa::create([
            'id' => 'sis-w2-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Alif Monitor W2',
            'tanggal_lahir' => now()->subYears(5)->toDateString(),
            'jenis_kelamin' => 'L',
            'level_saat_ini' => 'pra-membaca',
            'kelas_id' => $kelas->id,
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        $sesi = SesiBelajar::create([
            'id' => 'ses-w2-' . Str::random(6),
            'kelas_id' => $kelas->id,
            'guru_id' => $guru->id,
            'tanggal' => now()->toDateString(),
            'materi' => 'Fonik A-I-U-E-O',
            'status_sesi' => 'selesai',
        ]);

        Absensi::create([
            'id' => 'abs-w2-' . Str::random(6),
            'sesi_id' => $sesi->id,
            'siswa_id' => $siswa->id,
            'status' => 'hadir',
        ]);

        NilaiSesi::create([
            'id' => 'nil-w2-' . Str::random(6),
            'sesi_id' => $sesi->id,
            'siswa_id' => $siswa->id,
            'nilai' => 92,
            'mood' => 5,
            'catatan' => 'Sangat fokus',
        ]);

        // 1. Admin Monitoring KBM index & detail
        Sanctum::actingAs($admin);
        $listRes = $this->getJson("/api/sesi?kelas_id={$kelas->id}")->assertStatus(200);
        $first = $listRes->json('data.0');
        $this->assertEquals('08:30', $first['jam_mulai']);
        $this->assertEquals('09:30', $first['jam_selesai']);
        $this->assertEquals(1, $first['hadir_count']);
        $this->assertEquals(1, $first['total_siswa']);
        $this->assertEquals(92, $first['rata_rata_nilai']);

        $detailRes = $this->getJson("/api/sesi/{$sesi->id}")->assertStatus(200);
        $this->assertCount(1, $detailRes->json('data.peserta'));
        $this->assertEquals('Alif Monitor W2', $detailRes->json('data.peserta.0.nama'));
        $this->assertEquals(92, $detailRes->json('data.peserta.0.nilai'));
        $this->assertEquals('Sangat fokus', $detailRes->json('data.peserta.0.catatan'));

        // 2. Admin Student Detail -> riwayat_sesi terisi
        $sisDetail = $this->getJson("/api/siswa/{$siswa->id}")->assertStatus(200);
        $this->assertCount(1, $sisDetail->json('data.riwayat_sesi'));
        $this->assertEquals('Fonik A-I-U-E-O', $sisDetail->json('data.riwayat_sesi.0.materi'));
        $this->assertEquals('hadir', $sisDetail->json('data.riwayat_sesi.0.status_hadir'));

        // 3. Tutor Overview -> sesi_terakhir punya hadir_count & rata_rata_nilai
        Sanctum::actingAs($tutorUser);
        $tutRes = $this->getJson('/api/dashboard/tutor/jadwal')->assertStatus(200);
        $this->assertEquals(1, $tutRes->json('sesi_terakhir.0.hadir_count'));
        $this->assertEquals(92, $tutRes->json('sesi_terakhir.0.rata_rata_nilai'));
    }

    public function test_account_reset_password_locked_flag_case_insensitive_login_and_inactive_block(): void
    {
        $admin = $this->makeUser('admin', 'admin.acc');
        $ortuUser = $this->makeUser('orangtua', 'ortu.acc');
        $ortu = Orangtua::create([
            'id' => 'ort-w2-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ibu Akun W2',
            'no_wa' => '081234568003',
            'email' => $ortuUser->email,
            'alamat' => 'Balikpapan',
            'hubungan' => 'ibu',
        ]);

        // 1. Login case-insensitive (UPPERCASE email) harus berhasil
        $this->postJson('/api/auth/login', [
            'email' => strtoupper($ortuUser->email),
            'password' => 'secret123',
        ])->assertStatus(200);

        // 2. is_locked attribute harus true ketika locked_until di masa depan
        $ortuUser->update(['locked_until' => now()->addMinutes(10)]);
        $this->assertTrue($ortuUser->fresh()->is_locked);

        // 3. Reset password Orangtua & Akun mengembalikan objek 'data.password_baru'
        Sanctum::actingAs($admin);
        $resetOrtu = $this->putJson("/api/orangtua/{$ortu->id}/reset-password")->assertStatus(200);
        $this->assertEquals('ortu123', $resetOrtu->json('data.password_baru'));
        $this->assertEquals($ortuUser->email, $resetOrtu->json('data.email'));

        $resetAkun = $this->putJson("/api/akun/{$ortuUser->id}/reset-password")->assertStatus(200);
        $this->assertEquals('ahe12345', $resetAkun->json('data.password_baru'));

        // 4. User nonaktif langsung diblokir 403 oleh middleware 'active'
        $inactiveUser = $this->makeUser('tutor', 'tutor.off', false);
        Sanctum::actingAs($inactiveUser);
        $this->getJson('/api/auth/me')->assertStatus(403);
    }

    public function test_tutor_anti_idor_on_secondary_endpoints_and_substitute_admin_only(): void
    {
        $tutorA = $this->makeUser('tutor', 'tutor.a');
        $tutorB = $this->makeUser('tutor', 'tutor.b');
        $ortuUser = $this->makeUser('orangtua', 'ortu.idor');
        $prg = Program::firstOrCreate(['id' => 'prg-001'], ['kode' => 'pra-membaca', 'nama' => 'Pra Membaca', 'urutan' => 1]);

        $guruA = Guru::create([
            'id' => 'gru-w2-' . Str::random(6),
            'user_id' => $tutorA->id,
            'nama' => 'Tutor A',
            'email' => $tutorA->email,
            'no_wa' => '081234568004',
            'spesialisasi' => ['pra-membaca'],
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);
        $guruB = Guru::create([
            'id' => 'gru-w2-' . Str::random(6),
            'user_id' => $tutorB->id,
            'nama' => 'Tutor B',
            'email' => $tutorB->email,
            'no_wa' => '081234568005',
            'spesialisasi' => ['pra-membaca'],
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        $kelasB = Kelas::create([
            'id' => 'kls-w2-' . Str::random(6),
            'nama' => 'Kelas Milik Tutor B',
            'program_id' => $prg->id,
            'guru_id' => $guruB->id,
            'jadwal_hari' => ['Kamis'],
            'jam_mulai' => '13:00',
            'jam_selesai' => '14:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        $ortu = Orangtua::create([
            'id' => 'ort-w2-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ibu B',
            'no_wa' => '081234568006',
            'email' => $ortuUser->email,
            'alamat' => 'Balikpapan',
            'hubungan' => 'ibu',
        ]);

        $siswaB = Siswa::create([
            'id' => 'sis-w2-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Siswa Milik B',
            'tanggal_lahir' => now()->subYears(5)->toDateString(),
            'jenis_kelamin' => 'P',
            'level_saat_ini' => 'pra-membaca',
            'kelas_id' => $kelasB->id,
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        $sesiB = SesiBelajar::create([
            'id' => 'ses-w2-' . Str::random(6),
            'kelas_id' => $kelasB->id,
            'guru_id' => $guruB->id,
            'tanggal' => now()->toDateString(),
            'materi' => 'Materi B',
            'status_sesi' => 'terjadwal',
        ]);

        // Tutor A mencoba mengakses/mengubah data siswa milik Tutor B -> semua harus 403!
        Sanctum::actingAs($tutorA);
        $this->putJson("/api/progress-indikator/siswa/{$siswaB->id}", [
            'bulan' => '2026-12',
            'mengenal_huruf' => 90,
            'membaca_suku_kata' => 80,
            'membaca_kata' => 70,
            'membaca_kalimat' => 60,
            'membaca_cerita' => 50,
        ])->assertStatus(403);

        $this->postJson('/api/kosakata', [
            'siswa_id' => $siswaB->id,
            'kata' => 'baca',
            'kategori' => 'kata',
        ])->assertStatus(403);

        $this->postJson('/api/catatan-guru', [
            'siswa_id' => $siswaB->id,
            'catatan' => 'Coba sisip catatan',
        ])->assertStatus(403);

        $this->postJson('/api/pencapaian', [
            'siswa_id' => $siswaB->id,
            'nama_badge' => 'Badge Palsu',
            'ikon' => '⭐',
            'kategori' => 'milestone',
            'deskripsi' => 'Test',
        ])->assertStatus(403);

        $this->getJson("/api/laporan/rapor/{$siswaB->id}")->assertStatus(403);
        $this->getJson("/api/modul/siswa/{$siswaB->id}")->assertStatus(403);
        $this->putJson("/api/sesi/{$sesiB->id}/pengganti", ['guru_pengganti_id' => $guruA->id])->assertStatus(403);
    }

    public function test_cms_public_filtering_and_testimoni_usia_parsing(): void
    {
        $admin = $this->makeUser('admin', 'admin.cms');

        $hiddenFaq = Faq::create([
            'id' => 'faq-w2-' . Str::random(6),
            'pertanyaan' => 'FAQ Tersembunyi W2?',
            'jawaban' => 'Jangan tampil di publik',
            'urutan' => 99,
            'is_aktif' => false,
        ]);

        $hiddenTesti = Testimoni::create([
            'id' => 'tst-w2-' . Str::random(6),
            'nama_ortu' => 'Ibu Hidden W2',
            'nama_anak' => 'Anak Hidden',
            'usia_anak' => 5,
            'ulasan' => 'Disembunyikan',
            'rating' => 5,
            'program' => 'Pra Membaca',
            'is_tampil' => false,
        ]);

        // Publik: item nonaktif tidak boleh tampil
        $pubFaqIds = collect($this->getJson('/api/faq')->assertStatus(200)->json('data'))->pluck('id')->all();
        $this->assertNotContains($hiddenFaq->id, $pubFaqIds);

        $pubTestiIds = collect($this->getJson('/api/testimoni')->assertStatus(200)->json('data'))->pluck('id')->all();
        $this->assertNotContains($hiddenTesti->id, $pubTestiIds);

        // Admin (?all=true): item nonaktif tetap terlihat untuk dikelola
        $allFaqIds = collect($this->getJson('/api/faq?all=true')->assertStatus(200)->json('data'))->pluck('id')->all();
        $this->assertContains($hiddenFaq->id, $allFaqIds);

        $allTestiIds = collect($this->getJson('/api/testimoni?all=true')->assertStatus(200)->json('data'))->pluck('id')->all();
        $this->assertContains($hiddenTesti->id, $allTestiIds);

        // Admin tambah testimoni dengan usia_anak string "5 tahun" dan tanpa field program -> harus 201!
        Sanctum::actingAs($admin);
        $createRes = $this->postJson('/api/testimoni', [
            'nama_ortu' => 'Ibu Uji CMS',
            'nama_anak' => 'Budi CMS',
            'usia_anak' => '5 tahun',
            'ulasan' => 'Anak jadi semangat belajar membaca!',
            'rating' => 5,
        ])->assertStatus(201);
        $this->assertEquals(5, $createRes->json('data.usia_anak'));
        $this->assertEquals('Membaca AHE', $createRes->json('data.program'));
    }
}
