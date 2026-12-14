<?php

use App\Models\AbsensiHarian;
use App\Models\AgendaKelas;
use App\Models\Jadwal;
use App\Models\Kelas;
use App\Models\MataPelajaran;
use App\Models\Semester;
use App\Models\User;
use App\Services\KalenderPekanService;
use Carbon\Carbon;
use Database\Seeders\DatabaseSeeder;

beforeEach(function () {
    $this->seed(DatabaseSeeder::class);
});

test('perhitungan pekan ganjil dan genap otomatis sesuai tanggal mulai pekan semester', function () {
    $semester = Semester::aktif();
    $service = app(KalenderPekanService::class);

    // 2026-09-07 adalah Senin minggu ke-1 (pekan ganjil), sehingga 2026-09-14 genap & 2026-12-08 (sekarang) genap
    expect($service->statusTanggal(Carbon::parse('2026-09-07'), $semester)['pekan'])->toBe('ganjil');
    expect($service->statusTanggal(Carbon::parse('2026-09-14'), $semester)['pekan'])->toBe('genap');
    expect($service->statusTanggal(Carbon::parse('2026-12-08'), $semester)['pekan'])->toBe('genap');
    expect($service->statusTanggal(Carbon::parse('2026-09-19'), $semester)['pekan'])->toBe('libur');
});

test('siswa tidak dapat mengakses direktori data guru dan data kelas', function () {
    $siswa = User::where('email', 'siswa.xiigim@smkn1kawali.sch.id')->firstOrFail();

    $this->actingAs($siswa)->get('/data-guru')->assertForbidden();
    $this->actingAs($siswa)->get('/data-kelas')->assertForbidden();
    $this->actingAs($siswa)->get('/aktivitas-login')->assertForbidden();
    $this->actingAs($siswa)->get('/jadwal-kelas')->assertOk();
    $this->actingAs($siswa)->get('/jadwal-guru')->assertOk();
    $this->actingAs($siswa)->get('/rekap')->assertOk();
});

test('hanya KM dan sekretaris (serta wali/admin) yang boleh menginput absensi siswa', function () {
    $kelas = Kelas::where('nama', 'XII GIM')->firstOrFail();
    $km = User::where('email', 'km.xiigim@smkn1kawali.sch.id')->firstOrFail();
    $siswaBiasa = User::where('email', 'siswa.xiigim@smkn1kawali.sch.id')->firstOrFail();
    $targetSiswaId = $kelas->anggota()->firstOrFail()->siswa_id;

    $this->actingAs($siswaBiasa)
        ->post('/absensi-siswa/ketidakhadiran', [
            'kelas_id' => $kelas->id,
            'tanggal' => '2026-10-15',
            'siswa_id' => $targetSiswaId,
            'status' => 'sakit',
        ])
        ->assertForbidden();

    $this->actingAs($km)
        ->post('/absensi-siswa/ketidakhadiran', [
            'kelas_id' => $kelas->id,
            'tanggal' => '2026-10-15',
            'siswa_id' => $targetSiswaId,
            'status' => 'sakit',
            'keterangan' => 'Demam',
        ])
        ->assertRedirect();

    expect(AbsensiHarian::where('kelas_id', $kelas->id)->whereDate('tanggal', '2026-10-15')->exists())->toBeTrue();
});

test('guru dapat mengisi agenda kelas dan pimpinan dapat mencetak PDF rekap', function () {
    $guru = User::where('email', 'guru@smkn1kawali.sch.id')->firstOrFail();
    $kepsek = User::where('email', 'kepsek@smkn1kawali.sch.id')->firstOrFail();
    $kelas = Kelas::where('nama', 'XII GIM')->firstOrFail();
    $mapel = MataPelajaran::where('kode', 'PPLG')->firstOrFail();

    $this->actingAs($guru)
        ->post('/agenda-kelas', [
            'kelas_id' => $kelas->id,
            'mata_pelajaran_id' => $mapel->id,
            'tanggal' => '2026-10-16',
            'jam_ke_mulai' => 2,
            'jam_ke_selesai' => 4,
            'status' => 'terisi',
            'program_diklat' => 'PPLG',
            'pokok_bahasan' => 'Pengujian API dan Database',
            'paraf_otomatis' => true,
        ])
        ->assertRedirect();

    expect(AgendaKelas::where('kelas_id', $kelas->id)->whereDate('tanggal', '2026-10-16')->exists())->toBeTrue();

    $this->actingAs($kepsek)->get('/pengaturan-akademik')->assertOk();
    $this->actingAs($kepsek)
        ->get("/rekap/cetak-pdf?kelas_id={$kelas->id}&rentang=bulanan&bulan=10&tahun=2026")
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');
});

