import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    BellRing,
    BookOpenCheck,
    CheckCircle2,
    History,
    MessageSquarePlus,
    Search,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { KartuStatusPkl } from '@/components/kartu-status-pkl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type RiwayatItem = {
    oleh_nama: string;
    peran: string;
    aksi: string;
    waktu: string;
};

type SlotRow = {
    jadwal_id: number;
    jam_ke_mulai: number;
    jam_ke_selesai: number;
    mata_pelajaran: string;
    kode_mapel: string;
    guru_id: number | null;
    guru: string;
    milik_saya_sendiri: boolean;
    kondisi: 'terisi_guru' | 'ditandai_kosong' | 'belum_diisi';
    agenda: {
        id: number;
        status: string;
        program_diklat: string | null;
        pokok_bahasan: string | null;
        jenis_tugas: string | null;
        tugas: string | null;
        catatan: string | null;
        paraf_url: string | null;
        diparaf_pada: string | null;
        catatan_wali_kelas: string | null;
        catatan_oleh_nama: string | null;
        catatan_pada_label: string | null;
        diisi_oleh_nama: string | null;
        diubah_oleh_nama: string | null;
        diubah_pada_label: string | null;
        riwayat_perubahan: RiwayatItem[];
    } | null;
};

type Props = {
    daftarKelas: Array<{ id: number; nama: string; wali_kelas: string | null; sedang_pkl?: boolean }>;
    kelasTerpilih: { id: number; nama: string; wali_kelas: string | null; sedang_pkl?: boolean } | null;
    tanggal: { iso: string; label: string; pekan: string; keterangan: string | null };
    barisSlot: SlotRow[];
    ringkasan: {
        total_slot: number;
        terisi_guru: number;
        ditandai_kosong: number;
        belum_diisi: number;
    };
    aksesPenuh: boolean;
    filter: { cari: string };
};

