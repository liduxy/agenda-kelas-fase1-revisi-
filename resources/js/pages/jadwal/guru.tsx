import { Head, router } from '@inertiajs/react';
import { LayoutGrid, List, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { type JamInfoAsc, MatriksJadwalAsc } from '@/components/matriks-jadwal-asc';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = {
    jadwal: Array<{
        id: number;
        kelas_id: number;
        kelas: string;
        kelas_sedang_pkl?: boolean;
        mata_pelajaran: string;
        kode_mapel: string;
        guru_id: number | null;
        guru: string;
        hari: number;
        nama_hari: string;
        pekan: 'ganjil' | 'genap';
        jam_ke_mulai: number;
        jam_ke_selesai: number;
        ruang?: string | null;
        jumlah_jam: number;
    }>;
    daftarGuru: Array<{ id: number; kode_guru: string | null; nama: string; nip: string | null }>;
    hanyaDiriSendiri: boolean;
    hariIniKe?: number;
    jamPelajaran?: Record<string, JamInfoAsc[]>;
    filter: { guru_id: number | null; pekan: 'ganjil' | 'genap'; cari: string; pekan_hari_ini: string };
};

export default function JadwalGuruPage({
    jadwal,
    daftarGuru,
    hanyaDiriSendiri,
    hariIniKe,
    jamPelajaran = {},
    filter,
}: Props) {
    const [cari, setCari] = useState(filter.cari);
    const [tampilan, setTampilan] = useState<'asc' | 'daftar'>('asc');

    const terapkanFilter = (patch: Record<string, string | number | null>) => {
        router.get(
            '/jadwal-guru',
            { guru_id: filter.guru_id ?? '', pekan: filter.pekan, cari, ...patch },
            { preserveState: true, replace: true },
        );
    };

    const totalJamAktif = jadwal
        .filter((j) => !j.kelas_sedang_pkl)
        .reduce((acc, j) => acc + j.jumlah_jam, 0);
    const totalJamPkl = jadwal
        .filter((j) => j.kelas_sedang_pkl)
        .reduce((acc, j) => acc + j.jumlah_jam, 0);

    const jamHeader = useMemo(() => {
        const list = jamPelajaran['2'] ?? jamPelajaran['1'] ?? [];
        const map: Record<number, JamInfoAsc> = {};
        for (const item of list) {
            map[item.jam_ke] = item;
        }
        return map;
    }, [jamPelajaran]);

    const guruAktif = useMemo(
        () => daftarGuru.find((g) => g.id === filter.guru_id) ?? null,
        [daftarGuru, filter.guru_id],
    );

    return (
        <>
            <Head title="Jadwal Guru" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h1 className="page-title">Jadwal Guru (Tersinkronisasi aSc)</h1>
                        <p className="text-sm text-muted-foreground">
                            {hanyaDiriSendiri
                                ? 'Jadwal mengajar Anda untuk Pekan Ganjil dan Pekan Genap (slot kelas yang sedang PKL ditampilkan redup & bebas tagihan agenda)'
                                : 'Matriks jadwal mengajar guru terkorelasi langsung dengan Jadwal Kelas'}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="text-sm">
                            Aktif: {totalJamAktif} JP / pekan {filter.pekan}
                        </Badge>
                        {totalJamPkl > 0 && (
                            <Badge variant="outline" className="text-xs text-muted-foreground">
                                + {totalJamPkl} JP (Kelas Sedang PKL)
                            </Badge>
                        )}
                        {filter.guru_id && (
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
                    </div>
                </div>

                <Card>
                    <CardContent className="flex flex-wrap items-end gap-3 pt-6">
                        {!hanyaDiriSendiri && (
                            <div className="min-w-[250px]">
                                <Label>Pilih Guru</Label>
                                <select
                                    className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                    value={filter.guru_id ?? ''}
                                    onChange={(e) => terapkanFilter({ guru_id: e.target.value })}
                                >
                                    <option value="">Semua Guru (Tampilan Daftar)</option>
                                    {daftarGuru.map((g) => (
                                        <option key={g.id} value={g.id}>
                                            {g.kode_guru ? `[${g.kode_guru}] ` : ''}
                                            {g.nama}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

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
                                placeholder="Cari kelas, mapel, ruang, atau guru..."
                            />
                            <Button type="submit" variant="secondary">
                                <Search className="h-4 w-4" />
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Matriks aSc Mingguan Guru */}
                {filter.guru_id && tampilan === 'asc' && (
                    <Card className="overflow-hidden">
                        <CardHeader className="border-b bg-muted/40 py-3.5">
                            <CardTitle className="text-base">
                                Matriks aSc Mengajar:{' '}
                                {guruAktif?.kode_guru ? `[${guruAktif.kode_guru}] ` : ''}
                                {guruAktif?.nama ?? '-'} — Pekan <span className="uppercase">{filter.pekan}</span>
                            </CardTitle>
                            <CardDescription>
                                Klik nama kelas di dalam kotak jadwal untuk langsung membuka matriks jadwal kelas tersebut.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <MatriksJadwalAsc
                                mode="guru"
                                slots={jadwal}
                                jamHeader={jamHeader}
                                hariIniKe={hariIniKe}
                                onPilihKelas={(idKelas) =>
                                    router.get('/jadwal-kelas', { kelas_id: idKelas, pekan: filter.pekan })
                                }
                            />
                        </CardContent>
                    </Card>
                )}

                {(!filter.guru_id || tampilan === 'daftar') && (
                    <Card>
                        <CardContent className="overflow-x-auto p-0">
                            <table className="w-full text-sm">
                                <thead className="border-b bg-muted/50 text-left">
                                    <tr>
                                        <th className="p-3">Hari</th>
                                        <th className="p-3">Jam ke-</th>
                                        <th className="p-3">Kelas</th>
                                        <th className="p-3">Mata Pelajaran</th>
                                        <th className="p-3">Ruang</th>
                                        <th className="p-3">Guru</th>
                                        <th className="p-3">Beban</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {jadwal.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="p-6 text-center text-muted-foreground">
                                                Tidak ada jadwal mengajar pada pekan ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        jadwal.map((j) => (
                                            <tr
                                                key={j.id}
                                                className={`border-b last:border-0 ${
                                                    j.kelas_sedang_pkl
                                                        ? 'bg-muted/25 opacity-55'
                                                        : 'hover:bg-muted/30'
                                                }`}
                                            >
                                                <td className="p-3 font-medium">{j.nama_hari}</td>
                                                <td className="p-3">
                                                    {j.jam_ke_mulai} – {j.jam_ke_selesai}
                                                </td>
                                                <td className="p-3">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            router.get('/jadwal-kelas', {
                                                                kelas_id: j.kelas_id,
                                                                pekan: filter.pekan,
                                                            })
                                                        }
                                                        className="font-medium hover:text-primary hover:underline"
                                                    >
                                                        {j.kelas}
                                                    </button>
                                                    {j.kelas_sedang_pkl && (
                                                        <Badge variant="outline" className="ml-2 text-[10px]">
                                                            Kelas Sedang PKL
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="p-3">
                                                    {j.mata_pelajaran}{' '}
                                                    <span className="text-xs text-muted-foreground">
                                                        ({j.kode_mapel})
                                                    </span>
                                                </td>
                                                <td className="p-3 text-xs text-muted-foreground">{j.ruang ?? '-'}</td>
                                                <td className="p-3">{j.guru}</td>
                                                <td className="p-3">
                                                    {j.jumlah_jam} JP
                                                    {j.kelas_sedang_pkl && (
                                                        <span className="ml-1 text-[11px] text-muted-foreground">
                                                            (nonaktif)
                                                        </span>
                                                    )}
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

JadwalGuruPage.layout = {
    breadcrumbs: [{ title: 'Jadwal Guru', href: '/jadwal-guru' }],
};