test('wali kelas hanya memantau dan memberi status kosong atau catatan, tidak bisa mengedit materi guru lain, serta guru pengampu tetap wajib mengisi sendiri', function () {
    $wali = User::where('email', 'wali.xiigim@smkn1kawali.sch.id')->firstOrFail(); // Nono Suarno (wali XII GIM)
    $guruMapel = User::where('email', 'guru@smkn1kawali.sch.id')->firstOrFail();   // Yanto Supriyanto (mengajar di XII GIM hari Selasa ganjil)
    $admin = User::where('email', 'admin@smkn1kawali.sch.id')->firstOrFail();
    $kelas = Kelas::where('nama', 'XII GIM')->firstOrFail();

    // Slot Selasa pekan ganjil (2026-09-15) di XII GIM milik Yanto Supriyanto
    $jadwalYanto = Jadwal::where('kelas_id', $kelas->id)
        ->where('guru_id', $guruMapel->guru->id)
        ->where('hari', 2)
        ->where('pekan', 'ganjil')
        ->firstOrFail();

    // 1. Wali kelas TIDAK BISA mengisi materi atas nama guru lain di /agenda-kelas
    $this->actingAs($wali)
        ->post('/agenda-kelas', [
            'kelas_id' => $kelas->id,
            'jadwal_id' => $jadwalYanto->id,
            'mata_pelajaran_id' => $jadwalYanto->mata_pelajaran_id,
            'tanggal' => '2026-09-15',
            'jam_ke_mulai' => $jadwalYanto->jam_ke_mulai,
            'jam_ke_selesai' => $jadwalYanto->jam_ke_selesai,
            'status' => 'terisi',
            'pokok_bahasan' => 'Materi yang seharusnya tidak boleh diisi wali',
        ])
        ->assertForbidden();

    // 2. Guru biasa yang BUKAN wali kelas ditolak membuka /agenda-perwalian maupun /rekap (Rekap Wali Kelas)
    $this->actingAs($guruMapel)->get('/agenda-perwalian')->assertForbidden();
    $this->actingAs($guruMapel)->get('/rekap')->assertForbidden();
    $this->actingAs($guruMapel)->get("/rekap/cetak-pdf?kelas_id={$kelas->id}")->assertForbidden();

    // Sedangkan Wali Kelas XII GIM bisa membuka /rekap untuk kelasnya sendiri, tapi ditolak mencetak kelas lain
    $kelasLain = Kelas::where('nama', 'X RPL 1')->firstOrFail();
    $this->actingAs($wali)->get('/rekap')->assertOk();
    $this->actingAs($wali)->get("/rekap/cetak-pdf?kelas_id={$kelasLain->id}")->assertForbidden();

    // 3. Wali kelas membuka /agenda-perwalian dan menandai status jam kosong + keterangan saja
    $this->actingAs($wali)->get('/agenda-perwalian?tanggal=2026-09-15')->assertOk();
    $this->actingAs($wali)
        ->post('/agenda-perwalian/status-kosong', [
            'jadwal_id' => $jadwalYanto->id,
            'tanggal' => '2026-09-15',
            'status' => 'guru_tidak_hadir',
            'catatan' => 'Guru sedang rapat dinas luar',
        ])
        ->assertRedirect();

    $entri = AgendaKelas::where('jadwal_id', $jadwalYanto->id)->whereDate('tanggal', '2026-09-15')->firstOrFail();
    expect($entri->status)->toBe('guru_tidak_hadir')
        ->and($entri->pokok_bahasan)->toBeNull()
        ->and($entri->guru_id)->toBe($guruMapel->guru->id);

    // 4. Wali kelas juga bisa mengirim pengingat ke guru pengampu
    $this->actingAs($wali)
        ->post('/agenda-perwalian/ingatkan-guru', [
            'jadwal_id' => $jadwalYanto->id,
            'tanggal' => '2026-09-15',
        ])
        ->assertRedirect();
    expect($guruMapel->fresh()->unreadNotifications()->count())->toBe(1);

    // 5. Guru pengampu (Yanto) kemudian mengisi sendiri materinya (Tugas Mandiri) pada slot tsb tanpa bentrok/duplikat
    $this->actingAs($guruMapel)
        ->post('/agenda-kelas', [
            'kelas_id' => $kelas->id,
            'jadwal_id' => $jadwalYanto->id,
            'mata_pelajaran_id' => $jadwalYanto->mata_pelajaran_id,
            'tanggal' => '2026-09-15',
            'jam_ke_mulai' => $jadwalYanto->jam_ke_mulai,
            'jam_ke_selesai' => $jadwalYanto->jam_ke_selesai,
            'status' => 'tugas_mandiri',
            'pokok_bahasan' => 'Latihan mandiri pembuatan aset 3D',
            'paraf_otomatis' => true,
        ])
        ->assertRedirect();

    expect(AgendaKelas::where('jadwal_id', $jadwalYanto->id)->whereDate('tanggal', '2026-09-15')->count())->toBe(1);
    $entri->refresh();
    expect($entri->pokok_bahasan)->toBe('Latihan mandiri pembuatan aset 3D');

    // 6. Wali kelas TIDAK BISA mengedit atau menghapus materi yang sudah diisi Yanto!
    $this->actingAs($wali)
        ->put("/agenda-kelas/{$entri->id}", [
            'jam_ke_mulai' => $entri->jam_ke_mulai,
            'jam_ke_selesai' => $entri->jam_ke_selesai,
            'status' => 'terisi',
            'pokok_bahasan' => 'Coba ubah oleh wali kelas',
        ])
        ->assertForbidden();

    $this->actingAs($wali)->delete("/agenda-kelas/{$entri->id}")->assertForbidden();

    // 7. Namun wali kelas BISA memberikan catatan mentoring tanpa mengubah materi guru
    $this->actingAs($wali)
        ->post("/agenda-perwalian/{$entri->id}/catatan", [
            'catatan_wali_kelas' => 'Terima kasih Pak Yanto sudah melengkapi tugas mandiri siswa.',
        ])
        ->assertRedirect();

    $entri->refresh();
    expect($entri->catatan_wali_kelas)->toContain('Terima kasih Pak Yanto')
        ->and($entri->pokok_bahasan)->toBe('Latihan mandiri pembuatan aset 3D');

    // 8. Akses penuh (Admin) BOLEH memperbaiki agenda, dan tercatat siapa yang mengubah di riwayat_perubahan
    $this->actingAs($admin)
        ->put("/agenda-kelas/{$entri->id}", [
            'jam_ke_mulai' => $entri->jam_ke_mulai,
            'jam_ke_selesai' => $entri->jam_ke_selesai,
            'status' => 'tugas_mandiri',
            'pokok_bahasan' => 'Latihan mandiri pembuatan aset 3D (direvisi kalimatnya untuk audit)',
        ])
        ->assertRedirect();

    $entri->refresh();
    expect($entri->diubah_oleh)->toBe($admin->id)
        ->and(collect($entri->riwayat_perubahan)->last()['oleh_id'])->toBe($admin->id);
});

