<?php

namespace Tests\Feature;

use App\Models\Asesmen;
use App\Models\Guru;
use App\Models\Kelas;
use App\Models\Notifikasi;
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

class Priority3StateSyncAndReportsTest extends TestCase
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
            'id' => 'usr-p3-' . Str::random(8),
            'name' => ucfirst($role) . ' P3',
            'nama' => ucfirst($role) . ' P3',
            'email' => $prefix . '.' . Str::lower(Str::random(6)) . '@test.ahe.id',
            'password' => Hash::make('secret123'),
            'role' => $role,
            'is_active' => true,
        ]);
        $user->assignRole($role);
        return $user;
    }

    public function test_waiting_list_and_pendaftaran_state_synchronization(): void
    {
        $admin = $this->makeUser('admin', 'adminwl');
        $tutor = $this->makeUser('tutor', 'tutorwl');
        $guru = Guru::create([
            'id' => 'gru-p3-' . Str::random(6),
            'user_id' => $tutor->id,
            'nama' => 'Tutor WL',
            'no_wa' => '081233330001',
            'email' => $tutor->email,
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);
        $program = Program::where('id', 'prg-001')->first() ?? Program::first();
        $kelas = Kelas::create([
            'id' => 'kls-p3-' . Str::random(6),
            'nama' => 'Kelas WL Uji',
            'program_id' => $program->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Senin'],
            'jam_mulai' => '08:00',
            'jam_selesai' => '09:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);

        Sanctum::actingAs($admin);

        // Create registration 1 -> add to waiting list -> delete waiting list -> status reverts to menunggu
        $pd1 = Pendaftaran::create([
            'id' => 'reg-p3-' . Str::random(6),
            'no_registrasi' => 'REG-2026-' . random_int(500, 999),
            'tipe_pendaftaran' => 'reguler',
            'nama_anak' => 'Anak WL 1',
            'tanggal_lahir' => '2021-03-03',
            'jenis_kelamin' => 'L',
            'nama_ortu' => 'Ibu WL 1',
            'no_wa' => '081233331111',
            'email' => 'wl1.' . Str::lower(Str::random(5)) . '@test.ahe.id',
            'alamat' => 'Balikpapan',
            'program_diminati' => $program->id,
            'status' => 'menunggu',
        ]);

        $wlRes = $this->postJson('/api/waiting-list', ['pendaftaran_id' => $pd1->id])->assertStatus(201);
        $wlId = $wlRes->json('data.id');
        $this->assertEquals('ditunda', Pendaftaran::find($pd1->id)->status);

        $this->deleteJson("/api/waiting-list/{$wlId}")->assertStatus(200);
        $this->assertEquals('menunggu', Pendaftaran::find($pd1->id)->status);

        // Re-add to waiting list -> reject registration -> waiting list synced to dibatalkan
        $wlRes2 = $this->postJson('/api/waiting-list', ['pendaftaran_id' => $pd1->id])->assertStatus(201);
        $wlId2 = $wlRes2->json('data.id');

        $this->putJson("/api/pendaftaran/{$pd1->id}/tolak", [
            'alasan_penolakan' => 'Usia belum memenuhi syarat',
        ])->assertStatus(200);
        $this->assertEquals('dibatalkan', WaitingList::find($wlId2)->status);

        // Rejected registration cannot be put back into waiting list
        $this->postJson('/api/waiting-list', ['pendaftaran_id' => $pd1->id])->assertStatus(422);

        // Double assign on waiting list must fail 422 (no duplicate siswa)
        $pd2 = Pendaftaran::create([
            'id' => 'reg-p3-' . Str::random(6),
            'no_registrasi' => 'REG-2026-' . random_int(1000, 1999),
            'tipe_pendaftaran' => 'reguler',
            'nama_anak' => 'Anak WL 2',
            'tanggal_lahir' => '2021-04-04',
            'jenis_kelamin' => 'P',
            'nama_ortu' => 'Ibu WL 2',
            'no_wa' => '081233332222',
            'email' => 'wl2.' . Str::lower(Str::random(5)) . '@test.ahe.id',
            'alamat' => 'Balikpapan',
            'program_diminati' => $program->id,
            'status' => 'menunggu',
        ]);
        $wlRes3 = $this->postJson('/api/waiting-list', ['pendaftaran_id' => $pd2->id])->assertStatus(201);
        $wlId3 = $wlRes3->json('data.id');

        $this->putJson("/api/waiting-list/{$wlId3}/assign", ['kelas_id' => $kelas->id])->assertStatus(200);
        $this->putJson("/api/waiting-list/{$wlId3}/assign", ['kelas_id' => $kelas->id])->assertStatus(422);
    }

    public function test_asesmen_state_machine_guards_and_rapor_guru_counts(): void
    {
        $admin = $this->makeUser('admin', 'adminasm');
        $tutor = $this->makeUser('tutor', 'tutorasm');
        $ortuUser = $this->makeUser('orangtua', 'ortuasm');

        $guru = Guru::create([
            'id' => 'gru-asm-' . Str::random(6),
            'user_id' => $tutor->id,
            'nama' => 'Tutor Asesmen',
            'no_wa' => '081244440001',
            'email' => $tutor->email,
            'tanggal_gabung' => now()->toDateString(),
            'is_active' => true,
        ]);
        $program = Program::where('id', 'prg-001')->first() ?? Program::first();
        $kelas = Kelas::create([
            'id' => 'kls-asm-' . Str::random(6),
            'nama' => 'Kelas Asesmen Uji',
            'program_id' => $program->id,
            'guru_id' => $guru->id,
            'jadwal_hari' => ['Selasa'],
            'jam_mulai' => '10:00',
            'jam_selesai' => '11:00',
            'kapasitas' => 2,
            'status' => 'aktif',
        ]);
        $ortu = Orangtua::create([
            'id' => 'ort-asm-' . Str::random(6),
            'user_id' => $ortuUser->id,
            'nama' => 'Ortu Asesmen',
            'no_wa' => '081244440002',
            'email' => $ortuUser->email,
            'alamat' => 'Balikpapan',
            'hubungan' => 'ibu',
        ]);
        $siswa = Siswa::create([
            'id' => 'sis-asm-' . Str::random(6),
            'orangtua_id' => $ortu->id,
            'nama' => 'Anak Asesmen',
            'tanggal_lahir' => '2021-01-15',
            'jenis_kelamin' => 'L',
            'level_saat_ini' => 'pra-membaca',
            'kelas_id' => $kelas->id,
            'status' => 'aktif',
            'tanggal_masuk' => now()->toDateString(),
        ]);

        // Tutor submits invalid same-level asesmen -> 422
        Sanctum::actingAs($tutor);
        $this->postJson('/api/asesmen', [
            'siswa_id' => $siswa->id,
            'dari_level' => 'pra-membaca',
            'ke_level' => 'pra-membaca',
            'nilai_tertulis' => 80,
            'nilai_praktik' => 80,
            'rekomendasi' => 'lulus',
        ])->assertStatus(422);

        // Tutor submits belum-siap asesmen -> Admin cannot approve (422), can reject (200)
        $asm1Res = $this->postJson('/api/asesmen', [
            'siswa_id' => $siswa->id,
            'dari_level' => 'pra-membaca',
            'ke_level' => 'level-1',
            'nilai_tertulis' => 60,
            'nilai_praktik' => 65,
            'rekomendasi' => 'belum-siap',
            'catatan' => 'Masih perlu latihan vokal',
        ])->assertStatus(201);
        $asm1Id = $asm1Res->json('data.id');

        // Duplicate pending asesmen blocked -> 422
        $this->postJson('/api/asesmen', [
            'siswa_id' => $siswa->id,
            'dari_level' => 'pra-membaca',
            'ke_level' => 'level-1',
            'nilai_tertulis' => 85,
            'nilai_praktik' => 85,
            'rekomendasi' => 'lulus',
        ])->assertStatus(422);

        Sanctum::actingAs($admin);
        $this->putJson("/api/asesmen/{$asm1Id}/approve")->assertStatus(422);

        $this->putJson("/api/asesmen/{$asm1Id}/reject", [
            'alasan' => 'Silakan ulang bulan depan',
        ])->assertStatus(200);

        $asm1 = Asesmen::find($asm1Id);
        $this->assertEquals('ditolak', $asm1->status);
        $this->assertStringContainsString('Masih perlu latihan vokal', $asm1->catatan_evaluasi);
        $this->assertStringContainsString('Silakan ulang bulan depan', $asm1->catatan_evaluasi);
        $this->assertTrue(Notifikasi::where('user_id', $tutor->id)->where('judul', 'Asesmen Kenaikan Level Ditolak')->exists());

        // Cannot approve an already rejected asesmen -> 422
        $this->putJson("/api/asesmen/{$asm1Id}/approve")->assertStatus(422);

        // New passing asesmen -> approve -> cannot be rejected afterwards (422)
        Sanctum::actingAs($tutor);
        $asm2Res = $this->postJson('/api/asesmen', [
            'siswa_id' => $siswa->id,
            'dari_level' => 'pra-membaca',
            'ke_level' => 'level-1',
            'nilai_tertulis' => 88,
            'nilai_praktik' => 92,
            'rekomendasi' => 'lulus',
            'catatan' => 'Sudah sangat lancar!',
        ])->assertStatus(201);
        $asm2Id = $asm2Res->json('data.id');

        Sanctum::actingAs($admin);
        $this->putJson("/api/asesmen/{$asm2Id}/approve")->assertStatus(200);
        $this->putJson("/api/asesmen/{$asm2Id}/reject", ['alasan' => 'Batal'])->assertStatus(422);

        // Verify GuruController::index computes total_kelas and total_siswa
        $guruRes = $this->getJson('/api/guru')->assertStatus(200);
        $foundGuru = collect($guruRes->json('data'))->firstWhere('id', $guru->id);
        $this->assertEquals(1, $foundGuru['total_kelas']);
        $this->assertEquals(1, $foundGuru['total_siswa']);

        // Verify LaporanController::rapor returns nilai_ringkasan & asesmen_lulus and neutral note for 0 sessions
        $raporRes = $this->getJson("/api/laporan/rapor/{$siswa->id}")->assertStatus(200);
        $this->assertCount(1, $raporRes->json('data.asesmen_lulus'));
        $this->assertEquals(0, $raporRes->json('data.nilai_ringkasan.total_sesi_dinilai'));
        $this->assertStringContainsString('Belum ada sesi belajar', $raporRes->json('data.catatan_evaluasi'));
    }
}
