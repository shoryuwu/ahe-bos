<?php

namespace Tests\Feature;

use App\Models\Guru;
use App\Models\Kelas;
use App\Models\Pendaftaran;
use App\Models\Program;
use App\Models\RiwayatLevel;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Priority2TrialClassFlowTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'tutor', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'orangtua', 'guard_name' => 'web']);
    }

    private function makeUser(string $role, string $prefix): User
    {
        $user = User::create([
            'id' => 'usr-trl-' . Str::random(8),
            'name' => ucfirst($role) . ' Trial',
            'nama' => ucfirst($role) . ' Trial',
            'email' => $prefix . '.' . Str::lower(Str::random(6)) . '@test.ahe.id',
            'password' => Hash::make('secret123'),
            'role' => $role,
            'is_active' => true,
        ]);
        $user->assignRole($role);
        return $user;
    }

    public function test_full_trial_class_lifecycle_schedule_observe_and_convert(): void
    {
        $admin = $this->makeUser('admin', 'admintrl');
        $tutorAssigned = $this->makeUser('tutor', 'tutortrl1');
        $tutorOther = $this->makeUser('tutor', 'tutortrl2');

        $guru1 = Guru::create([
            'id' => 'gru-trl-' . Str::random(6),
            'user_id' => $tutorAssigned->id,
            'nama' => 'Tutor Trial Utama',
            'no_wa' => '081211110001',
            'email' => $tutorAssigned->email,
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        Guru::create([
            'id' => 'gru-trl-' . Str::random(6),
            'user_id' => $tutorOther->id,
            'nama' => 'Tutor Lain',
            'no_wa' => '081211110002',
            'email' => $tutorOther->email,
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);

        $program = Program::where('id', 'prg-001')->first() ?? Program::first();
        $programLevel1 = Program::where('kode', 'level-1')->first() ?? Program::where('id', 'prg-002')->first();
        $kelasPra = Kelas::create([
            'id' => 'kls-trl-pra-' . Str::random(5),
            'nama' => 'Kelas Pra Membaca Uji',
            'program_id' => $program->id,
            'guru_id' => $guru1->id,
            'jadwal_hari' => ['Senin', 'Rabu'],
            'jam_mulai' => '09:00',
            'jam_selesai' => '10:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);
        $kelas = Kelas::create([
            'id' => 'kls-trl-l1-' . Str::random(5),
            'nama' => 'Kelas Level 1 Tujuan',
            'program_id' => $programLevel1->id,
            'guru_id' => $guru1->id,
            'jadwal_hari' => ['Selasa', 'Kamis'],
            'jam_mulai' => '09:00',
            'jam_selesai' => '10:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        // 0. Public class schedule endpoint works without auth and exposes no sensitive student/contact data
        $pubRes = $this->getJson('/api/kelas/publik')->assertStatus(200);
        $foundPub = collect($pubRes->json('data'))->firstWhere('id', $kelas->id);
        $this->assertNotNull($foundPub);
        $this->assertEquals('pagi', $foundPub['sesi_waktu']);
        $this->assertTrue($foundPub['tersedia']);
        $this->assertArrayNotHasKey('siswa', $foundPub);

        // 1. Public guest registers for Trial Class
        $trialEmail = 'ortutrial.' . Str::lower(Str::random(5)) . '@test.ahe.id';
        $regRes = $this->postJson('/api/pendaftaran', [
            'tipe_pendaftaran' => 'trial',
            'nama_anak' => 'Nadia Trial Uji',
            'tempat_lahir' => 'Balikpapan',
            'tanggal_lahir' => '2021-07-15',
            'jenis_kelamin' => 'P',
            'nama_ortu' => 'Ibu Nadia',
            'no_wa_ortu' => '081299998888',
            'email_ortu' => $trialEmail,
            'alamat' => 'Karang Joang',
            'hubungan' => 'ibu',
            'program_diminati' => $program->id,
            'preferensi_jadwal' => 'pagi',
        ])->assertStatus(201);

        $regId = $regRes->json('data.id');
        $noReg = $regRes->json('data.no_registrasi');
        $this->assertStringStartsWith('TRL-', $noReg);
        $this->assertEquals('belum_dijadwalkan', $regRes->json('data.status_trial'));

        // 2. Admin cannot directly accept a Trial applicant into permanent regular class before trial finishes
        Sanctum::actingAs($admin);
        $this->putJson("/api/pendaftaran/{$regId}/terima", [
            'kelas_id' => $kelas->id,
        ])->assertStatus(422);

        // 3a. Scheduling Pra Membaca trial at a time when tutor teaches a DIFFERENT level (Kamis 09:00-10:00 Level 1) -> rejected 422!
        $this->putJson("/api/pendaftaran/{$regId}/jadwal-trial", [
            'tanggal_trial' => '2026-12-10', // Kamis
            'jam_trial' => '09:00 - 10:00',
            'guru_trial_id' => $guru1->id,
        ])->assertStatus(422);

        // 3b. Admin schedules the 1x Trial session on a free hour (10:00-11:00) -> creates Trial Parent Portal Account
        $schedRes = $this->putJson("/api/pendaftaran/{$regId}/jadwal-trial", [
            'tanggal_trial' => '2026-12-10',
            'jam_trial' => '10:00 - 11:00',
            'guru_trial_id' => $guru1->id,
            'catatan_admin' => 'Konfirmasi hadir via WA',
        ])->assertStatus(200);

        $this->assertEquals($trialEmail, $schedRes->json('akun_dibuat.email'));
        $this->assertEquals('ortu123', $schedRes->json('akun_dibuat.password_default'));
        $this->assertTrue((bool) $schedRes->json('akun_dibuat.is_new_user'));
        $this->assertEquals(0, $kelas->siswa()->count());
        $pd = Pendaftaran::find($regId);
        $this->assertEquals('diproses', $pd->status);
        $this->assertEquals('terjadwal', $pd->status_trial);
        $this->assertNull($pd->siswa_id);

        // 3b. Trial Parent can log in to /api/dashboard/parent/me and see Trial Mode data (no regular children yet)
        $trialParentUser = User::where('email', $trialEmail)->first();
        $this->assertNotNull($trialParentUser);
        Sanctum::actingAs($trialParentUser);
        $parentDash1 = $this->getJson('/api/dashboard/parent/me')->assertStatus(200);
        $this->assertCount(0, $parentDash1->json('data.children'));
        $this->assertCount(1, $parentDash1->json('data.trialRegistrations'));
        $this->assertEquals('terjadwal', $parentDash1->json('data.trialRegistrations.0.status_trial'));

        // 4. Public status checker displays trial schedule without leaking parent data
        $cekRes = $this->getJson("/api/pendaftaran/cek/{$noReg}")->assertStatus(200);
        $this->assertEquals('terjadwal', $cekRes->json('data.status_trial'));
        $this->assertEquals('2026-12-10', $cekRes->json('data.tanggal_trial'));
        $this->assertEquals('Tutor Trial Utama', $cekRes->json('data.guru_trial_nama'));
        $this->assertArrayNotHasKey('no_wa', $cekRes->json('data'));

        // 5. Assigned tutor sees trial in their jadwal endpoint
        Sanctum::actingAs($tutorAssigned);
        $jadwalRes = $this->getJson('/api/dashboard/tutor/jadwal')->assertStatus(200);
        $trialIds = collect($jadwalRes->json('trial_terjadwal'))->pluck('id')->all();
        $this->assertContains($regId, $trialIds);

        // 6. Unassigned tutor is forbidden from recording observation
        Sanctum::actingAs($tutorOther);
        $this->putJson("/api/pendaftaran/{$regId}/observasi-trial", [
            'status_trial' => 'selesai',
            'rekomendasi_level' => 'level-1',
        ])->assertStatus(403);

        // 7. Assigned tutor submits observation & initial placement level recommendation
        Sanctum::actingAs($tutorAssigned);
        $this->putJson("/api/pendaftaran/{$regId}/observasi-trial", [
            'status_trial' => 'selesai',
            'rekomendasi_level' => 'level-1',
            'hasil_observasi_trial' => 'Sudah hafal huruf vokal, cocok langsung masuk Level 1.',
        ])->assertStatus(200);

        // 7b. Trial Parent immediately sees observation result & recommended level in /dashboard
        Sanctum::actingAs($trialParentUser);
        $parentDash2 = $this->getJson('/api/dashboard/parent/me')->assertStatus(200);
        $this->assertEquals('selesai', $parentDash2->json('data.trialRegistrations.0.status_trial'));
        $this->assertEquals('level-1', $parentDash2->json('data.trialRegistrations.0.rekomendasi_level'));
        $this->assertStringContainsString('Sudah hafal huruf vokal', $parentDash2->json('data.trialRegistrations.0.hasil_observasi_trial'));

        // 8. Mismatched class level (rekomendasi level-1 -> pra-membaca class) must be rejected (422)
        Sanctum::actingAs($admin);
        $this->putJson("/api/pendaftaran/{$regId}/terima", [
            'kelas_id' => $kelasPra->id,
        ])->assertStatus(422);

        // 8a. Converting completed trial into matching Level 1 class succeeds (reuses same parent User)
        $convertRes = $this->putJson("/api/pendaftaran/{$regId}/terima", [
            'kelas_id' => $kelas->id,
        ])->assertStatus(200);

        $siswaId = $convertRes->json('data.siswa.id');
        $siswa = Siswa::find($siswaId);
        $this->assertNotNull($siswa);
        $this->assertEquals('level-1', $siswa->level_saat_ini);
        $this->assertEquals('aktif', $siswa->status);
        $this->assertEquals('dikonversi', Pendaftaran::find($regId)->status_trial);
        $this->assertEquals(1, User::where('email', $trialEmail)->count());
        $this->assertEquals(1, RiwayatLevel::where('siswa_id', $siswaId)->where('level', 'level-1')->count());

        // 8b. Same parent account now sees regular child on /dashboard and no active trial card
        Sanctum::actingAs($trialParentUser);
        $parentDash3 = $this->getJson('/api/dashboard/parent/me')->assertStatus(200);
        $this->assertCount(1, $parentDash3->json('data.children'));
        $this->assertCount(0, $parentDash3->json('data.trialRegistrations'));
    }

    public function test_rejecting_trial_deactivates_trial_only_parent_account(): void
    {
        $admin = $this->makeUser('admin', 'adminrej');
        $tutor = $this->makeUser('tutor', 'tutorrej');
        $guru = Guru::create([
            'id' => 'gru-rej-' . Str::random(6),
            'user_id' => $tutor->id,
            'nama' => 'Tutor Rej',
            'no_wa' => '081255550001',
            'email' => $tutor->email,
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);
        $program = Program::where('id', 'prg-001')->first() ?? Program::first();
        $email = 'batal.trial.' . Str::lower(Str::random(5)) . '@test.ahe.id';

        $regRes = $this->postJson('/api/pendaftaran', [
            'tipe_pendaftaran' => 'trial',
            'nama_anak' => 'Anak Batal Trial',
            'tanggal_lahir' => '2021-05-05',
            'jenis_kelamin' => 'L',
            'nama_ortu' => 'Ibu Batal',
            'no_wa_ortu' => '081255551111',
            'email_ortu' => $email,
            'alamat' => 'Balikpapan',
            'program_diminati' => $program->id,
        ])->assertStatus(201);
        $regId = $regRes->json('data.id');

        Sanctum::actingAs($admin);
        $this->putJson("/api/pendaftaran/{$regId}/jadwal-trial", [
            'tanggal_trial' => '2026-12-12',
            'jam_trial' => '10:00 - 11:00',
            'guru_trial_id' => $guru->id,
        ])->assertStatus(200);

        $this->assertTrue((bool) User::where('email', $email)->first()->is_active);

        $this->putJson("/api/pendaftaran/{$regId}/tolak", [
            'alasan_penolakan' => 'Orang tua memutuskan tidak melanjutkan',
        ])->assertStatus(200);

        $this->assertFalse((bool) User::where('email', $email)->first()->is_active);
    }

    public function test_trial_registrant_can_later_submit_reguler_registration_without_duplicate_block(): void
    {
        $program = Program::where('id', 'prg-001')->first() ?? Program::first();
        $email = 'konversi.' . Str::lower(Str::random(5)) . '@test.ahe.id';

        // Register Trial first
        $this->postJson('/api/pendaftaran', [
            'tipe_pendaftaran' => 'trial',
            'nama_anak' => 'Raka Uji Konversi',
            'tanggal_lahir' => '2021-08-20',
            'jenis_kelamin' => 'L',
            'nama_ortu' => 'Ayah Raka',
            'no_wa_ortu' => '081277776666',
            'email_ortu' => $email,
            'alamat' => 'Balikpapan Utara',
            'program_diminati' => $program->id,
        ])->assertStatus(201);

        // Register Reguler afterwards for same child -> MUST SUCCEED
        $regulerRes = $this->postJson('/api/pendaftaran', [
            'tipe_pendaftaran' => 'reguler',
            'nama_anak' => 'Raka Uji Konversi',
            'tanggal_lahir' => '2021-08-20',
            'jenis_kelamin' => 'L',
            'nama_ortu' => 'Ayah Raka',
            'no_wa_ortu' => '081277776666',
            'email_ortu' => $email,
            'alamat' => 'Balikpapan Utara',
            'program_diminati' => $program->id,
        ])->assertStatus(201);

        $this->assertStringStartsWith('REG-', $regulerRes->json('data.no_registrasi'));
    }
}
