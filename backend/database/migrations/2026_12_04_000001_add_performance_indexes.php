<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private array $indexes = [
        ['idx_guru_user_id', 'guru', 'user_id'],
        ['idx_orangtua_user_id', 'orangtua', 'user_id'],
        ['idx_orangtua_no_wa', 'orangtua', 'no_wa'],
        ['idx_kelas_guru_id', 'kelas', 'guru_id'],
        ['idx_kelas_program_id', 'kelas', 'program_id'],
        ['idx_siswa_orangtua_id', 'siswa', 'orangtua_id'],
        ['idx_siswa_kelas_id', 'siswa', 'kelas_id'],
        ['idx_siswa_status', 'siswa', 'status'],
        ['idx_sesi_kelas_id', 'sesi_belajar', 'kelas_id'],
        ['idx_sesi_guru_id', 'sesi_belajar', 'guru_id'],
        ['idx_sesi_guru_pengganti_id', 'sesi_belajar', 'guru_pengganti_id'],
        ['idx_sesi_tanggal', 'sesi_belajar', 'tanggal'],
        ['idx_absensi_sesi_id', 'absensi', 'sesi_id'],
        ['idx_absensi_siswa_id', 'absensi', 'siswa_id'],
        ['idx_nilai_sesi_sesi_id', 'nilai_sesi', 'sesi_id'],
        ['idx_nilai_sesi_siswa_id', 'nilai_sesi', 'siswa_id'],
        ['idx_catatan_guru_siswa_id', 'catatan_guru', 'siswa_id'],
        ['idx_progress_indikator_siswa_id', 'progress_indikator', 'siswa_id'],
        ['idx_kosakata_siswa_id', 'kosakata', 'siswa_id'],
        ['idx_pencapaian_siswa_id', 'pencapaian', 'siswa_id'],
        ['idx_riwayat_level_siswa_id', 'riwayat_level', 'siswa_id'],
        ['idx_asesmen_siswa_id', 'asesmen', 'siswa_id'],
        ['idx_asesmen_guru_id', 'asesmen', 'guru_id'],
        ['idx_asesmen_status', 'asesmen', 'status'],
        ['idx_pendaftaran_status', 'pendaftaran', 'status'],
        ['idx_pendaftaran_email', 'pendaftaran', 'email'],
        ['idx_pendaftaran_guru_trial_id', 'pendaftaran', 'guru_trial_id'],
        ['idx_waiting_list_pendaftaran_id', 'waiting_list', 'pendaftaran_id'],
        ['idx_notifikasi_user_id_read', 'notifikasi', 'user_id, is_read'],
        ['idx_log_aktivitas_created_at', 'log_aktivitas', 'created_at'],
    ];

    public function up(): void
    {
        foreach ($this->indexes as [$name, $table, $cols]) {
            DB::statement("CREATE INDEX IF NOT EXISTS {$name} ON {$table} ({$cols})");
        }
    }

    public function down(): void
    {
        foreach ($this->indexes as [$name]) {
            DB::statement("DROP INDEX IF EXISTS {$name}");
        }
    }
};
