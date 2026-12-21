import { Head, router, useForm, usePage } from '@inertiajs/react';
import { LayoutGrid, List, Plus, Search, Trash2 } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { type JamInfoAsc, MatriksJadwalAsc } from '@/components/matriks-jadwal-asc';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Auth } from '@/types';

type JadwalItem = {
    id: number;
    kelas_id: number;
    kelas: string;
    mata_pelajaran_id: number;
    mata_pelajaran: string;
    kode_mapel: string;
    guru_id: number | null;
    guru: string;
    kode_guru: string | null;
    hari: number;
    nama_hari: string;
    pekan: 'ganjil' | 'genap';
    jam_ke_mulai: number;
    jam_ke_selesai: number;
    ruang?: string | null;
    adalah_blok_pkl?: boolean;
};

type Props = {
    jadwal: JadwalItem[];
    daftarKelas: Array<{
        id: number;
        nama: string;
        tingkat: string;
        program: string | null;
        wali_kelas_id?: number | null;
        wali_kelas: string | null;
        sedang_pkl?: boolean;
    }>;
    kelasSedangPkl?: boolean;
    hariIniKe?: number;
    jamPelajaran?: Record<string, JamInfoAsc[]>;
    daftarMapel: Array<{ id: number; kode: string; nama: string }>;
    daftarGuru: Array<{ id: number; kode_guru: string | null; nama: string }>;
    filter: { kelas_id: number | null; pekan: 'ganjil' | 'genap'; cari: string; lihat_asli?: boolean; pekan_hari_ini: string };
};

const HARI = [
    { id: 1, nama: 'Senin' },
    { id: 2, nama: 'Selasa' },
    { id: 3, nama: 'Rabu' },
    { id: 4, nama: 'Kamis' },
    { id: 5, nama: 'Jumat' },
];