test('chatbot merespons dan menyimpan riwayat percakapan', function () {
    $guru = User::where('email', 'guru@smkn1kawali.sch.id')->firstOrFail();

    $this->actingAs($guru)
        ->postJson('/chatbot/kirim', ['isi' => 'Hari ini pekan apa?'])
        ->assertOk()
        ->assertJsonStructure(['pesan_pengguna', 'pesan_asisten']);
});

test('pemberitahuan otomatis menampilkan tanggungan bagi guru dan KM yang belum mengisi lalu hilang setelah diisi', function () {
    // Kunci waktu ke Selasa Pekan Ganjil (2026-09-08) saat Yanto Supriyanto punya jadwal di XII GIM & KM belum absen
    Carbon::setTestNow(Carbon::parse('2026-09-08 10:00:00'));

    $guru = User::where('email', 'guru@smkn1kawali.sch.id')->firstOrFail();
    $km = User::where('email', 'km.xiigim@smkn1kawali.sch.id')->firstOrFail();
    $siswaBiasa = User::where('email', 'siswa.xiigim@smkn1kawali.sch.id')->firstOrFail();
    $kelas = Kelas::where('nama', 'XII GIM')->firstOrFail();

    $pemberitahuan = app(\App\Services\PemberitahuanService::class);

    // 1. Guru punya tanggungan belum mengisi agenda mengajar
    $tanggunganGuru = $pemberitahuan->tanggunganBelumMengisi($guru);
    expect($tanggunganGuru->isNotEmpty())->toBeTrue()
        ->and($tanggunganGuru->first()['judul'])->toContain('Belum Mengisi Agenda');

    // 2. KM punya tanggungan belum input absensi, sedangkan siswa biasa TIDAK punya tanggungan
    expect($pemberitahuan->tanggunganBelumMengisi($km)->isNotEmpty())->toBeTrue();
    expect($pemberitahuan->tanggunganBelumMengisi($siswaBiasa)->isEmpty())->toBeTrue();

    // 3. Setelah KM mengisi status hadir hari Senin & Selasa, tanggungan KM hilang otomatis
    $this->actingAs($km)->post('/absensi-siswa/status-hari', ['kelas_id' => $kelas->id, 'tanggal' => '2026-09-07', 'libur' => false]);
    $this->actingAs($km)->post('/absensi-siswa/status-hari', ['kelas_id' => $kelas->id, 'tanggal' => '2026-09-08', 'libur' => false]);

    expect($pemberitahuan->tanggunganBelumMengisi($km->fresh())->isEmpty())->toBeTrue();

    Carbon::setTestNow();
});

