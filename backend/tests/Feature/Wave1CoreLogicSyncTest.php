<?php

namespace Tests\Feature;

use App\Models\Guru;
use App\Models\Kelas;
use App\Models\Orangtua;
use App\Models\Pendaftaran;
use App\Models\Program;
use App\Models\Siswa;
use App\Models\User;
use App\Models\WaitingList;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Wave1CoreLogicSyncTest extends TestCase
{
    use DatabaseTransactions;

    private function makeUser(string $role, string $emailPrefix): User
    {
        Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        $user = User::create([
            'id' => 'usr-w1-' . Str::random(8),
            'name' => ucfirst($role) . ' W1',
            'nama' => ucfirst($role) . ' W1',
            'email' => $emailPrefix . '.' . Str::random(6) . '@test.ahe.id',
            'password' => Hash::make('secret123'),
            'role' => $role,
            'is_active' => true,
        ]);
        $user->assignRole($role);
        return $user;
    }

    private function ensureProgram(string $id, string $kode, string $nama, int $urutan): Program
    {
        return Program::firstOrCreate(
            ['id' => $id],
            ['kode' => $kode, 'nama' => $nama, 'urutan' => $urutan]
        );
    }

    public function test_kelas_soft_deactivate_and_program_delete_guard_and_conflict_checks(): void
    {
        $admin = $this->makeUser('admin', 'admin.kls');
        $tutorUser = $this->makeUser('tutor', 'tutor.kls');
        $prg1 = $this->ensureProgram('prg-001', 'pra-membaca', 'Pra Membaca', 1);

        $guru = Guru::create([
            'id' => 'gru-w1-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Bu Uji Kelas',
            'email' => $tutorUser->email,
            'no_wa' => '081234567001',
            'spesialisasi' => ['pra-membaca', 'level-1'],
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        // Kelas berstatus penuh pada Senin 08:00-09:00
        $kelasPenuh = Kelas::create([
            'id' => 'kls-w1-' . Str::random(6),
            'nama' => 'Pagi Penuh W1',
            'program_id' => $prg1->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Senin', 'Rabu'],
            'jam_mulai' => '08:00',
            'jam_selesai' => '09:00',
            'kapasitas' => 2,
            'status' => 'penuh',
        ]);

        Sanctum::actingAs($admin);

        // 1. Bentrok dengan kelas berstatus 'penuh' harus ditolak (422)
        $this->postJson('/api/kelas', [
            'nama' => 'Kelas Bentrok Penuh',
            'program_id' => $prg1->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Senin'],
            'jam_mulai' => '08:30',
            'jam_selesai' => '09:30',
            'kapasitas' => 2,
        ])->assertStatus(422);

        // 2. Jam selesai <= jam mulai harus ditolak (422)
        $this->postJson('/api/kelas', [
            'nama' => 'Kelas Jam Terbalik',
            'program_id' => $prg1->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Selasa'],
            'jam_mulai' => '10:00',
            'jam_selesai' => '09:00',
            'kapasitas' => 2,
        ])->assertStatus(422);

        // 3. Soft-deactivate kelas kosong -> status jadi 'nonaktif' (record tetap ada, tidak cascade wipe)
        $this->deleteJson("/api/kelas/{$kelasPenuh->id}")->assertStatus(200);
        $this->assertEquals('nonaktif', $kelasPenuh->fresh()->status);

        // 4. Hapus program yang masih dipakai kelas harus ditolak (422)
        $this->deleteJson("/api/program/{$prg1->id}")->assertStatus(422);
    }

    public function test_trial_waiting_list_tunda_rekomendasi_and_parent_wa_dedup(): void
    {
        $admin = $this->makeUser('admin', 'admin.wl');
        $tutorUser = $this->makeUser('tutor', 'tutor.wl');
        $prg1 = $this->ensureProgram('prg-001', 'pra-membaca', 'Pra Membaca', 1);
        $prg2 = $this->ensureProgram('prg-002', 'level-1', 'Membaca Level 1', 2);

        $guru = Guru::create([
            'id' => 'gru-w1-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Bu Uji Trial WL',
            'email' => $tutorUser->email,
            'no_wa' => '081234567002',
            'spesialisasi' => ['pra-membaca', 'level-1'],
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        $kelasL1 = Kelas::create([
            'id' => 'kls-w1-' . Str::random(6),
            'nama' => 'Kelas L1 W1',
            'program_id' => $prg2->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Selasa', 'Kamis'],
            'jam_mulai' => '14:00',
            'jam_selesai' => '15:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        // Daftar trial online dengan selected_kelas_id
        $waUnik = '0819' . random_int(10000000, 99999999);
        $emailTrial = 'ortu.w1.' . Str::random(6) . '@test.ahe.id';
        $regRes = $this->postJson('/api/pendaftaran', [
            'tipe_pendaftaran' => 'trial',
            'nama_anak' => 'Nadia Uji W1',
            'tanggal_lahir' => now()->subYears(5)->toDateString(),
            'jenis_kelamin' => 'P',
            'nama_ortu' => 'Ibu Nadia',
            'no_wa' => $waUnik,
            'email' => $emailTrial,
            'alamat' => 'Balikpapan',
            'program_diminati' => $prg1->id,
            'selected_kelas_id' => $kelasL1->id, // beda program -> harus tidak tersimpan sebagai kelas_pilihan_id
        ])->assertStatus(201);
        $pdId = $regRes->json('data.id');
        $this->assertNull(Pendaftaran::find($pdId)->kelas_pilihan_id);

        Sanctum::actingAs($admin);

        // Jadwalkan trial
        $this->putJson("/api/pendaftaran/{$pdId}/jadwal-trial", [
            'tanggal_trial' => now()->addDays(2)->toDateString(),
            'jam_trial' => '09:00 - 10:00',
            'guru_trial_id' => $guru->id,
        ])->assertStatus(200);

        // Observasi selesai dengan rekomendasi level-1 (naik dari pra-membaca)
        Sanctum::actingAs($tutorUser);
        $this->putJson("/api/pendaftaran/{$pdId}/observasi-trial", [
            'status_trial' => 'selesai',
            'hasil_observasi_trial' => 'Sudah kenal huruf dengan baik, siap ke Level 1.',
            'rekomendasi_level' => 'level-1',
        ])->assertStatus(200);

        // Tunda ke waiting list -> harus memprioritaskan rekomendasi_level (prg-002 / level-1)
        Sanctum::actingAs($admin);
        $this->putJson("/api/pendaftaran/{$pdId}/tunda")->assertStatus(200);
        $wl = WaitingList::where('pendaftaran_id', $pdId)->first();
        $this->assertNotNull($wl);
        $this->assertEquals($prg2->id, $wl->program_id);

        // Assign waiting list -> status_trial harus jadi 'dikonversi'
        $this->putJson("/api/waiting-list/{$wl->id}/assign", [
            'kelas_id' => $kelasL1->id,
        ])->assertStatus(200);
        $pdFresh = Pendaftaran::find($pdId);
        $this->assertEquals('diterima', $pdFresh->status);
        $this->assertEquals('dikonversi', $pdFresh->status_trial);

        // Setelah diterima, daftar ulang reguler untuk anak yang sama harus ditolak (422)
        $this->postJson('/api/pendaftaran', [
            'tipe_pendaftaran' => 'reguler',
            'nama_anak' => 'Nadia Uji W1',
            'tanggal_lahir' => $pdFresh->tanggal_lahir->toDateString(),
            'jenis_kelamin' => 'P',
            'nama_ortu' => 'Ibu Nadia',
            'no_wa' => $waUnik,
            'email' => $emailTrial,
            'alamat' => 'Balikpapan',
            'program_diminati' => $prg2->id,
        ])->assertStatus(422);
    }

    public function test_pindah_kelas_and_asesmen_level_sync_and_graduation(): void
    {
        $admin = $this->makeUser('admin', 'admin.asm');
        $tutorUser = $this->makeUser('tutor', 'tutor.asm');
        $ortuUser = $this->makeUser('orangtua', 'ortu.asm');

        $prg1 = $this->ensureProgram('prg-001', 'pra-membaca', 'Pra Membaca', 1);
        $prg2 = $this->ensureProgram('prg-002', 'level-1', 'Membaca Level 1', 2);
        $prg5 = $this->ensureProgram('prg-005', 'lanjutan', 'Membaca Lanjutan', 5);

        $guru = Guru::create([
            'id' => 'gru-w1-' . Str::random(6),
            'user_id' => $tutorUser->id,
            'nama' => 'Bu Uji Asesmen',
            'email' => $tutorUser->email,
            'no_wa' => '081234567003',
            'spesialisasi' => ['pra-membaca', 'level-1', 'lanjutan'],
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        $kelasPra = Kelas::create([
            'id' => 'kls-w1-' . Str::random(6),
            'nama' => 'Kelas Pra W1',
            'program_id' => $prg1->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Senin'],
            'jam_mulai' => '15:00',
            'jam_selesai' => '16:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        $kelasL1 = Kelas::create([
            'id' => 'kls-w1-' . Str::random(6),
            'nama' => 'Kelas L1 Tujuan W1',
            'program_id' => $prg2->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Selasa'],
            'jam_mulai' => '15:00',
            'jam_selesai' => '16:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        $kelasLanjut = Kelas::create([
            'id' => 'kls-w1-' . Str::random(6),
            'nama' => 'Kelas Lanjut W1',
            'program_id' => $prg5->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Rabu'],
            'jam_mulai' => '15:00',
            'jam_selesai' => '16:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        $ortu = Orangtua::create([
            'id' => 'ort-w1-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ibu Asesmen',
            'no_wa' => '081234567004',
            'email' => $ortuUser->email,
            'alamat' => 'Balikpapan',
            'hubungan' => 'ibu',
        ]);

        $siswa = Siswa::create([
            'id' => 'sis-w1-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Rafi Uji W1',
            'tanggal_lahir' => now()->subYears(5)->toDateString(),
            'jenis_kelamin' => 'L',
            'level_saat_ini' => 'pra-membaca',
            'kelas_id' => $kelasPra->id,
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        Sanctum::actingAs($admin);

        // 1. Pindah kelas beda level harus ditolak (422)
        $this->postJson('/api/pindah-kelas', [
            'siswa_id' => $siswa->id,
            'ke_kelas_id' => $kelasL1->id,
            'alasan' => 'Coba pindah beda level',
        ])->assertStatus(422);

        // 2. Ajukan asesmen downgrade / salah dari_level harus ditolak (422)
        Sanctum::actingAs($tutorUser);
        $this->postJson('/api/asesmen', [
            'siswa_id' => $siswa->id,
            'dari_level' => 'level-1',
            'ke_level' => 'pra-membaca',
            'nilai_tertulis' => 80,
            'nilai_praktik' => 80,
            'rekomendasi' => 'lulus',
            'catatan' => 'Salah arah',
        ])->assertStatus(422);

        // 3. Ajukan asesmen naik pra-membaca -> level-1 lalu approve sekaligus pindah ke kelas L1
        $asmRes = $this->postJson('/api/asesmen', [
            'siswa_id' => $siswa->id,
            'dari_level' => 'pra-membaca',
            'ke_level' => 'level-1',
            'nilai_tertulis' => 90,
            'nilai_praktik' => 92,
            'rekomendasi' => 'lulus',
            'catatan' => 'Sangat lancar mengenal huruf',
        ])->assertStatus(201);
        $asmId = $asmRes->json('data.id');

        Sanctum::actingAs($admin);
        $this->putJson("/api/asesmen/{$asmId}/approve", [
            'ke_kelas_id' => $kelasL1->id,
        ])->assertStatus(200);

        $siswaFresh = $siswa->fresh();
        $this->assertEquals('level-1', $siswaFresh->level_saat_ini);
        $this->assertEquals($kelasL1->id, $siswaFresh->kelas_id);

        // 4. Kelulusan penuh dari level lanjutan -> lulus (status='lulus', kelas_id=null)
        $siswaLanjut = Siswa::create([
            'id' => 'sis-w1-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Salsa Lanjutan W1',
            'tanggal_lahir' => now()->subYears(7)->toDateString(),
            'jenis_kelamin' => 'P',
            'level_saat_ini' => 'lanjutan',
            'kelas_id' => $kelasLanjut->id,
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        Sanctum::actingAs($tutorUser);
        $gradRes = $this->postJson('/api/asesmen', [
            'siswa_id' => $siswaLanjut->id,
            'dari_level' => 'lanjutan',
            'ke_level' => 'lulus',
            'nilai_tertulis' => 95,
            'nilai_praktik' => 96,
            'rekomendasi' => 'lulus',
            'catatan' => 'Tuntas seluruh kurikulum AHE',
        ])->assertStatus(201);

        Sanctum::actingAs($admin);
        $this->putJson("/api/asesmen/{$gradRes->json('data.id')}/approve")->assertStatus(200);

        $siswaLanjutFresh = $siswaLanjut->fresh();
        $this->assertEquals('lulus', $siswaLanjutFresh->status);
        $this->assertNull($siswaLanjutFresh->kelas_id);
    }

    public function test_parent_with_active_trial_not_locked_out_and_ditolak_hidden(): void
    {
        $admin = $this->makeUser('admin', 'admin.prt');
        $ortuUser = $this->makeUser('orangtua', 'ortu.prt');
        $prg1 = $this->ensureProgram('prg-001', 'pra-membaca', 'Pra Membaca', 1);

        $ortu = Orangtua::create([
            'id' => 'ort-w1-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ibu Dua Anak',
            'no_wa' => '081234567005',
            'email' => $ortuUser->email,
            'alamat' => 'Balikpapan',
            'hubungan' => 'ibu',
        ]);

        $siswaReg = Siswa::create([
            'id' => 'sis-w1-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Kakak Reguler W1',
            'tanggal_lahir' => now()->subYears(6)->toDateString(),
            'jenis_kelamin' => 'L',
            'level_saat_ini' => 'pra-membaca',
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        // Adik sedang trial aktif
        Pendaftaran::create([
            'id' => 'reg-w1-' . Str::random(6),
            'no_registrasi' => 'TRL-2026-' . random_int(800, 899),
            'tipe_pendaftaran' => 'trial',
            'nama_anak' => 'Adik Trial Aktif W1',
            'tanggal_lahir' => now()->subYears(4)->toDateString(),
            'jenis_kelamin' => 'P',
            'nama_ortu' => $ortu->nama,
            'no_wa' => $ortu->no_wa,
            'email' => $ortu->email,
            'alamat' => 'Balikpapan',
            'program_diminati' => $prg1->id,
            'status' => 'diproses',
            'status_trial' => 'terjadwal',
        ]);

        // Trial lain yang sudah ditolak
        Pendaftaran::create([
            'id' => 'reg-w1-' . Str::random(6),
            'no_registrasi' => 'TRL-2026-' . random_int(900, 999),
            'tipe_pendaftaran' => 'trial',
            'nama_anak' => 'Adik Trial Ditolak W1',
            'tanggal_lahir' => now()->subYears(4)->toDateString(),
            'jenis_kelamin' => 'P',
            'nama_ortu' => $ortu->nama,
            'no_wa' => $ortu->no_wa,
            'email' => $ortu->email,
            'alamat' => 'Balikpapan',
            'program_diminati' => $prg1->id,
            'status' => 'ditolak',
            'alasan_penolakan' => 'Batal',
        ]);

        // Nonaktifkan anak reguler -> akun ortu HARUS TETAP AKTIF karena adik masih trial aktif
        Sanctum::actingAs($admin);
        $this->putJson("/api/siswa/{$siswaReg->id}/status", [
            'status' => 'nonaktif',
        ])->assertStatus(200);
        $this->assertTrue((bool) $ortuUser->fresh()->is_active);

        // Parent dashboard hanya menampilkan trial aktif (tidak menampilkan status 'ditolak')
        Sanctum::actingAs($ortuUser);
        $meRes = $this->getJson('/api/dashboard/parent/me')->assertStatus(200);
        $trials = $meRes->json('data.trialRegistrations');
        $this->assertCount(1, $trials);
        $this->assertEquals('Adik Trial Aktif W1', $trials[0]['nama_anak']);
    }
}
