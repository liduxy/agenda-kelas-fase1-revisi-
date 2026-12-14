<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['kunci', 'nilai'])]
class PengaturanSistem extends Model
{
    protected $table = 'pengaturan_sistem';

    protected $primaryKey = 'kunci';

    public $incrementing = false;

    protected $keyType = 'string';

    public static function ambil(string $kunci, ?string $default = null): ?string
    {
        $row = static::query()->find($kunci);

        return $row?->nilai ?? $default;
    }

    public static function simpan(string $kunci, ?string $nilai): void
    {
        static::query()->updateOrCreate(
            ['kunci' => $kunci],
            ['nilai' => $nilai !== null && trim($nilai) !== '' ? trim($nilai) : null],
        );
    }

    public static function urlAplikasiPkl(): ?string
    {
        return static::ambil('url_aplikasi_pkl') ?: (config('services.aplikasi_pkl.url') ?: null);
    }

    /**
     * Batas tanggal mulai berlakunya tagihan / pemberitahuan agenda yang belum diisi.
     * Default ke tanggal_mulai_pekan (atau tanggal_mulai) semester aktif agar tidak menagih sebelum PBM berjalan.
     */
    public static function tanggalMulaiTagihanAgenda(?Semester $semester = null): ?Carbon
    {
        $nilai = static::ambil('tanggal_mulai_tagihan_agenda');
        if ($nilai) {
            return Carbon::parse($nilai)->startOfDay();
        }

        $semester ??= Semester::aktif();
        if (! $semester) {
            return null;
        }

        $acuan = $semester->tanggal_mulai_pekan ?? $semester->tanggal_mulai;

        return $acuan?->copy()->startOfDay();
    }
}