test('kelas yang sedang PKL mempertahankan arsip pra-PKL namun otomatis berubah menjadi PKL dan bebas tagihan selama masa PKL', function () {
    $admin = User::where('email', 'admin@smkn1kawali.sch.id')->firstOrFail();
    $wali = User::where('email', 'wali.xiigim@smkn1kawali.sch.id')->firstOrFail();
    $guru = User::where('email', 'guru@smkn1kawali.sch.id')->firstOrFail();
    $km = User::where('email', 'km.xiigim@smkn1kawali.sch.id')->firstOrFail();
    $kelas = Kelas::where('nama', 'XII GIM')->firstOrFail();

    // Admin menyimpan URL Aplikasi PKL & mengatur masa PKL kelas XII GIM mulai 2026-11-02
    $this->actingAs($admin)
        ->post('/pengaturan-akademik/sistem', ['url_aplikasi_pkl' => 'https://pkl.smkn1kawali.sch.id'])
        ->assertRedirect();

    expect(\App\Models\PengaturanSistem::urlAplikasiPkl())->toBe('https://pkl.smkn1kawali.sch.id');

    $this->actingAs($admin)
        ->patch("/data-kelas/{$kelas->id}/toggle-pkl", [
            'sedang_pkl' => true,
            'tanggal_mulai_pkl' => '2026-11-02',
            'tanggal_selesai_pkl' => '2026-12-18',
        ])
        ->assertRedirect();

    $kelas->refresh();
    expect($kelas->sedang_pkl)->toBeTrue()
        ->and($kelas->sedangPklPada(Carbon::parse('2026-10-15')))->toBeFalse()
        ->and($kelas->sedangPklPada(Carbon::parse('2026-11-10')))->toBeTrue();

    // 1. Arsip bulan Oktober (sebelum PKL) TETAP bisa dicetak PDF oleh Wali Kelas!
    $this->actingAs($wali)
        ->get("/rekap/cetak-pdf?kelas_id={$kelas->id}&rentang=bulanan&bulan=10&tahun=2026")
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');

    // 2. Saat masuk masa PKL (Selasa Pekan Ganjil, 2026-11-17):
    Carbon::setTestNow(Carbon::parse('2026-11-17 10:00:00'));

    $kalender = app(KalenderPekanService::class);
    $pemberitahuan = app(\App\Services\PemberitahuanService::class);

    // 0 kolom agenda kosong di masa PKL, 0 tanggungan KM, Wali Kelas, maupun Guru selama masa PKL (2026-11-02 s.d. 2026-11-17)
    expect($kalender->deteksiAgendaKosong($kelas, Carbon::parse('2026-11-02'), Carbon::parse('2026-11-17'))->isEmpty())->toBeTrue();
    expect($pemberitahuan->tanggunganBelumMengisi($km->fresh())->isEmpty())->toBeTrue();
    expect($pemberitahuan->tanggunganBelumMengisi($wali->fresh())->filter(fn ($i) => str_contains($i['id'], 'wali'))->isEmpty())->toBeTrue();
    expect(
        $pemberitahuan->tanggunganBelumMengisi($guru->fresh())
            ->filter(fn ($i) => str_contains($i['judul'], 'XII GIM') && str_contains($i['id'], '2026-11-'))
            ->isEmpty(),
    )->toBeTrue();

    // Jadwal mapel asli di database TIDAK hilang, namun di Home otomatis tampil sebagai blok PKL
    expect(\App\Models\Jadwal::where('kelas_id', $kelas->id)->count())->toBeGreaterThan(0);
    $this->get("/?mode=kelas&kelas_id={$kelas->id}")->assertOk();
    $this->actingAs($guru)->get('/jadwal-guru')->assertOk();

    // Input absensi & cetak PDF pada bulan PKL (November) ditolak (422)
    $this->actingAs($km)
        ->post('/absensi-siswa/status-hari', ['kelas_id' => $kelas->id, 'tanggal' => '2026-11-17', 'libur' => false])
        ->assertStatus(422);

    $this->actingAs($wali)
        ->get("/rekap/cetak-pdf?kelas_id={$kelas->id}&rentang=bulanan&bulan=11&tahun=2026")
        ->assertStatus(422);

    Carbon::setTestNow();
});

