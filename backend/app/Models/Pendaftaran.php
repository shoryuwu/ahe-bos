<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Pendaftaran extends Model
{
    use HasFactory;

    protected $table = 'pendaftaran';
    protected $keyType = 'string';
    public $incrementing = false;
    protected $guarded = [];

    protected $casts = [
        'tanggal_lahir' => 'date:Y-m-d',
        'tanggal_trial' => 'date:Y-m-d',
        'preferensi_jadwal' => 'array',
    ];

    protected $appends = [
        'program_nama',
        'no_wa_ortu',
        'guru_trial_nama',
        'kelas_pilihan_nama',
    ];

    public function program()
    {
        return $this->belongsTo(Program::class, 'program_diminati');
    }

    public function kelasPilihan()
    {
        return $this->belongsTo(Kelas::class, 'kelas_pilihan_id');
    }

    public function guruTrial()
    {
        return $this->belongsTo(Guru::class, 'guru_trial_id');
    }

    public function getProgramNamaAttribute(): string
    {
        return $this->program?->nama ?? (string) ($this->program_diminati ?? '-');
    }

    public function getNoWaOrtuAttribute(): string
    {
        return (string) ($this->no_wa ?? '');
    }

    public function getGuruTrialNamaAttribute(): ?string
    {
        return $this->guruTrial?->nama;
    }

    public function getKelasPilihanNamaAttribute(): ?string
    {
        return $this->kelasPilihan?->nama;
    }

    public function siswa()
    {
        return $this->belongsTo(Siswa::class);
    }
}
