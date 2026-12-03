<?php

namespace Tests\Feature;

use App\Models\Absensi;
use App\Models\CatatanGuru;
use App\Models\Guru;
use App\Models\Kelas;
use App\Models\NilaiSesi;
use App\Models\Notifikasi;
use App\Models\Orangtua;
use App\Models\Pendaftaran;
use App\Models\Program;
use App\Models\RiwayatLevel;
use App\Models\SesiBelajar;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Priority1SecurityAndFlowTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'tutor', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'orangtua', 'guard_name' => 'web']);
    }

    private function makeUserWithRole(string $role, string $emailPrefix): User
    {
        $email = $emailPrefix . '.' . Str::lower(Str::random(6)) . '@test.ahe.id';
        $user = User::create([
            'id' => 'usr-tst-' . Str::random(8),
            'name' => ucfirst($role) . ' Test',
            'nama' => ucfirst($role) . ' Test',
            'email' => $email,
            'password' => Hash::make('secret123'),
            'role' => $role,
            'is_active' => true,
        ]);
        $user->assignRole($role);
        return $user;
    }

    public function test_orangtua_cannot_access_tutor_write_endpoints_or_other_users_notifications(): void
    {
        $ortuUser = $this->makeUserWithRole('orangtua', 'ortu');
        $otherUser = $this->makeUserWithRole('admin', 'otheradmin');

        $otherNotif = Notifikasi::create([
            'id' => 'ntf-' . Str::random(8),
            'user_id' => $otherUser->id,
            'judul' => 'Rahasia Admin',
            'pesan' => 'Test IDOR',
            'tipe' => 'info',
            'is_read' => false,
        ]);

        Sanctum::actingAs($ortuUser);

        $this->postJson('/api/sesi', [])->assertStatus(403);
        $this->postJson('/api/asesmen', [])->assertStatus(403);
        $this->postJson('/api/catatan-guru', [])->assertStatus(403);
        $this->putJson('/api/progress-indikator/siswa/sis-fake', [])->assertStatus(403);
        $this->getJson('/api/absensi/kelas/kls-fake')->assertStatus(403);

        // IDOR check on notification markAsRead
        $this->putJson("/api/notifikasi/{$otherNotif->id}/read")->assertStatus(404);
        $this->assertFalse((bool) $otherNotif->fresh()->is_read);
    }

    public function test_tutor_jadwal_get_does_not_delete_bintang_tes_students(): void
    {
        $tutorUser = $this->makeUserWithRole('tutor', 'tutor');
        $guru = Guru::create([
            'id' => 'gru-tst-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Tutor Uji',
            'no_wa' => '081200001111',
            'email' => $tutorUser->email,
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        $ortuUser = $this->makeUserWithRole('orangtua', 'ortubintang');
        $ortu = Orangtua::create([
            'id' => 'ort-tst-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ortu Bintang',
            'no_wa' => '081200002222',
            'email' => $ortuUser->email,
            'alamat' => 'Balikpapan',
            'hubungan' => 'ibu',
        ]);

        $siswa = Siswa::create([
            'id' => 'sis-tst-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Bintang Tes Jangan Hapus',
            'tanggal_lahir' => '2021-05-10',
            'jenis_kelamin' => 'L',
            'level_saat_ini' => 'pra-membaca',
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        Sanctum::actingAs($tutorUser);
        $this->getJson('/api/dashboard/tutor/jadwal')->assertStatus(200);

        $this->assertNotNull(Siswa::find($siswa->id));
    }

    public function test_absent_students_are_not_graded_and_cancelled_sessions_are_excluded(): void
    {
        $tutorUser = $this->makeUserWithRole('tutor', 'tutorkbm');
        $guru = Guru::create([
            'id' => 'gru-tst-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Tutor KBM',
            'no_wa' => '081200003333',
            'email' => $tutorUser->email,
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        $program = Program::first() ?? Program::create([
            'id' => 'prg-tst-01',
            'kode' => 'pra-membaca',
            'nama' => 'Pra Membaca',
            'urutan' => 1,
        ]);

        $kelas = Kelas::create([
            'id' => 'kls-tst-' . Str::random(6),
            'nama' => 'Kelas KBM Uji',
            'program_id' => $program->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Senin', 'Rabu'],
            'jam_mulai' => '08:00',
            'jam_selesai' => '09:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        $ortuUser = $this->makeUserWithRole('orangtua', 'ortukbm');
        $ortu = Orangtua::create([
            'id' => 'ort-tst-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ortu KBM',
            'no_wa' => '081200004444',
            'email' => $ortuUser->email,
            'alamat' => 'Balikpapan',
            'hubungan' => 'ibu',
        ]);

        $siswaHadir = Siswa::create([
            'id' => 'sis-hdr-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Anak Hadir',
            'tanggal_lahir' => '2021-01-01',
            'jenis_kelamin' => 'L',
            'level_saat_ini' => 'pra-membaca',
            'kelas_id' => $kelas->id,
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        $siswaAlpha = Siswa::create([
            'id' => 'sis-alp-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Anak Alpha',
            'tanggal_lahir' => '2021-02-02',
            'jenis_kelamin' => 'P',
            'level_saat_ini' => 'pra-membaca',
            'kelas_id' => $kelas->id,
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        Sanctum::actingAs($tutorUser);

        $res = $this->postJson('/api/sesi', [
            'kelas_id' => $kelas->id,
            'tanggal' => '2026-11-15',
            'materi' => 'Fonik Suku Kata Ba-Bi-Bu',
            'siswa_data' => [
                [
                    'siswa_id' => $siswaHadir->id,
                    'absensi' => 'hadir',
                    'nilai' => 90,
                    'mood' => 5,
                    'langkah_selesai' => [1, 2, 3, 4, 5, 6],
                    'catatan' => 'Sangat antusias!',
                ],
                [
                    'siswa_id' => $siswaAlpha->id,
                    'absensi' => 'alpha',
                    'nilai' => 85,
                    'mood' => 5,
                    'langkah_selesai' => [1, 2, 3, 4, 5, 6],
                    'catatan' => 'Pujian salah kirim',
                ],
            ],
        ])->assertStatus(201);

        $sesiId = $res->json('data.id');

        // Hadir gets NilaiSesi & CatatanGuru; Alpha gets NEITHER
        $this->assertEquals(1, NilaiSesi::where('sesi_id', $sesiId)->where('siswa_id', $siswaHadir->id)->count());
        $this->assertEquals(1, CatatanGuru::where('siswa_id', $siswaHadir->id)->count());
        $this->assertEquals(0, NilaiSesi::where('sesi_id', $sesiId)->where('siswa_id', $siswaAlpha->id)->count());
        $this->assertEquals(0, CatatanGuru::where('siswa_id', $siswaAlpha->id)->count());
        $this->assertEquals(1, Absensi::where('sesi_id', $sesiId)->where('siswa_id', $siswaAlpha->id)->where('status', 'alpha')->count());

        // Cancel session using frontend field `alasan_batal`
        $this->putJson("/api/sesi/{$sesiId}/batalkan", [
            'alasan_batal' => 'Hujan deras di lokasi',
        ])->assertStatus(200);

        $this->assertEquals('Hujan deras di lokasi', SesiBelajar::find($sesiId)->catatan_umum);

        // Cancelled session excluded from attendance & rapor
        $rekap = $this->getJson("/api/absensi/siswa/{$siswaAlpha->id}")->assertStatus(200);
        $this->assertEquals(0, $rekap->json('stats.total'));

        $rapor = $this->getJson("/api/laporan/rapor/{$siswaAlpha->id}")->assertStatus(200);
        $this->assertEquals(0, $rapor->json('data.kehadiran.total'));
    }

    public function test_offline_registration_transaction_no_wa_isolation_level_slug_and_capacity(): void
    {
        $adminUser = $this->makeUserWithRole('admin', 'adminreg');
        $tutorUser = $this->makeUserWithRole('tutor', 'tutorreg');
        $guru = Guru::create([
            'id' => 'gru-reg-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Tutor Reg',
            'no_wa' => '081200005555',
            'email' => $tutorUser->email,
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);
        $program = Program::where('kode', 'level-1')->first() ?? Program::create([
            'id' => 'prg-002',
            'kode' => 'level-1',
            'nama' => 'Level 1',
            'urutan' => 2,
        ]);
        $kelas = Kelas::create([
            'id' => 'kls-reg-' . Str::random(6),
            'nama' => 'Kelas Semi Private Uji',
            'program_id' => $program->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Selasa', 'Kamis'],
            'jam_mulai' => '10:00',
            'jam_selesai' => '11:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        Sanctum::actingAs($adminUser);

        // 1. Validation failure must NOT create orphan Orangtua/User
        $orphanEmail = 'orphan.' . Str::lower(Str::random(6)) . '@test.ahe.id';
        $this->postJson('/api/siswa', [
            'nama' => 'Gagal Validasi',
            // missing tanggal_lahir
            'jenis_kelamin' => 'L',
            'nama_ortu' => 'Ortu Orphan',
            'email_ortu' => $orphanEmail,
        ])->assertStatus(422);

        $this->assertNull(User::where('email', $orphanEmail)->first());
        $this->assertNull(Orangtua::where('email', $orphanEmail)->first());

        // 1b. Out-of-range age (age 10) must be rejected (422)
        $this->postJson('/api/siswa', [
            'nama' => 'Usia Terlalu Tua',
            'tanggal_lahir' => now()->subYears(10)->toDateString(),
            'jenis_kelamin' => 'L',
            'nama_ortu' => 'Ortu Usia',
            'email_ortu' => 'usia.' . Str::lower(Str::random(5)) . '@test.ahe.id',
        ])->assertStatus(422);

        // 1c. Mismatched level ('Pra Membaca') into 'level-1' class must be rejected (422)
        $this->postJson('/api/siswa', [
            'nama' => 'Salah Level Kelas',
            'tanggal_lahir' => '2021-04-12',
            'jenis_kelamin' => 'L',
            'kelas_id' => $kelas->id,
            'level_saat_ini' => 'Pra Membaca',
            'nama_ortu' => 'Ibu Salah Level',
            'email_ortu' => 'salahlvl.' . Str::lower(Str::random(5)) . '@test.ahe.id',
        ])->assertStatus(422);

        // 2. Two offline students without no_wa must NOT merge onto the same Orangtua
        $res1 = $this->postJson('/api/siswa', [
            'nama' => 'Anak Satu Offline',
            'tanggal_lahir' => '2021-03-10',
            'jenis_kelamin' => 'P',
            'kelas_id' => $kelas->id,
            'nama_ortu' => 'Ibu Satu',
            'email_ortu' => 'ibu1.' . Str::lower(Str::random(5)) . '@test.ahe.id',
        ])->assertStatus(201);

        $this->assertNotNull($res1->json('akun_dibuat.email'));
        $this->assertEquals('ortu123', $res1->json('akun_dibuat.password_default'));
        $this->assertEquals($program->kode ?? 'pra-membaca', $res1->json('data.level_saat_ini'));
        $this->assertEquals(1, RiwayatLevel::where('siswa_id', $res1->json('data.id'))->count());

        $res2 = $this->postJson('/api/siswa', [
            'nama' => 'Anak Dua Offline',
            'tanggal_lahir' => '2021-04-12',
            'jenis_kelamin' => 'L',
            'kelas_id' => $kelas->id,
            'level_saat_ini' => 'Level 1',
            'nama_ortu' => 'Ibu Dua',
            'email_ortu' => 'ibu2.' . Str::lower(Str::random(5)) . '@test.ahe.id',
        ])->assertStatus(201);

        $this->assertNotEquals($res1->json('data.orangtua_id'), $res2->json('data.orangtua_id'));
        $this->assertEquals('level-1', $res2->json('data.level_saat_ini'));

        // 3. 3rd student in same 2-seat class must be rejected (422)
        $this->postJson('/api/siswa', [
            'nama' => 'Anak Tiga Penuh',
            'tanggal_lahir' => '2021-06-01',
            'jenis_kelamin' => 'L',
            'kelas_id' => $kelas->id,
            'nama_ortu' => 'Ibu Tiga',
            'email_ortu' => 'ibu3.' . Str::lower(Str::random(5)) . '@test.ahe.id',
        ])->assertStatus(422);

        // 4. Deactivating student 1 frees kelas_id and allows student 3 to enroll
        $this->putJson('/api/siswa/' . $res1->json('data.id') . '/status', [
            'status' => 'nonaktif',
        ])->assertStatus(200);

        $this->assertNull(Siswa::find($res1->json('data.id'))->kelas_id);

        $this->postJson('/api/siswa', [
            'nama' => 'Anak Tiga Setelah Slot Kosong',
            'tanggal_lahir' => '2021-06-01',
            'jenis_kelamin' => 'L',
            'kelas_id' => $kelas->id,
            'nama_ortu' => 'Ibu Tiga',
            'email_ortu' => 'ibu3b.' . Str::lower(Str::random(5)) . '@test.ahe.id',
        ])->assertStatus(201);
    }
}