test('tampilan awal publik aSc tanpa login tersinkronisasi untuk semua kelas, per kelas, per guru, dan per ruang', function () {
    $admin = User::where('email', 'admin@smkn1kawali.sch.id')->firstOrFail();
    $kelas = Kelas::where('nama', 'XII GIM')->firstOrFail();
    $mapel = MataPelajaran::where('kode', 'MTK')->firstOrFail();
    $guruWali = $kelas->waliKelas;

    // 1. Tamu tanpa login dapat membuka semua mode matriks aSc di Home (/)
    $this->get('/')->assertOk();
    $this->get('/?mode=harian&hari=1&pekan=genap')->assertOk();
    $this->get('/?mode=semua&pekan=genap')->assertOk();
    $this->get("/?mode=kelas&kelas_id={$kelas->id}&pekan=genap")->assertOk();
    $this->get("/?mode=guru&guru_id={$guruWali->id}&pekan=genap")->assertOk();

    // 2. Saat Admin menambah jadwal baru (beserta ruang) di /jadwal-kelas, data tersebut langsung berkorelasi di Home (/), /jadwal-kelas, dan /jadwal-guru
    $this->actingAs($admin)
        ->post('/jadwal-kelas', [
            'kelas_id' => $kelas->id,
            'mata_pelajaran_id' => $mapel->id,
            'guru_id' => $guruWali->id,
            'hari' => 4,
            'pekan' => 'genap',
            'jam_ke_mulai' => 5,
            'jam_ke_selesai' => 7,
            'ruang' => 'LAB GIM UTAMA',
        ])
        ->assertRedirect();

    expect(Jadwal::where('kelas_id', $kelas->id)->where('guru_id', $guruWali->id)->where('ruang', 'LAB GIM UTAMA')->exists())->toBeTrue();

    $this->get('/?mode=ruang&ruang=LAB+GIM+UTAMA&pekan=genap')->assertOk();
    $this->actingAs($admin)->get("/jadwal-kelas?kelas_id={$kelas->id}&pekan=genap")->assertOk();
    $this->actingAs($admin)->get("/jadwal-guru?guru_id={$guruWali->id}&pekan=genap")->assertOk();
});

