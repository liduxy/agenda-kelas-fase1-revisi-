<?php

namespace App\Services;

use App\Models\AgendaKelas;
use App\Models\Guru;
use App\Models\Jadwal;
use App\Models\KalenderKhusus;
use App\Models\Kelas;
use App\Models\Semester;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Carbon\CarbonPeriod;
use Illuminate\Support\Collection;

class KalenderPekanService
{
    public const NAMA_HARI = [
        1 => 'Senin',
        2 => 'Selasa',
        3 => 'Rabu',
        4 => 'Kamis',
        5 => 'Jumat',
        6 => 'Sabtu',
        7 => 'Minggu',
    ];

    /**
     * Tentukan status pekan untuk suatu tanggal: 'ganjil', 'genap', atau 'libur'.
     *
     * @return array{pekan: 'ganjil'|'genap'|'libur', keterangan: string|null, semester_id: int|null}
     */
    public function statusTanggal(CarbonInterface $tanggal, ?Semester $semester = null): array
    {
        // Sabtu (6) dan Minggu (7) libur PBM reguler
        if ($tanggal->dayOfWeekIso >= 6) {
            return ['pekan' => 'libur', 'keterangan' => 'Akhir Pekan', 'semester_id' => $semester?->id];
        }

        $semester ??= Semester::untukTanggal($tanggal) ?? Semester::aktif();

        if (! $semester) {
            return ['pekan' => 'ganjil', 'keterangan' => null, 'semester_id' => null];
        }

        // Cek kalender khusus (libur atau override pekan)
        /** @var KalenderKhusus|null $khusus */
        $khusus = $semester->kalenderKhusus()
            ->whereDate('tanggal_mulai', '<=', $tanggal)
            ->whereDate('tanggal_selesai', '>=', $tanggal)
            ->first();

        if ($khusus) {
            if ($khusus->jenis === 'libur') {
                return ['pekan' => 'libur', 'keterangan' => $khusus->keterangan ?? 'Hari Libur', 'semester_id' => $semester->id];
            }

            return [
                'pekan' => $khusus->jenis === 'pekan_genap' ? 'genap' : 'ganjil',
                'keterangan' => $khusus->keterangan,
                'semester_id' => $semester->id,
            ];
        }

        // Hitung selisih minggu dari Senin minggu awal pekan 1 (ganjil)
        $awalPekan = $semester->tanggal_mulai_pekan->copy()->startOfWeek(CarbonInterface::MONDAY);
        $mingguTanggal = $tanggal->copy()->startOfWeek(CarbonInterface::MONDAY);
        $selisihMinggu = (int) $awalPekan->diffInWeeks($mingguTanggal, false);

        // Minggu 0 = ganjil, 1 = genap, 2 = ganjil, dst.
        $pekan = (abs($selisihMinggu) % 2 === 0) ? 'ganjil' : 'genap';

        return ['pekan' => $pekan, 'keterangan' => null, 'semester_id' => $semester->id];
    }

    /**
     * Daftar slot jadwal yang belum terisi agendanya ("kolom kosong") pada rentang tanggal untuk suatu kelas.
     *
     * @return Collection<int, array{tanggal: string, hari: string, pekan: string, jadwal_id: int, jam_ke_mulai: int, jam_ke_selesai: int, mata_pelajaran: string, guru: string, guru_id: int|null}>
     */
    public function deteksiAgendaKosong(Kelas $kelas, CarbonInterface $mulai, CarbonInterface $selesai, ?Semester $semester = null): Collection
    {
        $semester ??= Semester::aktif();
        if (! $semester) {
            return collect();
        }

        $jadwalSemua = Jadwal::query()
            ->where('semester_id', $semester->id)
            ->where('kelas_id', $kelas->id)
            ->with(['mataPelajaran', 'guru'])
            ->orderBy('jam_ke_mulai')
            ->get()
            ->reject(fn (Jadwal $j) => $j->mataPelajaran?->adalahPkl() ?? false)
            ->groupBy(fn (Jadwal $j) => $j->pekan.'-'.$j->hari);

        $agendaTerisi = AgendaKelas::query()
            ->where('kelas_id', $kelas->id)
            ->whereBetween('tanggal', [$mulai->toDateString(), $selesai->toDateString()])
            ->get()
            ->groupBy(fn (AgendaKelas $a) => $a->tanggal->toDateString());

        $batasAkhir = $selesai->isFuture() ? now()->startOfDay() : $selesai;
        $kosong = collect();

        foreach (CarbonPeriod::create($mulai, $batasAkhir) as $tgl) {
            // Lewati tanggal ketika kelas sedang dalam masa PKL (sedangkan tanggal pra-PKL tetap diperiksa)
            if ($kelas->sedangPklPada($tgl)) {
                continue;
            }

            $status = $this->statusTanggal($tgl, $semester);
            if ($status['pekan'] === 'libur') {
                continue;
            }

            $kunci = $status['pekan'].'-'.$tgl->dayOfWeekIso;
            $slotHariIni = $jadwalSemua->get($kunci, collect());
            $agendaHariIni = $agendaTerisi->get($tgl->toDateString(), collect());

            foreach ($slotHariIni as $jadwal) {
                $sudahAda = $agendaHariIni->contains(function (AgendaKelas $a) use ($jadwal) {
                    if ($a->jadwal_id === $jadwal->id) {
                        return true;
                    }

                    // Cek tumpang tindih jam pelajaran jika diisi manual tanpa jadwal_id
                    return $a->jam_ke_mulai <= $jadwal->jam_ke_selesai
                        && $a->jam_ke_selesai >= $jadwal->jam_ke_mulai;
                });

                if (! $sudahAda) {
                    $kosong->push([
                        'tanggal' => $tgl->toDateString(),
                        'hari' => self::NAMA_HARI[$tgl->dayOfWeekIso] ?? '-',
                        'pekan' => $status['pekan'],
                        'jadwal_id' => $jadwal->id,
                        'jam_ke_mulai' => $jadwal->jam_ke_mulai,
                        'jam_ke_selesai' => $jadwal->jam_ke_selesai,
                        'mata_pelajaran' => $jadwal->mataPelajaran?->nama ?? '-',
                        'guru' => $jadwal->guru?->nama ?? '-',
                        'guru_id' => $jadwal->guru_id,
                    ]);
                }
            }
        }

        return $kosong;
    }

