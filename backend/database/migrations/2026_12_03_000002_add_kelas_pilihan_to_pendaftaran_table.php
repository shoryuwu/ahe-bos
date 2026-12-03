<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pendaftaran', function (Blueprint $table) {
            if (!Schema::hasColumn('pendaftaran', 'kelas_pilihan_id')) {
                $table->string('kelas_pilihan_id')->nullable()->after('program_diminati');
                $table->foreign('kelas_pilihan_id')->references('id')->on('kelas')->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('pendaftaran', function (Blueprint $table) {
            if (Schema::hasColumn('pendaftaran', 'kelas_pilihan_id')) {
                $table->dropForeign(['kelas_pilihan_id']);
                $table->dropColumn('kelas_pilihan_id');
            }
        });
    }
};
