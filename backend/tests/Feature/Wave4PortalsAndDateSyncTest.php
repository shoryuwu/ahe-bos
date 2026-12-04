<?php

namespace Tests\Feature;

use App\Models\Absensi;
use App\Models\CatatanGuru;
use App\Models\Guru;
use App\Models\Kelas;
use App\Models\OrangTua;
use App\Models\Pencapaian;
use App\Models\Pendaftaran;
use App\Models\Program;
use App\Models\SesiBelajar;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Wave4PortalsAndDateSyncTest extends TestCase
{
    use DatabaseTransactions;

    private function makeUser(string $role, string $prefix, array $extra = []): User
    {
        Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        $user = User::create(array_merge([
            'id' => 'usr-w4-' . Str::random(8),
            'name' => ucfirst($role) . ' W4',
            'nama' => ucfirst($role) . ' W4',
            'email' => $prefix . '.' . Str::random(6) . '@test.ahe.id',
            'password' => Hash::make('secret123'),
            'role' => $role,
            'is_active' => true,
        ], $extra));
        $user->assignRole($role);
        return $user;
    }

    private function makeProgram(): Program
    {
        return Program::first() ?? Program::create([
            'id' => 'prg-w4-' . Str::random(6),
            'nama' => 'Program Uji W4',
            'slug' => 'pra-membaca',
            'level' => 'pra-membaca',
            'deskripsi' => 'Program uji wave 4',
            'urutan' => 1,
            'is_active' => true,
        ]);
    }

    public function test_date_fields_serialize_as_exact_ymd_without_utc_shift(): void
    {
        $ortuUser = $this->makeUser('orangtua', 'ortu.date');
        $tutorUser = $this->makeUser('tutor', 'tutor.date');

        $orangtua = OrangTua::create([
            'id' => 'ort-w4-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ibu Tanggal Uji',
            'email' => $ortuUser->email,
            'no_wa' => '081234567890',
            'hubungan' => 'ibu',
        ]);

        $guru = Guru::create([
            'id' => 'gru-w4-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Bu Guru Tanggal',
            'email' => $tutorUser->email,
            'no_wa' => '081200000001',
            'is_active' => true,
            'tanggal_gabung' => '2024-03-15',
        ]);

        $program = $this->makeProgram();

        $kelas = Kelas::create([
            'id' => 'kls-w4-' . Str::random(6),
            'nama' => 'Kelas Tanggal W4',
            'program_id' => $program->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Senin', 'Rabu'],
            'jam_mulai' => '09:00',
            'jam_selesai' => '10:00',
            'kapasitas' => 6,
            'status' => 'aktif',
        ]);

        $siswa = Siswa::create([
            'id' => 'ssw-w4-' . Str::random(6),
            'nama' => 'Ananda Tanggal',
            'tanggal_lahir' => '2021-01-03',
            'jenis_kelamin' => 'L',
            'orangtua_id' => $orangtua->id,
            'kelas_id' => $kelas->id,
            'level_saat_ini' => 'pra-membaca',
            'status' => 'aktif',
            'tanggal_masuk' => '2026-08-01',
        ]);

        CatatanGuru::create([
            'id' => 'ctg-w4-' . Str::random(6),
            'siswa_id' => $siswa->id,
            'guru_id' => $guru->id,
            'tanggal' => '2026-12-03',
            'catatan' => 'Semangat belajar hari ini!',
            'tipe' => 'progress',
        ]);

        Pencapaian::create([
            'id' => 'pcp-w4-' . Str::random(6),
            'siswa_id' => $siswa->id,
            'nama_badge' => 'Bintang Huruf Vokal',
            'kategori' => 'akademik',
            'deskripsi' => 'Mengenal a-i-u-e-o dengan lancar',
            'ikon' => '⭐',
            'tanggal_raih' => '2026-12-02',
        ]);

        Pendaftaran::create([
            'id' => 'pdf-w4-' . Str::random(6),
            'no_registrasi' => 'AHE-W4-' . Str::random(4),
            'nama_anak' => 'Calon Trial W4',
            'tanggal_lahir' => '2022-05-10',
            'jenis_kelamin' => 'P',
            'nama_ortu' => $orangtua->nama,
            'hubungan_ortu' => 'ibu',
            'no_wa' => $orangtua->no_wa,
            'email' => $ortuUser->email,
            'alamat' => 'Karang Joang, Balikpapan',
            'program_diminati' => $program->id,
            'tipe_pendaftaran' => 'trial',
            'status' => 'diproses',
            'status_trial' => 'terjadwal',
            'tanggal_trial' => '2026-12-10',
            'jam_trial' => '09:00 - 10:00',
            'guru_trial_id' => $guru->id,
        ]);

        Sanctum::actingAs($ortuUser);
        $res = $this->getJson('/api/dashboard/parent/me')->assertStatus(200);

        $child = $res->json('data.children.0');
        $this->assertSame('2021-01-03', $child['tanggal_lahir']);
        $this->assertSame('2026-08-01', $child['tanggal_masuk']);
        $this->assertSame('2026-12-03', $child['catatan'][0]['tanggal']);
        $this->assertSame('2026-12-02', $child['pencapaian'][0]['tanggal_raih']);
        $this->assertSame('2026-12-10', $res->json('data.trialRegistrations.0.tanggal_trial'));
    }

    public function test_parent_dashboard_returns_full_kehadiran_summary_and_graduated_fallback(): void
    {
        $ortuUser = $this->makeUser('orangtua', 'ortu.grad');
        $tutorUser = $this->makeUser('tutor', 'tutor.grad');

        $orangtua = OrangTua::create([
            'id' => 'ort-w4-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Bunda Grad W4',
            'email' => $ortuUser->email,
            'no_wa' => '081299998888',
            'hubungan' => 'ibu',
        ]);

        $guru = Guru::create([
            'id' => 'gru-w4-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Bu Sari Alumni',
            'email' => $tutorUser->email,
            'no_wa' => '081200000002',
            'tanggal_gabung' => '2024-01-10',
            'is_active' => true,
        ]);

        $program = $this->makeProgram();

        $kelas = Kelas::create([
            'id' => 'kls-w4-' . Str::random(6),
            'nama' => 'Kelas Melati Lanjutan',
            'program_id' => $program->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Selasa', 'Kamis'],
            'jam_mulai' => '10:00',
            'jam_selesai' => '11:00',
            'kapasitas' => 6,
            'status' => 'aktif',
        ]);

        // Anak 1: aktif dengan 22 sesi selesai (20 hadir, 1 izin, 1 sakit) + 1 sesi dibatalkan
        $anakAktif = Siswa::create([
            'id' => 'ssw-w4-' . Str::random(6),
            'nama' => 'Raka Aktif',
            'tanggal_lahir' => '2021-04-04',
            'jenis_kelamin' => 'L',
            'orangtua_id' => $orangtua->id,
            'kelas_id' => $kelas->id,
            'level_saat_ini' => 'level-1',
            'status' => 'aktif',
            'tanggal_masuk' => '2026-07-01',
        ]);

        for ($i = 1; $i <= 22; $i++) {
            $sesi = SesiBelajar::create([
                'id' => 'ses-w4-' . Str::random(8),
                'kelas_id' => $kelas->id,
                'guru_id' => $guru->id,
                'tanggal' => now()->subDays($i)->toDateString(),
                'materi' => "Materi ke-{$i}",
                'status_sesi' => 'selesai',
            ]);
            $statusAbsen = $i === 1 ? 'izin' : ($i === 2 ? 'sakit' : 'hadir');
            Absensi::create([
                'id' => 'abs-w4-' . Str::random(8),
                'sesi_id' => $sesi->id,
                'siswa_id' => $anakAktif->id,
                'status' => $statusAbsen,
            ]);
        }

        // Sesi dibatalkan tidak boleh ikut dihitung
        $sesiBatal = SesiBelajar::create([
            'id' => 'ses-w4-' . Str::random(8),
            'kelas_id' => $kelas->id,
            'guru_id' => $guru->id,
            'tanggal' => now()->subDays(30)->toDateString(),
            'materi' => 'Sesi Dibatalkan',
            'status_sesi' => 'dibatalkan',
        ]);
        Absensi::create([
            'id' => 'abs-w4-' . Str::random(8),
            'sesi_id' => $sesiBatal->id,
            'siswa_id' => $anakAktif->id,
            'status' => 'alpha',
        ]);

        // Anak 2: sudah lulus (kelas_id = null), tapi punya riwayat absensi di $kelas
        $anakLulus = Siswa::create([
            'id' => 'ssw-w4-' . Str::random(6),
            'nama' => 'Nadia Lulus',
            'tanggal_lahir' => '2020-02-02',
            'jenis_kelamin' => 'P',
            'orangtua_id' => $orangtua->id,
            'kelas_id' => null,
            'level_saat_ini' => 'lulus',
            'status' => 'lulus',
            'tanggal_masuk' => '2025-07-01',
        ]);

        $sesiTerakhirLulus = SesiBelajar::create([
            'id' => 'ses-w4-' . Str::random(8),
            'kelas_id' => $kelas->id,
            'guru_id' => $guru->id,
            'tanggal' => now()->subDays(2)->toDateString(),
            'materi' => 'Sesi Akhir Kelulusan',
            'status_sesi' => 'selesai',
        ]);
        Absensi::create([
            'id' => 'abs-w4-' . Str::random(8),
            'sesi_id' => $sesiTerakhirLulus->id,
            'siswa_id' => $anakLulus->id,
            'status' => 'hadir',
        ]);

        Sanctum::actingAs($ortuUser);
        $res = $this->getJson('/api/dashboard/parent/me')->assertStatus(200);
        $anakList = collect($res->json('data.children'));

        $aktifData = $anakList->firstWhere('id', $anakAktif->id);
        $this->assertNotNull($aktifData);
        $this->assertSame(22, $aktifData['kehadiran_summary']['total']);
        $this->assertSame(20, $aktifData['kehadiran_summary']['hadir']);
        $this->assertSame(1, $aktifData['kehadiran_summary']['izin']);
        $this->assertSame(1, $aktifData['kehadiran_summary']['sakit']);
        $this->assertSame(0, $aktifData['kehadiran_summary']['alpha']);
        $this->assertEquals(90.9, $aktifData['kehadiran_summary']['persen']);

        $lulusData = $anakList->firstWhere('id', $anakLulus->id);
        $this->assertNotNull($lulusData);
        $this->assertSame('Kelas Melati Lanjutan', $lulusData['kelas']['nama']);
        $this->assertSame('Bu Sari Alumni', $lulusData['tutor']['nama']);
    }

    public function test_tutor_jadwal_total_sesi_and_substitute_tutor_can_complete_scheduled_session(): void
    {
        $mainTutorUser = $this->makeUser('tutor', 'tutor.main');
        $subTutorUser = $this->makeUser('tutor', 'tutor.sub');
        $otherTutorUser = $this->makeUser('tutor', 'tutor.other');
        $ortuUser = $this->makeUser('orangtua', 'ortu.sub');

        $mainGuru = Guru::create([
            'id' => 'gru-w4-' . Str::random(6),
            'user_id' => $mainTutorUser->id,
            'nama' => 'Bu Guru Utama',
            'email' => $mainTutorUser->email,
            'no_wa' => '081200000003',
            'tanggal_gabung' => '2024-01-10',
            'is_active' => true,
        ]);
        $subGuru = Guru::create([
            'id' => 'gru-w4-' . Str::random(6),
            'user_id' => $subTutorUser->id,
            'nama' => 'Bu Guru Pengganti',
            'email' => $subTutorUser->email,
            'no_wa' => '081200000004',
            'tanggal_gabung' => '2024-02-10',
            'is_active' => true,
        ]);
        Guru::create([
            'id' => 'gru-w4-' . Str::random(6),
            'user_id' => $otherTutorUser->id,
            'nama' => 'Bu Guru Lain',
            'email' => $otherTutorUser->email,
            'no_wa' => '081200000005',
            'tanggal_gabung' => '2024-03-10',
            'is_active' => true,
        ]);

        $orangtua = OrangTua::create([
            'id' => 'ort-w4-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ibu Siswa Pengganti',
            'email' => $ortuUser->email,
            'no_wa' => '081355554444',
            'hubungan' => 'ibu',
        ]);

        $program = $this->makeProgram();
        $kelas = Kelas::create([
            'id' => 'kls-w4-' . Str::random(6),
            'nama' => 'Kelas Anggrek Sub',
            'program_id' => $program->id,
            'guru_id' => $mainGuru->id,
            'jadwal_hari' => ['Senin', 'Kamis'],
            'jam_mulai' => '08:00',
            'jam_selesai' => '09:00',
            'kapasitas' => 6,
            'status' => 'aktif',
        ]);

        $siswa = Siswa::create([
            'id' => 'ssw-w4-' . Str::random(6),
            'nama' => 'Dafa Pengganti',
            'tanggal_lahir' => '2021-06-15',
            'jenis_kelamin' => 'L',
            'orangtua_id' => $orangtua->id,
            'kelas_id' => $kelas->id,
            'level_saat_ini' => 'pra-membaca',
            'status' => 'aktif',
            'tanggal_masuk' => '2026-08-01',
        ]);

        // Buat 7 sesi selesai agar terbukti total_sesi tidak mentok di 5
        for ($i = 1; $i <= 7; $i++) {
            SesiBelajar::create([
                'id' => 'ses-w4-' . Str::random(8),
                'kelas_id' => $kelas->id,
                'guru_id' => $mainGuru->id,
                'tanggal' => now()->subDays($i + 1)->toDateString(),
                'materi' => "Sesi Selesai {$i}",
                'status_sesi' => 'selesai',
            ]);
        }

        // Buat 1 sesi terjadwal dengan guru_pengganti_id = $subGuru->id
        $subDate = now()->toDateString();
        $scheduledSesi = SesiBelajar::create([
            'id' => 'ses-w4-sub-' . Str::random(6),
            'kelas_id' => $kelas->id,
            'guru_id' => $mainGuru->id,
            'guru_pengganti_id' => $subGuru->id,
            'tanggal' => $subDate,
            'materi' => 'Sesi terjadwal pengganti',
            'status_sesi' => 'terjadwal',
        ]);

        // Main tutor melihat total_sesi = 8 (7 selesai + 1 terjadwal)
        Sanctum::actingAs($mainTutorUser);
        $mainJadwal = $this->getJson('/api/dashboard/tutor/jadwal')->assertStatus(200);
        $this->assertSame(8, $mainJadwal->json('total_sesi'));

        // Tutor lain (bukan utama & bukan pengganti) ditolak 403
        Sanctum::actingAs($otherTutorUser);
        $this->postJson('/api/sesi', [
            'kelas_id' => $kelas->id,
            'tanggal' => $subDate,
            'materi' => 'Percobaan ilegal',
        ])->assertStatus(403);

        // Tutor pengganti melihat tugas di sesi_pengganti & berhasil menyelesaikan sesi
        Sanctum::actingAs($subTutorUser);
        $subJadwal = $this->getJson('/api/dashboard/tutor/jadwal')->assertStatus(200);
        $this->assertCount(1, $subJadwal->json('sesi_pengganti'));
        $this->assertSame($scheduledSesi->id, $subJadwal->json('sesi_pengganti.0.id'));

        $completeRes = $this->postJson('/api/sesi', [
            'kelas_id' => $kelas->id,
            'tanggal' => $subDate,
            'jam_mulai' => '08:00',
            'jam_selesai' => '09:00',
            'materi' => 'Pengenalan suku kata ba-bi-bu (Pengganti)',
            'langkah_selesai' => [1, 2, 3, 4, 5, 6],
            'siswa_data' => [
                [
                    'siswa_id' => $siswa->id,
                    'status_absensi' => 'hadir',
                    'nilai' => 92,
                    'mood' => 5,
                    'catatan' => 'Sangat antusias dengan tutor pengganti',
                ],
            ],
        ])->assertStatus(201);

        $scheduledSesi->refresh();
        $this->assertSame('selesai', $scheduledSesi->status_sesi);
        $this->assertSame($subGuru->id, $scheduledSesi->guru_pengganti_id);
        $this->assertSame('Pengenalan suku kata ba-bi-bu (Pengganti)', $scheduledSesi->materi);
        $this->assertSame($scheduledSesi->id, $completeRes->json('data.id'));

        // Setelah selesai, tidak lagi muncul di antrean sesi_pengganti terjadwal
        $subJadwalAfter = $this->getJson('/api/dashboard/tutor/jadwal')->assertStatus(200);
        $this->assertCount(0, $subJadwalAfter->json('sesi_pengganti'));
    }

    public function test_change_password_updates_credentials_and_clears_reset_flag(): void
    {
        $user = $this->makeUser('orangtua', 'ortu.pwd', [
            'password' => Hash::make('ortu123'),
            'password_reset_required' => true,
        ]);

        Sanctum::actingAs($user);

        // Password lama salah -> 422
        $this->putJson('/api/auth/password', [
            'password_lama' => 'salah123',
            'password_baru' => 'baru12345',
        ])->assertStatus(422);

        // Password lama benar -> 200 & password_reset_required menjadi false
        $this->putJson('/api/auth/password', [
            'password_lama' => 'ortu123',
            'password_baru' => 'baru12345',
        ])->assertStatus(200);

        $user->refresh();
        $this->assertFalse((bool) $user->password_reset_required);
        $this->assertTrue(Hash::check('baru12345', $user->password));
    }

    public function test_admin_bootstrap_returns_all_datasets_in_single_request_and_blocks_non_admin(): void
    {
        $admin = $this->makeUser('admin', 'admin.boot');
        $ortu = $this->makeUser('orangtua', 'ortu.boot');

        Sanctum::actingAs($ortu);
        $this->getJson('/api/dashboard/admin/bootstrap')->assertStatus(403);

        Sanctum::actingAs($admin);
        $res = $this->getJson('/api/dashboard/admin/bootstrap')->assertStatus(200);
        $res->assertJsonPath('success', true);
        $data = $res->json('data');
        foreach ([
            'stats', 'pendaftaran', 'siswa', 'orangtua', 'guru', 'kelas',
            'sesi', 'asesmen', 'waiting_list', 'pengaturan', 'faq',
            'testimoni', 'galeri', 'log_aktivitas', 'program', 'akun',
        ] as $key) {
            $this->assertArrayHasKey($key, $data, "Missing key {$key} in admin bootstrap");
        }
    }
}