export default function AgendaPerwalianPage({
    daftarKelas,
    kelasTerpilih,
    tanggal,
    barisSlot,
    ringkasan,
    aksesPenuh,
    filter,
}: Props) {
    const [cari, setCari] = useState(filter.cari);
    const [slotKosongAktif, setSlotKosongAktif] = useState<SlotRow | null>(null);
    const [agendaCatatanAktif, setAgendaCatatanAktif] = useState<SlotRow | null>(null);

    const formKosong = useForm({
        jadwal_id: 0,
        tanggal: tanggal.iso,
        status: 'guru_tidak_hadir' as 'guru_tidak_hadir' | 'kegiatan_sekolah',
        catatan: '',
    });

    const formCatatan = useForm({
        catatan_wali_kelas: '',
    });

    const terapkanFilter = (patch: Record<string, string | number>) => {
        router.get(
            '/agenda-perwalian',
            { kelas_id: kelasTerpilih?.id ?? '', tanggal: tanggal.iso, cari, ...patch },
            { preserveState: true, replace: true },
        );
    };

    const bukaModalKosong = (row: SlotRow) => {
        setAgendaCatatanAktif(null);
        setSlotKosongAktif(row);
        formKosong.setData({
            jadwal_id: row.jadwal_id,
            tanggal: tanggal.iso,
            status: (row.agenda?.status === 'kegiatan_sekolah' ? 'kegiatan_sekolah' : 'guru_tidak_hadir'),
            catatan: row.agenda?.catatan ?? '',
        });
    };

    const submitStatusKosong = (e: FormEvent) => {
        e.preventDefault();
        formKosong.post('/agenda-perwalian/status-kosong', {
            preserveScroll: true,
            onSuccess: () => setSlotKosongAktif(null),
        });
    };

    const bukaModalCatatan = (row: SlotRow) => {
        if (!row.agenda) return;
        setSlotKosongAktif(null);
        setAgendaCatatanAktif(row);
        formCatatan.setData({
            catatan_wali_kelas: row.agenda.catatan_wali_kelas ?? '',
        });
    };

    const submitCatatan = (e: FormEvent) => {
        e.preventDefault();
        if (!agendaCatatanAktif?.agenda) return;
        formCatatan.post(`/agenda-perwalian/${agendaCatatanAktif.agenda.id}/catatan`, {
            preserveScroll: true,
            onSuccess: () => setAgendaCatatanAktif(null),
        });
    };

    const kirimPengingat = (row: SlotRow) => {
        router.post(
            '/agenda-perwalian/ingatkan-guru',
            { jadwal_id: row.jadwal_id, tanggal: tanggal.iso },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={`Mentoring Agenda Perwalian — ${kelasTerpilih?.nama ?? ''}`} />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="page-title">
                            Mentoring Agenda Kelas Perwalian {kelasTerpilih ? `— ${kelasTerpilih.nama}` : ''}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Pantau pengisian agenda oleh guru mata pelajaran, tandai status jam kosong, dan berikan catatan mentoring (materi tetap tanggung jawab guru pengampu).
                        </p>
                    </div>
                    <Button variant="outline" asChild>
                        <Link href="/agenda-kelas">
                            <BookOpenCheck className="mr-1.5 h-4 w-4" /> Buka Agenda Mengajar Saya
                        </Link>
                    </Button>
                </div>

                {/* Ringkasan Harian */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Tanggal & Pekan</CardDescription>
                            <CardTitle className="text-base">{tanggal.label}</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                            <Badge variant={tanggal.pekan === 'libur' ? 'secondary' : 'default'}>
                                {tanggal.pekan === 'libur' ? 'Hari Libur' : `Pekan ${tanggal.pekan.toUpperCase()}`}
                            </Badge>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Sudah Diisi Guru Mapel</CardDescription>
                            <CardTitle className="text-2xl text-emerald-600">
                                {ringkasan.terisi_guru} / {ringkasan.total_slot}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Ditandai Jam Kosong</CardDescription>
                            <CardTitle className="text-2xl text-amber-600">{ringkasan.ditandai_kosong}</CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Belum Ada Catatan</CardDescription>
                            <CardTitle className={`text-2xl ${ringkasan.belum_diisi > 0 ? 'text-destructive' : ''}`}>
                                {ringkasan.belum_diisi}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                </div>

                {/* Filter */}
                <Card>
                    <CardContent className="flex flex-wrap items-end gap-3 pt-6">
                        {aksesPenuh && (
                            <div className="min-w-[200px]">
                                <Label>Pilih Kelas (Supervisi)</Label>
                                <select
                                    className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                    value={kelasTerpilih?.id ?? ''}
                                    onChange={(e) => terapkanFilter({ kelas_id: e.target.value })}
                                >
                                    {daftarKelas.map((k) => (
                                        <option key={k.id} value={k.id}>
                                            {k.nama}{k.sedang_pkl ? ' (Sedang PKL)' : ''} {k.wali_kelas ? `— ${k.wali_kelas}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div>
                            <Label>Tanggal Pantauan</Label>
                            <Input
                                type="date"
                                className="mt-1"
                                value={tanggal.iso}
                                onChange={(e) => terapkanFilter({ tanggal: e.target.value })}
                            />
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                terapkanFilter({ cari });
                            }}
                            className="flex flex-1 min-w-[220px] gap-2"
                        >
                            <Input
                                value={cari}
                                onChange={(e) => setCari(e.target.value)}
                                placeholder="Cari mata pelajaran, nama guru, materi, atau catatan..."
                            />
                            <Button type="submit" variant="secondary">
                                <Search className="h-4 w-4" />
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Panel Tandai Status Jam Kosong (tanpa materi!) */}
                {slotKosongAktif && (
                    <Card className="border-amber-300 dark:border-amber-800">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">
                                Tandai Status Jam Kosong — Jam ke-{slotKosongAktif.jam_ke_mulai}–{slotKosongAktif.jam_ke_selesai} ({slotKosongAktif.mata_pelajaran})
                            </CardTitle>
                            <CardDescription>
                                Guru Pengampu: <strong>{slotKosongAktif.guru}</strong>. Wali kelas hanya mencatat status kehadiran jam & keterangan; pengisian materi/pokok bahasan tetap menjadi tanggung jawab guru pengampu.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitStatusKosong} className="grid gap-3 md:grid-cols-3">
                                <div>
                                    <Label>Status Jam Pelajaran</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={formKosong.data.status}
                                        onChange={(e) =>
                                            formKosong.setData(
                                                'status',
                                                e.target.value as 'guru_tidak_hadir' | 'kegiatan_sekolah',
                                            )
                                        }
                                    >
                                        <option value="guru_tidak_hadir">Guru Tidak Hadir / Jam Kosong</option>
                                        <option value="kegiatan_sekolah">Kegiatan Sekolah</option>
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <Label>Keterangan Wali Kelas *</Label>
                                    <div className="mt-1 flex gap-2">
                                        <Input
                                            value={formKosong.data.catatan}
                                            onChange={(e) => formKosong.setData('catatan', e.target.value)}
                                            placeholder="Contoh: Guru dinas luar, belum menitipkan tugas di kelas"
                                            required
                                        />
                                        <Button type="submit" disabled={formKosong.processing}>
                                            Simpan
                                        </Button>
                                        <Button type="button" variant="outline" onClick={() => setSlotKosongAktif(null)}>
                                            Batal
                                        </Button>
                                    </div>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Panel Catatan Mentoring Wali Kelas / Pimpinan */}
                {agendaCatatanAktif && agendaCatatanAktif.agenda && (
                    <Card className="border-primary/40">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">
                                Catatan Mentoring — {agendaCatatanAktif.mata_pelajaran} ({agendaCatatanAktif.guru})
                            </CardTitle>
                            <CardDescription>
                                Catatan ini tampil pada agenda guru pengampu tanpa mengubah materi atau paraf guru tersebut.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitCatatan} className="space-y-3">
                                <textarea
                                    className="flex min-h-[75px] w-full rounded-md border bg-background px-3 py-2 text-sm"
                                    value={formCatatan.data.catatan_wali_kelas}
                                    onChange={(e) => formCatatan.setData('catatan_wali_kelas', e.target.value)}
                                    placeholder="Tuliskan catatan pemantauan / mentoring untuk slot ini (kosongkan untuk menghapus catatan)..."
                                />
                                <div className="flex justify-end gap-2">
                                    <Button type="button" variant="outline" onClick={() => setAgendaCatatanAktif(null)}>
                                        Batal
                                    </Button>
                                    <Button type="submit" disabled={formCatatan.processing}>
                                        Simpan Catatan
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Tabel Lembar Pantauan Harian Kelas Perwalian (atau Kartu Pengalihan jika Sedang PKL) */}
                {kelasTerpilih?.sedang_pkl ? (
                    <KartuStatusPkl namaKelas={kelasTerpilih.nama} waliKelas={kelasTerpilih.wali_kelas} />
                ) : (
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">
                            Lembar Agenda Harian Kelas {kelasTerpilih?.nama} ({tanggal.label})
                        </CardTitle>
                        <CardDescription>
                            Wali Kelas: {kelasTerpilih?.wali_kelas ?? 'Belum ditentukan'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b bg-muted/50 text-left">
                                <tr>
                                    <th className="p-3">Jam ke-</th>
                                    <th className="p-3">Mata Pelajaran & Guru</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Pokok Bahasan & Tugas (Isian Guru)</th>
                                    <th className="p-3">Catatan Mentoring & Audit</th>
                                    <th className="p-3 text-right">Aksi Mentoring</th>
                                </tr>
                            </thead>
                            <tbody>
                                {barisSlot.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="p-6 text-center text-muted-foreground">
                                            {tanggal.pekan === 'libur'
                                                ? 'Tanggal ini adalah hari libur PBM.'
                                                : 'Tidak ada slot jadwal pada hari & pekan ini.'}
                                        </td>
                                    </tr>
                                ) : (
                                    barisSlot.map((row) => (
                                        <tr key={row.jadwal_id} className="border-b last:border-0 hover:bg-muted/20">
                                            <td className="p-3 font-semibold whitespace-nowrap">
                                                Jam {row.jam_ke_mulai}–{row.jam_ke_selesai}
                                            </td>
                                            <td className="p-3">
                                                <div className="font-medium">{row.mata_pelajaran}</div>
                                                <div className="text-xs text-muted-foreground">{row.guru}</div>
                                                {row.milik_saya_sendiri && (
                                                    <Badge variant="outline" className="mt-1 text-[10px]">
                                                        Jam Mengajar Anda Sendiri
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="p-3">
                                                {row.kondisi === 'terisi_guru' ? (
                                                    <Badge variant="secondary" className="gap-1 text-emerald-700">
                                                        <CheckCircle2 className="h-3 w-3" />
                                                        {row.agenda?.status.replaceAll('_', ' ')}
                                                    </Badge>
                                                ) : row.kondisi === 'ditandai_kosong' ? (
                                                    <Badge variant="destructive" className="gap-1 capitalize">
                                                        <AlertCircle className="h-3 w-3" />
                                                        {row.agenda?.status.replaceAll('_', ' ')}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="text-destructive">
                                                        Belum Diisi
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="p-3 max-w-xs space-y-1">
                                                {row.agenda?.pokok_bahasan ? (
                                                    <>
                                                        <div>{row.agenda.pokok_bahasan}</div>
                                                        {row.agenda.tugas && (
                                                            <div className="text-xs text-muted-foreground">
                                                                {row.agenda.jenis_tugas && (
                                                                    <strong className="capitalize">
                                                                        [{row.agenda.jenis_tugas}]{' '}
                                                                    </strong>
                                                                )}
                                                                {row.agenda.tugas}
                                                            </div>
                                                        )}
                                                        {row.agenda.paraf_url ? (
                                                            <img
                                                                src={row.agenda.paraf_url}
                                                                alt="Paraf"
                                                                className="mt-1 max-h-6 object-contain"
                                                            />
                                                        ) : row.agenda.diparaf_pada ? (
                                                            <div className="text-[11px] text-emerald-600">
                                                                Terparaf ({row.agenda.diparaf_pada})
                                                            </div>
                                                        ) : null}
                                                    </>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground italic">
                                                        {row.agenda?.catatan
                                                            ? `Keterangan kosong: ${row.agenda.catatan}`
                                                            : 'Menunggu pengisian guru mata pelajaran'}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-3 max-w-xs space-y-1 text-xs">
                                                {row.agenda?.catatan_wali_kelas ? (
                                                    <div className="rounded border border-amber-200 bg-amber-50/70 p-2 dark:border-amber-900 dark:bg-amber-950/30">
                                                        <div className="font-semibold">
                                                            {row.agenda.catatan_oleh_nama ?? 'Wali Kelas'}:
                                                        </div>
                                                        <div>{row.agenda.catatan_wali_kelas}</div>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground">-</span>
                                                )}
                                                {row.agenda?.riwayat_perubahan &&
                                                    row.agenda.riwayat_perubahan.length > 0 && (
                                                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                            <History className="h-3 w-3 shrink-0" />
                                                            <span>
                                                                {
                                                                    row.agenda.riwayat_perubahan[
                                                                        row.agenda.riwayat_perubahan.length - 1
                                                                    ].aksi
                                                                }{' '}
                                                                (
                                                                {
                                                                    row.agenda.riwayat_perubahan[
                                                                        row.agenda.riwayat_perubahan.length - 1
                                                                    ].oleh_nama
                                                                }
                                                                )
                                                            </span>
                                                        </div>
                                                    )}
                                            </td>
                                            <td className="p-3 text-right">
                                                <div className="flex flex-wrap justify-end gap-1.5">
                                                    {row.milik_saya_sendiri && (
                                                        <Button size="sm" variant="default" asChild>
                                                            <Link href={`/agenda-kelas?tanggal=${tanggal.iso}`}>
                                                                Isi Materi Saya
                                                            </Link>
                                                        </Button>
                                                    )}

                                                    {row.kondisi !== 'terisi_guru' && !row.milik_saya_sendiri && (
                                                        <>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => bukaModalKosong(row)}
                                                            >
                                                                Status Kosong
                                                            </Button>
                                                            {row.guru_id && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="secondary"
                                                                    onClick={() => kirimPengingat(row)}
                                                                    title="Kirim notifikasi pengingat ke guru pengampu"
                                                                >
                                                                    <BellRing className="mr-1 h-3.5 w-3.5" />
                                                                    Ingatkan
                                                                </Button>
                                                            )}
                                                        </>
                                                    )}

                                                    {row.agenda && (
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() => bukaModalCatatan(row)}
                                                            title="Beri catatan mentoring tanpa mengubah materi guru"
                                                        >
                                                            <MessageSquarePlus className="mr-1 h-3.5 w-3.5" />
                                                            Catatan
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
                )}
            </div>
        </>
    );
}

AgendaPerwalianPage.layout = {
    breadcrumbs: [{ title: 'Mentoring Agenda Perwalian', href: '/agenda-perwalian' }],
};
