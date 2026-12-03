<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pendaftaran', function (Blueprint $table) {
            if (!Schema::hasColumn('pendaftaran', 'tanggal_trial')) {
                $table->date('tanggal_trial')->nullable()->after('catatan_khusus');
            }
            if (!Schema::hasColumn('pendaftaran', 'jam_trial')) {
                $table->string('jam_trial', 30)->nullable()->after('tanggal_trial');
            }
            if (!Schema::hasColumn('pendaftaran', 'guru_trial_id')) {
                $table->string('guru_trial_id')->nullable()->after('jam_trial');
                $table->foreign('guru_trial_id')->references('id')->on('guru')->nullOnDelete();
            }
            if (!Schema::hasColumn('pendaftaran', 'status_trial')) {
                $table->string('status_trial', 30)->nullable()->after('guru_trial_id'); // belum_dijadwalkan, terjadwal, selesai, tidak_hadir, dikonversi
            }
            if (!Schema::hasColumn('pendaftaran', 'hasil_observasi_trial')) {
                $table->text('hasil_observasi_trial')->nullable()->after('status_trial');
            }
            if (!Schema::hasColumn('pendaftaran', 'rekomendasi_level')) {
                $table->string('rekomendasi_level', 50)->nullable()->after('hasil_observasi_trial');
            }
            if (!Schema::hasColumn('pendaftaran', 'catatan_admin')) {
                $table->text('catatan_admin')->nullable()->after('rekomendasi_level');
            }
        });
    }

    public function down(): void
    {
        Schema::table('pendaftaran', function (Blueprint $table) {
            if (Schema::hasColumn('pendaftaran', 'guru_trial_id')) {
                $table->dropForeign(['guru_trial_id']);
            }
            $cols = array_filter([
                'tanggal_trial',
                'jam_trial',
                'guru_trial_id',
                'status_trial',
                'hasil_observasi_trial',
                'rekomendasi_level',
                'catatan_admin',
            ], fn($c) => Schema::hasColumn('pendaftaran', $c));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