export default function JadwalKelasPage({
    jadwal,
    daftarKelas,
    kelasSedangPkl = false,
    hariIniKe,
    jamPelajaran = {},
    daftarMapel,
    daftarGuru,
    filter,
}: Props) {
    const { auth, urlAplikasiPkl } = usePage<{ auth: Auth; urlAplikasiPkl?: string | null }>().props;
    const [cari, setCari] = useState(filter.cari);
    const [tampilForm, setTampilForm] = useState(false);
    const [tampilan, setTampilan] = useState<'asc' | 'daftar'>('asc');

    const form = useForm({
        kelas_id: filter.kelas_id ? String(filter.kelas_id) : '',
        mata_pelajaran_id: '',
        guru_id: '',
        hari: '1',
        pekan: filter.pekan,
        jam_ke_mulai: '2',
        jam_ke_selesai: '4',
        ruang: '',
    });

    const terapkanFilter = (patch: Record<string, string | number | null>) => {
        router.get(
            '/jadwal-kelas',
            { kelas_id: filter.kelas_id ?? '', pekan: filter.pekan, lihat_asli: filter.lihat_asli ? 1 : '', cari, ...patch },
            { preserveState: true, replace: true },
        );
    };

    const submitTambah = (e: FormEvent) => {
        e.preventDefault();
        form.post('/jadwal-kelas', {
            onSuccess: () => {
                setTampilForm(false);
            },
        });
    };

    const jamHeader = useMemo(() => {
        const list = jamPelajaran['2'] ?? jamPelajaran['1'] ?? [];
        const map: Record<number, JamInfoAsc> = {};
        for (const item of list) {
            map[item.jam_ke] = item;
        }
        return map;
    }, [jamPelajaran]);

    const kelasAktif = useMemo(
        () => daftarKelas.find((k) => k.id === filter.kelas_id) ?? null,
        [daftarKelas, filter.kelas_id],
    );

    const dapatLihatJadwalGuruLain = auth.user.peran !== 'guru';

    return (
        <>
            <Head title="Jadwal Kelas" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="page-title">Jadwal Kelas (Tersinkronisasi aSc)</h1>
                        <p className="text-sm text-muted-foreground">
                            Terkorelasi langsung dengan Jadwal Guru, Agenda Mengajar, dan halaman Home publik (minggu ini: pekan {filter.pekan_hari_ini})
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {filter.kelas_id && (
                            <div className="flex rounded-md border bg-background p-0.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={tampilan === 'asc' ? 'default' : 'ghost'}
                                    onClick={() => setTampilan('asc')}
                                >
                                    <LayoutGrid className="mr-1.5 h-3.5 w-3.5" /> Matriks aSc
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={tampilan === 'daftar' ? 'default' : 'ghost'}
                                    onClick={() => setTampilan('daftar')}
                                >
                                    <List className="mr-1.5 h-3.5 w-3.5" /> Tabel Daftar
                                </Button>
                            </div>
                        )}
                        {auth.user.akses_penuh && (
                            <Button onClick={() => setTampilForm((v) => !v)}>
                                <Plus className="mr-1 h-4 w-4" /> Tambah Jadwal
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filter & Pencarian */}
                <Card>
                    <CardContent className="flex flex-wrap items-end gap-3 pt-6">
                        <div className="min-w-[230px]">
                            <Label>Pilih Kelas</Label>
                            <select
                                className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={filter.kelas_id ?? ''}
                                onChange={(e) => terapkanFilter({ kelas_id: e.target.value })}
                            >
                                <option value="">Semua Kelas (Tampilan Daftar)</option>
                                {daftarKelas.map((k) => (
                                    <option key={k.id} value={k.id}>
                                        {k.nama}
                                        {k.sedang_pkl ? ' (Sedang PKL)' : ''} {k.wali_kelas ? `— ${k.wali_kelas}` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <Label>Pekan</Label>
                            <div className="mt-1 flex gap-1">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={filter.pekan === 'ganjil' ? 'default' : 'outline'}
                                    onClick={() => terapkanFilter({ pekan: 'ganjil' })}
                                >
                                    Pekan Ganjil
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={filter.pekan === 'genap' ? 'default' : 'outline'}
                                    onClick={() => terapkanFilter({ pekan: 'genap' })}
                                >
                                    Pekan Genap
                                </Button>
                            </div>
                        </div>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                terapkanFilter({ cari });
                            }}
                            className="flex min-w-[220px] flex-1 gap-2"
                        >
                            <Input
                                value={cari}
                                onChange={(e) => setCari(e.target.value)}
                                placeholder="Cari mapel, kode, ruang, atau guru..."
                            />
                            <Button type="submit" variant="secondary">
                                <Search className="h-4 w-4" />
                            </Button>
                        </form>

                        {kelasSedangPkl && (
                            <Button
                                type="button"
                                size="sm"
                                variant={filter.lihat_asli ? 'default' : 'outline'}
                                onClick={() => terapkanFilter({ lihat_asli: filter.lihat_asli ? '' : 1 })}
                            >
                                {filter.lihat_asli ? 'Tampilkan Mode PKL' : 'Lihat Mapel Asli (Pra-PKL)'}
                            </Button>
                        )}
                    </CardContent>
                </Card>

                {/* Form Tambah Jadwal */}
                {tampilForm && auth.user.akses_penuh && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Tambah Slot Jadwal Kelas</CardTitle>
                            <CardDescription>
                                Perubahan jadwal otomatis tersinkronisasi ke Home aSc, Jadwal Guru, Agenda Mengajar, dan Agenda Perwalian.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitTambah} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <div>
                                    <Label>Kelas</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.kelas_id}
                                        onChange={(e) => form.setData('kelas_id', e.target.value)}
                                        required
                                    >
                                        <option value="">-- Pilih Kelas --</option>
                                        {daftarKelas.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                {k.nama}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <Label>Mata Pelajaran</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.mata_pelajaran_id}
                                        onChange={(e) => form.setData('mata_pelajaran_id', e.target.value)}
                                        required
                                    >
                                        <option value="">-- Pilih Mapel --</option>
                                        {daftarMapel.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.kode} — {m.nama}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <Label>Guru Pengampu</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.guru_id}
                                        onChange={(e) => form.setData('guru_id', e.target.value)}
                                    >
                                        <option value="">-- Opsional --</option>
                                        {daftarGuru.map((g) => (
                                            <option key={g.id} value={g.id}>
                                                {g.kode_guru ? `[${g.kode_guru}] ` : ''}
                                                {g.nama}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <Label>Ruang / Lab / Bengkel</Label>
                                    <Input
                                        className="mt-1"
                                        placeholder="Mis. LAB RPL 1 / R. TEORI 2"
                                        value={form.data.ruang}
                                        onChange={(e) => form.setData('ruang', e.target.value)}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <Label>Hari</Label>
                                        <select
                                            className="mt-1 flex h-9 w-full rounded-md border bg-background px-2 text-sm"
                                            value={form.data.hari}
                                            onChange={(e) => form.setData('hari', e.target.value)}
                                        >
                                            {HARI.map((h) => (
                                                <option key={h.id} value={h.id}>
                                                    {h.nama}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <Label>Pekan</Label>
                                        <select
                                            className="mt-1 flex h-9 w-full rounded-md border bg-background px-2 text-sm"
                                            value={form.data.pekan}
                                            onChange={(e) => form.setData('pekan', e.target.value as 'ganjil' | 'genap')}
                                        >
                                            <option value="ganjil">Ganjil</option>
                                            <option value="genap">Genap</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <Label>Jam Mulai</Label>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={12}
                                            value={form.data.jam_ke_mulai}
                                            onChange={(e) => form.setData('jam_ke_mulai', e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <Label>Jam Selesai</Label>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={12}
                                            value={form.data.jam_ke_selesai}
                                            onChange={(e) => form.setData('jam_ke_selesai', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="flex items-end">
                                    <Button type="submit" disabled={form.processing}>
                                        Simpan Jadwal
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Tampilan Matriks aSc (apabila 1 kelas dipilih) */}
                {filter.kelas_id && tampilan === 'asc' && (
                    <Card className="overflow-hidden">
                        <CardHeader className="border-b bg-muted/40 py-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="text-base">
                                        Matriks aSc Kelas {kelasAktif?.nama ?? '-'} — Pekan{' '}
                                        <span className="uppercase">{filter.pekan}</span>
                                    </CardTitle>
                                    <CardDescription>
                                        {kelasAktif?.wali_kelas
                                            ? `Wali Kelas: ${kelasAktif.wali_kelas}`
                                            : 'Wali Kelas belum ditetapkan'}
                                        {dapatLihatJadwalGuruLain
                                            ? ' • Klik nama guru di kotak jadwal untuk melihat jadwal mengajar guru tersebut'
                                            : ''}
                                    </CardDescription>
                                </div>
                                {kelasAktif?.sedang_pkl && (
                                    <Badge className="bg-sky-600 text-white">Kelas Sedang PKL</Badge>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <MatriksJadwalAsc
                                mode="kelas"
                                slots={jadwal}
                                jamHeader={jamHeader}
                                hariIniKe={hariIniKe}
                                urlAplikasiPkl={urlAplikasiPkl}
                                onPilihGuru={
                                    dapatLihatJadwalGuruLain
                                        ? (idGuru) => router.get('/jadwal-guru', { guru_id: idGuru, pekan: filter.pekan })
                                        : undefined
                                }
                            />
                        </CardContent>
                    </Card>
                )}

                {/* Tabel Daftar (muncul saat mode daftar atau saat memilih Semua Kelas / Admin perlu menghapus slot) */}
                {(!filter.kelas_id || tampilan === 'daftar' || auth.user.akses_penuh) && (
                    <Card>
                        {filter.kelas_id && tampilan === 'asc' && auth.user.akses_penuh && (
                            <CardHeader className="border-b py-3">
                                <CardTitle className="text-sm">Rincian Baris Slot (Kelola / Hapus Slot)</CardTitle>
                            </CardHeader>
                        )}
                        <CardContent className="overflow-x-auto p-0">
                            <table className="w-full text-sm">
                                <thead className="border-b bg-muted/50 text-left">
                                    <tr>
                                        <th className="p-3">Hari</th>
                                        <th className="p-3">Jam ke-</th>
                                        <th className="p-3">Kelas</th>
                                        <th className="p-3">Mata Pelajaran</th>
                                        <th className="p-3">Guru</th>
                                        <th className="p-3">Ruang</th>
                                        <th className="p-3">Pekan</th>
                                        {auth.user.akses_penuh && <th className="p-3 text-right">Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {jadwal.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="p-6 text-center text-muted-foreground">
                                                Belum ada data jadwal untuk filter ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        jadwal.map((j) => (
                                            <tr key={j.id} className="border-b last:border-0 hover:bg-muted/30">
                                                <td className="p-3 font-medium">{j.nama_hari}</td>
                                                <td className="p-3">
                                                    {j.jam_ke_mulai} – {j.jam_ke_selesai}
                                                </td>
                                                <td className="p-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => terapkanFilter({ kelas_id: j.kelas_id })}
                                                        className="font-medium hover:text-primary hover:underline"
                                                    >
                                                        {j.kelas}
                                                    </button>
                                                </td>
                                                <td className="p-3">
                                                    <span className="font-medium">{j.mata_pelajaran}</span>
                                                    <span className="ml-1.5 text-xs text-muted-foreground">
                                                        ({j.kode_mapel})
                                                    </span>
                                                </td>
                                                <td className="p-3">
                                                    {j.guru_id && dapatLihatJadwalGuruLain ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.get('/jadwal-guru', {
                                                                    guru_id: j.guru_id,
                                                                    pekan: filter.pekan,
                                                                })
                                                            }
                                                            className="hover:text-primary hover:underline"
                                                        >
                                                            {j.guru}
                                                        </button>
                                                    ) : (
                                                        j.guru
                                                    )}
                                                </td>
                                                <td className="p-3 text-xs text-muted-foreground">{j.ruang ?? '-'}</td>
                                                <td className="p-3">
                                                    <Badge variant="outline" className="capitalize">
                                                        {j.pekan}
                                                    </Badge>
                                                </td>
                                                {auth.user.akses_penuh && (
                                                    <td className="p-3 text-right">
                                                        {j.id > 0 && (
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                onClick={() => {
                                                                    if (confirm('Hapus slot jadwal ini?')) {
                                                                        router.delete(`/jadwal-kelas/${j.id}`);
                                                                    }
                                                                }}
                                                            >
                                                                <Trash2 className="h-4 w-4 text-destructive" />
                                                            </Button>
                                                        )}
                                                    </td>
                                                )}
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

JadwalKelasPage.layout = {
    breadcrumbs: [{ title: 'Jadwal Kelas', href: '/jadwal-kelas' }],
};