test('aktivitas login tercatat otomatis untuk semua role dan halaman aktivitas login dapat diakses semua role kecuali siswa', function () {
    $developer = User::where('email', 'developer@smkn1kawali.sch.id')->firstOrFail();
    $admin = User::where('email', 'admin@smkn1kawali.sch.id')->firstOrFail();
    $pimpinan = User::where('email', 'kepsek@smkn1kawali.sch.id')->firstOrFail();
    $guru = User::where('email', 'guru@smkn1kawali.sch.id')->firstOrFail();
    $wali = User::where('email', 'wali.xiigim@smkn1kawali.sch.id')->firstOrFail();
    $km = User::where('email', 'km.xiigim@smkn1kawali.sch.id')->firstOrFail();
    $siswaBiasa = User::where('email', 'siswa.xiigim@smkn1kawali.sch.id')->firstOrFail();

    // 1. Percobaan login gagal tercatat dengan status 'gagal'
    $this->post('/login', [
        'email' => $guru->email,
        'password' => 'salah-password',
    ]);
    expect(\App\Models\AktivitasLogin::where('email', $guru->email)->where('status', 'gagal')->exists())->toBeTrue();

    // 2. Login berhasil & logout untuk Siswa maupun Guru tercatat lengkap beserta update terakhir_masuk
    $this->post('/login', [
        'email' => $km->email,
        'password' => 'password',
    ])->assertRedirect('/dashboard');
    expect(\App\Models\AktivitasLogin::where('pengguna_id', $km->id)->where('status', 'berhasil')->where('peran', 'siswa')->exists())->toBeTrue();
    expect($km->fresh()->terakhir_masuk)->not->toBeNull();

    // Siswa (termasuk KM & siswa biasa) DILARANG melihat halaman /aktivitas-login!
    $this->get('/aktivitas-login')->assertForbidden();
    $this->post('/logout');
    expect(\App\Models\AktivitasLogin::where('pengguna_id', $km->id)->where('status', 'keluar')->exists())->toBeTrue();

    $this->actingAs($siswaBiasa)->get('/aktivitas-login')->assertForbidden();

    // 3. Semua role non-siswa (Developer, Admin, Pimpinan, Guru biasa, & Guru Wali Kelas) BISA membuka /aktivitas-login
    foreach ([$developer, $admin, $pimpinan, $guru, $wali] as $penggunaNonSiswa) {
        $this->actingAs($penggunaNonSiswa)->get('/aktivitas-login')->assertOk();
        $this->actingAs($penggunaNonSiswa)->get('/aktivitas-login?peran=siswa&status=berhasil')->assertOk();
    }
});

test('guru tidak bisa mengisi agenda kelas pada kelas yang tidak diajar oleh guru tersebut', function () {
    $guru = User::where('email', 'guru@smkn1kawali.sch.id')->firstOrFail(); // Yanto tidak mengajar di X GIM 1
    $kelasTidakDiajar = Kelas::where('nama', 'X GIM 1')->firstOrFail();
    $mapel = MataPelajaran::where('kode', 'PPLG')->firstOrFail();

    $this->actingAs($guru)
        ->post('/agenda-kelas', [
            'kelas_id' => $kelasTidakDiajar->id,
            'mata_pelajaran_id' => $mapel->id,
            'tanggal' => '2026-10-16',
            'jam_ke_mulai' => 2,
            'jam_ke_selesai' => 4,
            'status' => 'terisi',
            'pokok_bahasan' => 'Seharusnya ditolak karena guru tidak mengajar di X GIM 1',
            'paraf_otomatis' => true,
        ])
        ->assertForbidden();

    expect(AgendaKelas::where('kelas_id', $kelasTidakDiajar->id)->exists())->toBeFalse();
});

