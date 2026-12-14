<?php

namespace App\Http\Controllers;

use App\Concerns\PencarianSemuaKolom;
use App\Enums\Peran;
use App\Models\AgendaKelas;
use App\Models\Guru;
use App\Models\Jadwal;
use App\Models\Kelas;
use App\Models\MataPelajaran;
use App\Models\PengaturanSistem;
use App\Models\Semester;
use App\Services\KalenderPekanService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AgendaKelasController extends Controller
{
    use PencarianSemuaKolom;

    public function __construct(private readonly KalenderPekanService $kalender) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $user->loadMissing(['guru', 'siswa']);

        $tanggalStr = $request->string('tanggal')->toString() ?: now()->toDateString();
        $tanggal = Carbon::parse($tanggalStr);
        $semester = Semester::untukTanggal($tanggal) ?? Semester::aktif();
        $statusTanggal = $this->kalender->statusTanggal($tanggal, $semester);

        $kelasSiswaId = $user->siswa?->keanggotaanAktif()?->kelas_id;

        // Untuk guru biasa (non-akses penuh): batasi daftar kelas & mapel HANYA pada kelas yang benar-benar diajar di jadwal!
        $kelasDiajarIds = null;
        $mapelDiajarIds = null;
        if (! $user->aksesPenuh() && $user->peran === Peran::Guru && $user->guru) {
            $kelasDiajarIds = Jadwal::query()
                ->when($semester, fn ($q) => $q->where('semester_id', $semester->id))
                ->where('guru_id', $user->guru->id)
                ->distinct()
                ->pluck('kelas_id')
                ->all();

            $mapelDiajarIds = Jadwal::query()
                ->when($semester, fn ($q) => $q->where('semester_id', $semester->id))
                ->where('guru_id', $user->guru->id)
                ->distinct()
                ->pluck('mata_pelajaran_id')
                ->all();
        }

        $daftarKelas = Kelas::query()
            ->when($kelasDiajarIds !== null, fn ($q) => $q->whereIn('id', $kelasDiajarIds))
            ->orderBy('nama')
            ->get(['id', 'nama', 'tingkat', 'wali_kelas_id']);

        // PENTING: Untuk guru (meskipun ia juga wali kelas), halaman ini MURNI untuk
        // aktivitas mengajarnya sendiri di semua kelas — tidak dikunci ke kelas perwalian!
        $kelasId = $user->peran === Peran::Siswa && $kelasSiswaId
            ? $kelasSiswaId
            : ($request->filled('kelas_id') ? $request->integer('kelas_id') : null);

        $cari = $request->string('cari')->toString();
        $jadwalTerpilihId = $request->filled('jadwal_id') ? $request->integer('jadwal_id') : null;

        // Evaluasi pertemuan guru (untuk label Pertemuan ke-N & daftar tunggungan pekan sebelumnya)
        $evaluasiGuru = null;
        if ($user->peran === Peran::Guru && $user->guru && $semester) {
            $mulaiTagihan = PengaturanSistem::tanggalMulaiTagihanAgenda($semester) ?? now()->copy()->startOfWeek();
            $evaluasiGuru = $this->kalender->evaluasiPertemuanGuru($user->guru, $mulaiTagihan, now(), $semester);
        }
        $pertemuanMap = $evaluasiGuru['pertemuan_map'] ?? [];

        $query = AgendaKelas::query()
            ->when($kelasId, fn ($q) => $q->where('kelas_id', $kelasId))
            ->when($request->filled('tanggal'), fn ($q) => $q->whereDate('tanggal', $tanggal->toDateString()))
            ->when($user->peran === Peran::Guru && $user->guru, fn ($q) => $q->where('guru_id', $user->guru->id))
            ->with([
                'kelas',
                'mataPelajaran',
                'guru.pengguna',
                'pengisi:id,nama',
                'pengubah:id,nama',
                'pemberiCatatan:id,nama',
            ])
            ->orderByDesc('tanggal')
            ->orderBy('jam_ke_mulai');

        $this->terapkanPencarian($query, $cari, [
            'program_diklat',
            'pokok_bahasan',
            'tugas',
            'status',
            'catatan',
            'catatan_wali_kelas',
            'kelas.nama',
            'mataPelajaran.nama',
            'guru.nama',
        ]);

        $daftarAgenda = $query->paginate(20)->withQueryString()->through(fn (AgendaKelas $a) => [
            'id' => $a->id,
            'tanggal' => $a->tanggal->toDateString(),
            'tanggal_label' => $a->tanggal->translatedFormat('l, d M Y'),
            'kelas_id' => $a->kelas_id,
            'kelas' => $a->kelas?->nama ?? '-',
            'jadwal_id' => $a->jadwal_id,
            'pertemuan_ke' => $a->jadwal_id ? ($pertemuanMap[$a->tanggal->toDateString().'|'.$a->jadwal_id] ?? null) : null,
            'mata_pelajaran_id' => $a->mata_pelajaran_id,
            'mata_pelajaran' => $a->mataPelajaran?->nama ?? '-',
            'guru_id' => $a->guru_id,
            'guru' => $a->guru?->nama ?? '-',
            'paraf_guru_url' => $a->diparaf_pada ? $a->guru?->pengguna?->url_tanda_tangan : null,
            'jam_ke_mulai' => $a->jam_ke_mulai,
            'jam_ke_selesai' => $a->jam_ke_selesai,
            'status' => $a->status,
            'program_diklat' => $a->program_diklat,
            'pokok_bahasan' => $a->pokok_bahasan,
            'jenis_tugas' => $a->jenis_tugas,
            'tugas' => $a->tugas,
            'diparaf_pada' => $a->diparaf_pada?->toDateTimeString(),
            'catatan' => $a->catatan,
            'catatan_wali_kelas' => $a->catatan_wali_kelas,
            'catatan_oleh_nama' => $a->pemberiCatatan?->nama,
            'catatan_pada_label' => $a->catatan_pada?->translatedFormat('d M Y H:i'),
            'diisi_oleh_nama' => $a->pengisi?->nama,
            'diubah_oleh_nama' => $a->pengubah?->nama,
            'diubah_pada_label' => $a->diubah_pada?->translatedFormat('d M Y H:i'),
            'riwayat_perubahan' => $a->riwayat_perubahan ?? [],
            // Hanya guru pemilik agenda atau akses penuh yang boleh mengedit/menghapus!
            'boleh_ubah' => Gate::forUser($user)->allows('ubah-agenda', $a),
        ]);

        // Slot jadwal pada tanggal terpilih:
        // Untuk Guru (termasuk Wali Kelas): HANYA slot jadwal mengajar miliknya sendiri di semua kelas!
        // Untuk Akses Penuh: slot sesuai filter kelas.
        $slotJadwal = collect();
        if ($semester && $statusTanggal['pekan'] !== 'libur' && $user->peran !== Peran::Siswa) {
            $qSlot = Jadwal::query()
                ->where('semester_id', $semester->id)
                ->where('hari', $tanggal->dayOfWeekIso)
                ->where('pekan', $statusTanggal['pekan'])
                ->when($kelasId, fn ($q) => $q->where('kelas_id', $kelasId))
                ->when(! $user->aksesPenuh() && $user->guru, fn ($q) => $q->where('guru_id', $user->guru->id))
                ->with(['kelas', 'mataPelajaran', 'guru'])
                ->orderBy('jam_ke_mulai');

            $agendaHariItu = AgendaKelas::query()
                ->whereDate('tanggal', $tanggal->toDateString())
                ->whereNotNull('jadwal_id')
                ->get()
                ->keyBy('jadwal_id');

            $tglStr = $tanggal->toDateString();
            $slotJadwal = $qSlot->get()
                ->reject(fn (Jadwal $j) => $j->kelas?->sedangPklPada($tanggal) ?? false)
                ->values()
                ->map(function (Jadwal $j) use ($agendaHariItu, $pertemuanMap, $tglStr) {
                /** @var AgendaKelas|null $existing */
                $existing = $agendaHariItu->get($j->id);
                $sudahIsiMateri = $existing !== null && ($existing->pokok_bahasan !== null || $existing->diparaf_pada !== null);

                return [
                    'id' => $j->id,
                    'kelas_id' => $j->kelas_id,
                    'kelas' => $j->kelas?->nama ?? '-',
                    'mata_pelajaran_id' => $j->mata_pelajaran_id,
                    'mata_pelajaran' => $j->mataPelajaran?->nama ?? '-',
                    'guru_id' => $j->guru_id,
                    'guru' => $j->guru?->nama ?? '-',
                    'jam_ke_mulai' => $j->jam_ke_mulai,
                    'jam_ke_selesai' => $j->jam_ke_selesai,
                    'pertemuan_ke' => $pertemuanMap[$tglStr.'|'.$j->id] ?? null,
                    'sudah_diisi' => $sudahIsiMateri,
                    'ditandai_wali' => $existing !== null && ! $sudahIsiMateri,
                    'status_saat_ini' => $existing?->status,
                ];
            });
        }

        $tunggunganSebelumnya = $evaluasiGuru
            ? $evaluasiGuru['tunggakan']
                ->reject(fn (array $t) => $t['adalah_hari_ini'])
                ->take(20)
                ->values()
            : collect();

        return Inertia::render('agenda/index', [
            'daftarAgenda' => $daftarAgenda,
            'slotJadwal' => $slotJadwal,
            'tunggunganSebelumnya' => $tunggunganSebelumnya,
            'jadwalTerpilihId' => $jadwalTerpilihId,
            'daftarKelas' => $user->peran === Peran::Siswa && $kelasSiswaId
                ? $daftarKelas->where('id', $kelasSiswaId)->values()
                : $daftarKelas,
            'daftarMapel' => MataPelajaran::query()
                ->when($mapelDiajarIds !== null, fn ($q) => $q->whereIn('id', $mapelDiajarIds))
                ->orderBy('nama')
                ->get(['id', 'kode', 'nama']),
            // Hanya akses penuh yang boleh memilih guru pengampu secara manual (untuk audit/perbaikan)
            'daftarGuru' => $user->aksesPenuh()
                ? Guru::query()->orderBy('nama')->get(['id', 'kode_guru', 'nama'])
                : [],
            'statusTanggal' => [
                'tanggal' => $tanggal->toDateString(),
                'label' => $tanggal->translatedFormat('l, d F Y'),
                'pekan' => $statusTanggal['pekan'],
                'keterangan' => $statusTanggal['keterangan'],
            ],
            'bolehInput' => Gate::allows('input-agenda'),
            'aksesPenuh' => $user->aksesPenuh(),
            'filter' => [
                'kelas_id' => $kelasId,
                'tanggal' => $request->string('tanggal')->toString(),
                'cari' => $cari,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('input-agenda');
        $user = $request->user();
        $user->loadMissing('guru');

        $data = $request->validate([
            'kelas_id' => ['required', 'exists:kelas,id'],
            'jadwal_id' => ['nullable', 'exists:jadwal,id'],
            'mata_pelajaran_id' => ['required', 'exists:mata_pelajaran,id'],
            'guru_id' => ['nullable', 'exists:guru,id'],
            'tanggal' => ['required', 'date'],
            'jam_ke_mulai' => ['required', 'integer', 'between:1,12'],
            'jam_ke_selesai' => ['required', 'integer', 'gte:jam_ke_mulai', 'lte:12'],
            'status' => ['required', 'in:terisi,tugas_mandiri,guru_tidak_hadir,kegiatan_sekolah'],
            'program_diklat' => ['nullable', 'string', 'max:255'],
            'pokok_bahasan' => ['required_if:status,terisi,tugas_mandiri', 'nullable', 'string'],
            'jenis_tugas' => ['nullable', 'in:individu,kelompok'],
            'tugas' => ['nullable', 'string'],
            'paraf_otomatis' => ['boolean'],
            'catatan' => ['nullable', 'string'],
        ]);

        // Jika terkait slot jadwal: pastikan HANYA guru pengampu jadwal tsb (atau akses penuh) yang mengisi!
        $jadwal = ! empty($data['jadwal_id']) ? Jadwal::findOrFail($data['jadwal_id']) : null;
        if ($jadwal) {
            Gate::authorize('isi-slot-jadwal', $jadwal);
            $guruId = $jadwal->guru_id ?? $user->guru?->id;
            $kelasId = $jadwal->kelas_id;
            $mapelId = $jadwal->mata_pelajaran_id;
        } else {
            // Input manual tanpa slot: guru selalu terkunci ke dirinya sendiri DAN wajib benar-benar mengajar di kelas tsb!
            $kelasId = (int) $data['kelas_id'];
            $mapelId = (int) $data['mata_pelajaran_id'];

            if (! $user->aksesPenuh()) {
                abort_if($user->guru === null, 403);
                $guruId = $user->guru->id;

                $semesterTanggal = Semester::untukTanggal(Carbon::parse($data['tanggal'])) ?? Semester::aktif();
                $mengajarDiKelas = Jadwal::query()
                    ->when($semesterTanggal, fn ($q) => $q->where('semester_id', $semesterTanggal->id))
                    ->where('guru_id', $guruId)
                    ->where('kelas_id', $kelasId)
                    ->exists();

                abort_unless(
                    $mengajarDiKelas,
                    403,
                    'Anda tidak dapat mengisi agenda pada kelas yang tidak Anda ajar.',
                );
            } else {
                $guruId = $data['guru_id'] ?? $user->guru?->id;
            }
        }

        $parafPada = ($data['paraf_otomatis'] ?? true) ? now() : null;

        // Jika slot pada tanggal tsb sebelumnya sudah ditandai kosong oleh wali kelas,
        // perbarui baris yang sama agar tidak bentrok/duplikat dan rekam jejak auditnya.
        $existing = $jadwal
            ? AgendaKelas::where('jadwal_id', $jadwal->id)->whereDate('tanggal', $data['tanggal'])->first()
            : null;

        if ($existing) {
            $aksi = $user->aksesPenuh() && ($user->guru?->id !== $guruId)
                ? 'Materi diisi/diperbaiki oleh '.$user->peran->label()
                : 'Materi dilengkapi oleh guru pengampu';

            $existing->update([
                'mata_pelajaran_id' => $mapelId,
                'guru_id' => $guruId,
                'jam_ke_mulai' => $data['jam_ke_mulai'],
                'jam_ke_selesai' => $data['jam_ke_selesai'],
                'status' => $data['status'],
                'program_diklat' => $data['program_diklat'] ?? null,
                'pokok_bahasan' => $data['pokok_bahasan'] ?? null,
                'jenis_tugas' => $data['jenis_tugas'] ?? null,
                'tugas' => $data['tugas'] ?? null,
                'diparaf_pada' => $parafPada ?? $existing->diparaf_pada,
                'catatan' => $data['catatan'] ?? $existing->catatan,
                'diubah_oleh' => $user->id,
                'diubah_pada' => now(),
                'riwayat_perubahan' => $existing->tambahRiwayat($user, $aksi),
            ]);
        } else {
            $agenda = new AgendaKelas([
                'kelas_id' => $kelasId,
                'jadwal_id' => $jadwal?->id,
                'mata_pelajaran_id' => $mapelId,
                'guru_id' => $guruId,
                'tanggal' => $data['tanggal'],
                'jam_ke_mulai' => $data['jam_ke_mulai'],
                'jam_ke_selesai' => $data['jam_ke_selesai'],
                'status' => $data['status'],
                'program_diklat' => $data['program_diklat'] ?? null,
                'pokok_bahasan' => $data['pokok_bahasan'] ?? null,
                'jenis_tugas' => $data['jenis_tugas'] ?? null,
                'tugas' => $data['tugas'] ?? null,
                'diparaf_pada' => $parafPada,
                'catatan' => $data['catatan'] ?? null,
                'diisi_oleh' => $user->id,
            ]);
            $aksiAwal = $user->aksesPenuh() && ($user->guru?->id !== $guruId)
                ? 'Dibuat oleh '.$user->peran->label().' (akses penuh)'
                : 'Diisi oleh guru pengampu';
            $agenda->riwayat_perubahan = $agenda->tambahRiwayat($user, $aksiAwal);
            $agenda->save();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Agenda mengajar berhasil disimpan.']);

        return back();
    }

    public function update(Request $request, AgendaKelas $agendaKelas): RedirectResponse
    {
        Gate::authorize('ubah-agenda', $agendaKelas);
        $user = $request->user();

        $data = $request->validate([
            'jam_ke_mulai' => ['required', 'integer', 'between:1,12'],
            'jam_ke_selesai' => ['required', 'integer', 'gte:jam_ke_mulai', 'lte:12'],
            'status' => ['required', 'in:terisi,tugas_mandiri,guru_tidak_hadir,kegiatan_sekolah'],
            'program_diklat' => ['nullable', 'string', 'max:255'],
            'pokok_bahasan' => ['nullable', 'string'],
            'jenis_tugas' => ['nullable', 'in:individu,kelompok'],
            'tugas' => ['nullable', 'string'],
            'catatan' => ['nullable', 'string'],
        ]);

        $aksi = $user->aksesPenuh() && ($user->guru?->id !== $agendaKelas->guru_id)
            ? 'Diubah oleh '.$user->peran->label().' (audit/perbaikan)'
            : 'Diperbarui oleh guru pengampu';

        $agendaKelas->update([
            ...$data,
            'diubah_oleh' => $user->id,
            'diubah_pada' => now(),
            'riwayat_perubahan' => $agendaKelas->tambahRiwayat($user, $aksi),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Agenda mengajar berhasil diperbarui.']);

        return back();
    }

    public function destroy(AgendaKelas $agendaKelas): RedirectResponse
    {
        Gate::authorize('ubah-agenda', $agendaKelas);

        $agendaKelas->delete();
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Agenda mengajar berhasil dihapus.']);

        return back();
    }
}