    /**
     * Evaluasi seluruh pertemuan mengajar seorang guru dari awal pekan semester hingga `$sampai`,
     * menghitung nomor Pertemuan ke-N per (kelas, mata_pelajaran) serta mengembalikan daftar tunggakan
     * sejak `$mulaiTagihan` (termasuk pekan kemarin dan pekan-pekan sebelumnya yang terlewat).
     *
     * @return array{
     *     tunggakan: Collection<int, array<string, mixed>>,
     *     total_terjadwal: int,
     *     sudah_diisi: int,
     *     jumlah_kelas: int,
     *     pertemuan_map: array<string, int>
     * }
     */
    public function evaluasiPertemuanGuru(
        Guru $guru,
        CarbonInterface $mulaiTagihan,
        CarbonInterface $sampai,
        ?Semester $semester = null,
    ): array {
        $semester ??= Semester::aktif();
        if (! $semester) {
            return [
                'tunggakan' => collect(),
                'total_terjadwal' => 0,
                'sudah_diisi' => 0,
                'jumlah_kelas' => 0,
                'pertemuan_map' => [],
            ];
        }

        $jadwalSemua = Jadwal::query()
            ->where('semester_id', $semester->id)
            ->where('guru_id', $guru->id)
            ->with(['kelas', 'mataPelajaran'])
            ->orderBy('jam_ke_mulai')
            ->get()
            ->reject(fn (Jadwal $j) => $j->mataPelajaran?->adalahPkl() ?? false);

        if ($jadwalSemua->isEmpty()) {
            return [
                'tunggakan' => collect(),
                'total_terjadwal' => 0,
                'sudah_diisi' => 0,
                'jumlah_kelas' => 0,
                'pertemuan_map' => [],
            ];
        }

        $jumlahKelas = $jadwalSemua->pluck('kelas_id')->unique()->count();
        $jadwalPerPekanHari = $jadwalSemua->groupBy(fn (Jadwal $j) => $j->pekan.'-'.$j->hari);

        $awalHitungPertemuan = ($semester->tanggal_mulai_pekan ?? $semester->tanggal_mulai)->copy()->startOfDay();
        if ($mulaiTagihan->lt($awalHitungPertemuan)) {
            $awalHitungPertemuan = Carbon::parse($mulaiTagihan)->startOfDay();
        }
        $batasAkhir = Carbon::parse($sampai)->startOfDay();
        $batasTagihan = Carbon::parse($mulaiTagihan)->startOfDay();

        if ($batasAkhir->lt($awalHitungPertemuan)) {
            return [
                'tunggakan' => collect(),
                'total_terjadwal' => 0,
                'sudah_diisi' => 0,
                'jumlah_kelas' => $jumlahKelas,
                'pertemuan_map' => [],
            ];
        }

        $kalenderKhusus = $semester->kalenderKhusus()->get();
        $agendaGuru = AgendaKelas::query()
            ->where('guru_id', $guru->id)
            ->whereBetween('tanggal', [$awalHitungPertemuan->toDateString(), $batasAkhir->toDateString()])
            ->get()
            ->groupBy(fn (AgendaKelas $a) => $a->tanggal->toDateString());

        $awalMingguIni = $batasAkhir->copy()->startOfWeek(CarbonInterface::MONDAY);
        $counterPertemuan = [];
        $pertemuanMap = [];
        $tunggakan = collect();
        $totalTerjadwal = 0;
        $sudahDiisi = 0;

        foreach (CarbonPeriod::create($awalHitungPertemuan, $batasAkhir) as $tgl) {
            if ($tgl->dayOfWeekIso >= 6) {
                continue;
            }

            $khusus = $kalenderKhusus->first(
                fn (KalenderKhusus $k) => $k->tanggal_mulai->startOfDay()->lte($tgl)
                    && $k->tanggal_selesai->startOfDay()->gte($tgl),
            );

            if ($khusus) {
                if ($khusus->jenis === 'libur') {
                    continue;
                }
                $pekan = $khusus->jenis === 'pekan_genap' ? 'genap' : 'ganjil';
            } else {
                $awalPekan = $semester->tanggal_mulai_pekan->copy()->startOfWeek(CarbonInterface::MONDAY);
                $mingguTanggal = $tgl->copy()->startOfWeek(CarbonInterface::MONDAY);
                $selisihMinggu = (int) $awalPekan->diffInWeeks($mingguTanggal, false);
                $pekan = (abs($selisihMinggu) % 2 === 0) ? 'ganjil' : 'genap';
            }

            $slotHari = $jadwalPerPekanHari->get($pekan.'-'.$tgl->dayOfWeekIso, collect());
            if ($slotHari->isEmpty()) {
                continue;
            }

            $tglStr = $tgl->toDateString();
            $agendaHari = $agendaGuru->get($tglStr, collect());

            foreach ($slotHari as $j) {
                if ($j->kelas?->sedangPklPada($tgl)) {
                    continue;
                }

                $kunciPertemuan = $j->kelas_id.'-'.$j->mata_pelajaran_id;
                $counterPertemuan[$kunciPertemuan] = ($counterPertemuan[$kunciPertemuan] ?? 0) + 1;
                $pertemuanKe = $counterPertemuan[$kunciPertemuan];
                $pertemuanMap[$tglStr.'|'.$j->id] = $pertemuanKe;

                if ($tgl->lt($batasTagihan)) {
                    continue;
                }

                $totalTerjadwal++;

                /** @var AgendaKelas|null $existing */
                $existing = $agendaHari->first(function (AgendaKelas $a) use ($j) {
                    return $a->jadwal_id === $j->id
                        || ($a->kelas_id === $j->kelas_id
                            && $a->jam_ke_mulai <= $j->jam_ke_selesai
                            && $a->jam_ke_selesai >= $j->jam_ke_mulai);
                });

                $terisiMateri = $existing !== null && ($existing->pokok_bahasan !== null || $existing->diparaf_pada !== null);

                if ($terisiMateri) {
                    $sudahDiisi++;
                } else {
                    $adalahHariIni = $tgl->isSameDay($batasAkhir);
                    $adalahMingguIni = $tgl->gte($awalMingguIni);
                    $tunggakan->push([
                        'jadwal_id' => $j->id,
                        'kelas_id' => $j->kelas_id,
                        'kelas' => $j->kelas?->nama ?? '-',
                        'mata_pelajaran_id' => $j->mata_pelajaran_id,
                        'mata_pelajaran' => $j->mataPelajaran?->nama ?? '-',
                        'ruang' => $j->ruang,
                        'tanggal' => $tglStr,
                        'tanggal_label' => $adalahHariIni ? 'Hari ini' : $tgl->translatedFormat('l, d M Y'),
                        'hari_singkat' => $adalahHariIni ? 'Hari ini' : $tgl->translatedFormat('l, d M'),
                        'pekan' => $pekan,
                        'jam_ke_mulai' => $j->jam_ke_mulai,
                        'jam_ke_selesai' => $j->jam_ke_selesai,
                        'pertemuan_ke' => $pertemuanKe,
                        'adalah_hari_ini' => $adalahHariIni,
                        'adalah_pekan_lalu' => ! $adalahMingguIni,
                        'ditandai_wali' => $existing !== null,
                        'status_saat_ini' => $existing?->status,
                    ]);
                }
            }
        }

        return [
            'tunggakan' => $tunggakan->reverse()->values(),
            'total_terjadwal' => $totalTerjadwal,
            'sudah_diisi' => $sudahDiisi,
            'jumlah_kelas' => $jumlahKelas,
            'pertemuan_map' => $pertemuanMap,
        ];
    }
}