test('pemberitahuan guru tetap menagih pertemuan pekan kemarin yang belum diisi beserta nomor pertemuan ke-N', function () {
    $admin = User::where('email', 'admin@smkn1kawali.sch.id')->firstOrFail();
    $guru = User::where('email', 'guru@smkn1kawali.sch.id')->firstOrFail(); // Yanto Supriyanto (mengajar XII GIM Selasa Pekan Ganjil)
    $kelas = Kelas::where('nama', 'XII GIM')->firstOrFail();

    $jadwalSelasaGanjil = Jadwal::where('kelas_id', $kelas->id)
        ->where('guru_id', $guru->guru->id)
        ->where('hari', 2)
        ->where('pekan', 'ganjil')
        ->firstOrFail();

    // Atur tanggal mulai hitung tagihan agenda per 2026-09-07 (Senin Pekan Ganjil)
    $this->actingAs($admin)
        ->post('/pengaturan-akademik/sistem', ['tanggal_mulai_tagihan_agenda' => '2026-09-07'])
        ->assertRedirect();

    // Uji pada Selasa pekan berikutnya (2026-09-15, Pekan Genap):
    // Slot Selasa pekan kemarin (2026-09-08, Pekan Ganjil) belum diisi -> harus tetap muncul di notifikasi & dashboard!
    Carbon::setTestNow(Carbon::parse('2026-09-15 10:00:00'));

    $pemberitahuan = app(\App\Services\PemberitahuanService::class);
    $tanggungan = $pemberitahuan->tanggunganBelumMengisi($guru);
    $itemPekanLalu = $tanggungan->firstWhere('id', "wajib-guru-{$jadwalSelasaGanjil->id}-2026-09-08");

    expect($itemPekanLalu)->not->toBeNull()
        ->and($itemPekanLalu['judul'])->toContain('Pertemuan ke-1')
        ->and($itemPekanLalu['pesan'])->toContain('Pekan Sebelumnya');

    // Beranda & Halaman Agenda Mengajar guru dengan parameter slot langsung terbuka normal
    $this->actingAs($guru)->get('/dashboard')->assertOk();
    $this->actingAs($guru)
        ->get("/agenda-kelas?kelas_id={$kelas->id}&tanggal=2026-09-08&jadwal_id={$jadwalSelasaGanjil->id}")
        ->assertOk();

    // Setelah guru melengkapi materi pekan kemarin, tagihan tersebut otomatis hilang!
    $this->actingAs($guru)
        ->post('/agenda-kelas', [
            'kelas_id' => $kelas->id,
            'jadwal_id' => $jadwalSelasaGanjil->id,
            'mata_pelajaran_id' => $jadwalSelasaGanjil->mata_pelajaran_id,
            'tanggal' => '2026-09-08',
            'jam_ke_mulai' => $jadwalSelasaGanjil->jam_ke_mulai,
            'jam_ke_selesai' => $jadwalSelasaGanjil->jam_ke_selesai,
            'status' => 'terisi',
            'pokok_bahasan' => 'Materi pertemuan ke-1 pekan kemarin dilengkapi',
            'paraf_otomatis' => true,
        ])
        ->assertRedirect();

    $tanggunganSetelahIsi = $pemberitahuan->tanggunganBelumMengisi($guru->fresh());
    expect($tanggunganSetelahIsi->firstWhere('id', "wajib-guru-{$jadwalSelasaGanjil->id}-2026-09-08"))->toBeNull();

    Carbon::setTestNow();
});
