import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Printer, Search } from 'lucide-react';
import { useState } from 'react';
import { KartuStatusPkl } from '@/components/kartu-status-pkl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = {
    daftarKelas: Array<{ id: number; nama: string; sedang_pkl?: boolean }>;
    rekap: {
        kelas: { id: number; nama: string; sedang_pkl?: boolean; wali_kelas: string | null; nip_wali: string | null; ttd_wali_url: string | null };
        periode: { mulai: string; selesai: string; label: string };
        ringkasan: {
            jumlah_siswa: number;
            total_sakit: number;
            total_izin: number;
            total_alfa: number;
            total_agenda_terisi: number;
            total_jam_terisi: number;
            total_agenda_kosong: number;
            hari_absensi_tercatat: number;
        };
        rekap_siswa: Array<{ nomor_urut: number | null; siswa_id: number; nis: string; nama: string; sakit: number; izin: number; alfa: number; total_tidak_hadir: number }>;
        analisis_mapel: Array<{ mata_pelajaran_id: number; mata_pelajaran: string; jumlah_pertemuan: number; jam_terisi: number; jam_tidak_hadir: number; total_jam: number }>;
        agenda_kosong: Array<{ tanggal: string; hari: string; pekan: string; jam_ke_mulai: number; jam_ke_selesai: number; mata_pelajaran: string; guru: string }>;
        pemeriksaan: Array<{ jenis: string; pemeriksa: string | null; diperiksa_pada: string | null; catatan: string | null }>;
    } | null;
    pengingat: { pengingat_bulanan: boolean; pengingat_triwulan: boolean; pesan_bulanan: string | null; pesan_triwulan: string | null };
    bolehPeriksa: boolean;
    filter: { kelas_id: number | null; rentang: 'bulanan' | 'triwulan'; bulan: number; tahun: number; analisis: string; cari: string };
};

const BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function RekapWaliKelasPage({ daftarKelas, rekap, pengingat, bolehPeriksa, filter }: Props) {
    const [cari, setCari] = useState(filter.cari);

    const terapkan = (patch: Record<string, string | number>) => {
        router.get(
            '/rekap',
            {
                kelas_id: filter.kelas_id ?? '',
                rentang: filter.rentang,
                bulan: filter.bulan,
                tahun: filter.tahun,
                analisis: filter.analisis,
                cari,
                ...patch,
            },
            { preserveState: true, replace: true },
        );
    };

    const tandaiPeriksa = () => {
        if (!rekap) return;
        router.post('/rekap/periksa', {
            kelas_id: rekap.kelas.id,
            jenis: filter.rentang,
            periode_mulai: rekap.periode.mulai,
            periode_selesai: rekap.periode.selesai,
        });
    };

    const urlCetak = rekap
        ? `/rekap/cetak-pdf?kelas_id=${rekap.kelas.id}&rentang=${filter.rentang}&bulan=${filter.bulan}&tahun=${filter.tahun}`
        : '#';

    return (
        <>
            <Head title="Rekap Wali Kelas" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="page-title">Rekap Wali Kelas & Audit Pengawas</h1>
                        <p className="text-sm text-muted-foreground">
                            Sinkronisasi agenda kelas & absensi harian (rekap 1 bulan dan 3 bulan)
                        </p>
                    </div>
                    {rekap && bolehPeriksa && (
                        <div className="flex flex-wrap gap-2">
                            <Button variant="outline" onClick={tandaiPeriksa}>
                                <CheckCircle2 className="mr-1.5 h-4 w-4" /> Tandai Diperiksa
                            </Button>
                            <Button asChild>
                                <a href={urlCetak} target="_blank" rel="noreferrer">
                                    <Printer className="mr-1.5 h-4 w-4" /> Cetak PDF ({filter.rentang === 'triwulan' ? '3 Bulan' : '1 Bulan'})
                                </a>
                            </Button>
                        </div>
                    )}
                </div>

                {/* Peringatan Pengingat / Kolom Kosong */}
                {(pengingat.pesan_bulanan || pengingat.pesan_triwulan || (rekap && rekap.ringkasan.total_agenda_kosong > 0)) && (
                    <div className="space-y-2">
                        {rekap && rekap.ringkasan.total_agenda_kosong > 0 && (
                            <div className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                <span>
                                    Perhatian Audit: Terdapat <strong>{rekap.ringkasan.total_agenda_kosong} kolom agenda kosong</strong> pada periode {rekap.periode.label} yang wajib dilengkapi.
                                </span>
                            </div>
                        )}
                        {pengingat.pesan_bulanan && (
                            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                                {pengingat.pesan_bulanan}
                            </div>
                        )}
                        {pengingat.pesan_triwulan && (
                            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                                {pengingat.pesan_triwulan}
                            </div>
                        )}
                    </div>
                )}

                {/* Filter & Dropdown Analisis */}
                <Card>
                    <CardContent className="flex flex-wrap items-end gap-3 pt-6">
                        <div className="min-w-[160px]">
                            <Label>Kelas</Label>
                            <select
                                className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={filter.kelas_id ?? ''}
                                onChange={(e) => terapkan({ kelas_id: e.target.value })}
                            >
                                {daftarKelas.map((k) => (
                                    <option key={k.id} value={k.id}>
                                        {k.nama}{k.sedang_pkl ? ' (Sedang PKL)' : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <Label>Periode</Label>
                            <select
                                className="mt-1 flex h-9 rounded-md border bg-background px-3 text-sm"
                                value={filter.rentang}
                                onChange={(e) => terapkan({ rentang: e.target.value })}
                            >
                                <option value="bulanan">1 Bulan (Bulanan)</option>
                                <option value="triwulan">3 Bulan (Audit Pengawas)</option>
                            </select>
                        </div>
                        <div>
                            <Label>Bulan</Label>
                            <select
                                className="mt-1 flex h-9 rounded-md border bg-background px-3 text-sm"
                                value={filter.bulan}
                                onChange={(e) => terapkan({ bulan: Number(e.target.value) })}
                            >
                                {BULAN.map((b, i) => (
                                    <option key={i} value={i + 1}>{b}</option>
                                ))}
                            </select>
                        </div>
                        <div className="w-24">
                            <Label>Tahun</Label>
                            <Input
                                type="number"
                                className="mt-1"
                                value={filter.tahun}
                                onChange={(e) => terapkan({ tahun: Number(e.target.value) })}
                            />
                        </div>
                        <div className="min-w-[200px]">
                            <Label>Tampilan Analisis</Label>
                            <select
                                className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={filter.analisis}
                                onChange={(e) => terapkan({ analisis: e.target.value })}
                            >
                                <option value="ringkasan">Semua (Ringkasan Lengkap)</option>
                                <option value="absensi">Analisis Absensi Siswa</option>
                                <option value="agenda">Analisis Agenda Mata Pelajaran</option>
                                <option value="kosong">Daftar Kolom Kosong Wajib Diisi</option>
                            </select>
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                terapkan({ cari });
                            }}
                            className="flex flex-1 min-w-[180px] gap-2"
                        >
                            <Input
                                value={cari}
                                onChange={(e) => setCari(e.target.value)}
                                placeholder="Cari siswa, mapel, guru..."
                            />
                            <Button type="submit" variant="secondary">
                                <Search className="h-4 w-4" />
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {rekap && rekap.kelas.sedang_pkl && (
                    <KartuStatusPkl namaKelas={rekap.kelas.nama} waliKelas={rekap.kelas.wali_kelas} />
                )}

                {rekap && !rekap.kelas.sedang_pkl && (
                    <>
                        {/* Kartu Ringkasan */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>Ketidakhadiran ({rekap.periode.label})</CardDescription>
                                    <CardTitle className="text-xl">
                                        S: {rekap.ringkasan.total_sakit} • I: {rekap.ringkasan.total_izin} • A: {rekap.ringkasan.total_alfa}
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>Agenda Terisi</CardDescription>
                                    <CardTitle className="text-xl">
                                        {rekap.ringkasan.total_agenda_terisi} entri ({rekap.ringkasan.total_jam_terisi} JP)
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>Kolom Agenda Kosong</CardDescription>
                                    <CardTitle className={`text-xl ${rekap.ringkasan.total_agenda_kosong > 0 ? 'text-destructive' : 'text-emerald-600'}`}>
                                        {rekap.ringkasan.total_agenda_kosong} slot
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>Wali Kelas & TTD Digital</CardDescription>
                                    <CardTitle className="text-sm font-semibold">
                                        {rekap.kelas.wali_kelas ?? 'Belum ditentukan'}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="pt-0">
                                    {rekap.kelas.ttd_wali_url ? (
                                        <img src={rekap.kelas.ttd_wali_url} alt="TTD Wali" className="max-h-10 object-contain" />
                                    ) : (
                                        <span className="text-xs text-muted-foreground">Unggah TTD di Pengaturan Profil</span>
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        {/* Analisis Absensi Siswa */}
                        {(filter.analisis === 'ringkasan' || filter.analisis === 'absensi') && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Rekap Absensi Siswa — {rekap.kelas.nama}</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0 overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead className="border-b bg-muted/50 text-left">
                                            <tr>
                                                <th className="p-3">No</th>
                                                <th className="p-3">NIS</th>
                                                <th className="p-3">Nama Siswa</th>
                                                <th className="p-3 text-center">Sakit</th>
                                                <th className="p-3 text-center">Izin</th>
                                                <th className="p-3 text-center">Alfa</th>
                                                <th className="p-3 text-center">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rekap.rekap_siswa.map((s, idx) => (
                                                <tr key={s.siswa_id} className="border-b last:border-0">
                                                    <td className="p-3">{s.nomor_urut ?? idx + 1}</td>
                                                    <td className="p-3">{s.nis}</td>
                                                    <td className="p-3 font-medium">{s.nama}</td>
                                                    <td className="p-3 text-center">{s.sakit}</td>
                                                    <td className="p-3 text-center">{s.izin}</td>
                                                    <td className="p-3 text-center">
                                                        {s.alfa > 0 ? <Badge variant="destructive">{s.alfa}</Badge> : 0}
                                                    </td>
                                                    <td className="p-3 text-center font-semibold">{s.total_tidak_hadir}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </CardContent>
                            </Card>
                        )}

                        {/* Analisis Agenda per Mata Pelajaran */}
                        {(filter.analisis === 'ringkasan' || filter.analisis === 'agenda') && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Analisis Agenda per Mata Pelajaran</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0 overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead className="border-b bg-muted/50 text-left">
                                            <tr>
                                                <th className="p-3">Mata Pelajaran</th>
                                                <th className="p-3 text-center">Pertemuan</th>
                                                <th className="p-3 text-center">Jam Terisi</th>
                                                <th className="p-3 text-center">Guru Tidak Hadir</th>
                                                <th className="p-3 text-center">Total JP</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rekap.analisis_mapel.length === 0 ? (
                                                <tr>
                                                    <td colSpan={5} className="p-5 text-center text-muted-foreground">
                                                        Belum ada agenda tercatat pada periode ini.
                                                    </td>
                                                </tr>
                                            ) : (
                                                rekap.analisis_mapel.map((m) => (
                                                    <tr key={m.mata_pelajaran_id} className="border-b last:border-0">
                                                        <td className="p-3 font-medium">{m.mata_pelajaran}</td>
                                                        <td className="p-3 text-center">{m.jumlah_pertemuan}</td>
                                                        <td className="p-3 text-center">{m.jam_terisi} JP</td>
                                                        <td className="p-3 text-center">{m.jam_tidak_hadir} JP</td>
                                                        <td className="p-3 text-center font-semibold">{m.total_jam} JP</td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </CardContent>
                            </Card>
                        )}

                        {/* Kolom Kosong Wajib Diisi */}
                        {(filter.analisis === 'ringkasan' || filter.analisis === 'kosong') && rekap.agenda_kosong.length > 0 && (
                            <Card className="border-red-200 dark:border-red-900">
                                <CardHeader>
                                    <CardTitle className="text-base text-destructive">
                                        Kolom Agenda Kosong ({rekap.agenda_kosong.length}) — Wajib Dilengkapi
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0 overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead className="border-b bg-muted/50 text-left">
                                            <tr>
                                                <th className="p-3">Tanggal</th>
                                                <th className="p-3">Hari & Pekan</th>
                                                <th className="p-3">Jam ke-</th>
                                                <th className="p-3">Mata Pelajaran</th>
                                                <th className="p-3">Guru</th>
                                                {bolehPeriksa && <th className="p-3 text-right">Aksi</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rekap.agenda_kosong.slice(0, 30).map((k, idx) => (
                                                <tr key={idx} className="border-b last:border-0">
                                                    <td className="p-3">{k.tanggal}</td>
                                                    <td className="p-3">{k.hari} ({k.pekan})</td>
                                                    <td className="p-3">{k.jam_ke_mulai}–{k.jam_ke_selesai}</td>
                                                    <td className="p-3 font-medium">{k.mata_pelajaran}</td>
                                                    <td className="p-3">{k.guru}</td>
                                                    {bolehPeriksa && (
                                                        <td className="p-3 text-right">
                                                            <Button size="sm" variant="outline" asChild>
                                                                <Link href={`/agenda-perwalian?kelas_id=${rekap.kelas.id}&tanggal=${k.tanggal}`}>
                                                                    Pantau / Ingatkan
                                                                </Link>
                                                            </Button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </CardContent>
                            </Card>
                        )}
                    </>
                )}
            </div>
        </>
    );
}

RekapWaliKelasPage.layout = {
    breadcrumbs: [{ title: 'Rekap Wali Kelas', href: '/rekap' }],
};
