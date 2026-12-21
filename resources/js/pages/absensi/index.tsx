import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { KartuStatusPkl } from '@/components/kartu-status-pkl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = {
    daftarKelas: Array<{ id: number; nama: string; sedang_pkl?: boolean }>;
    kelasTerpilih: { id: number; nama: string; sedang_pkl?: boolean } | null;
    tanggal: { iso: string; label: string };
    absensi: { id: number; libur: boolean; catatan: string | null; pengisi: string | null } | null;
    daftarSiswa: Array<{ siswa_id: number; nomor_urut: number | null; nis: string; nama: string; jabatan: string }>;
    ketidakhadiran: Array<{ id: number; siswa_id: number; nis: string; nama: string; status: 'sakit' | 'izin' | 'alfa'; keterangan: string | null }>;
    bolehInput: boolean;
    filter: { cari: string };
};

export default function AbsensiSiswaPage({
    daftarKelas,
    kelasTerpilih,
    tanggal,
    absensi,
    daftarSiswa,
    ketidakhadiran,
    bolehInput,
    filter,
}: Props) {
    const [cari, setCari] = useState(filter.cari);

    const form = useForm({
        kelas_id: kelasTerpilih ? String(kelasTerpilih.id) : '',
        tanggal: tanggal.iso,
        siswa_id: '',
        status: 'sakit' as 'sakit' | 'izin' | 'alfa',
        keterangan: '',
    });

    const ubahFilter = (patch: Record<string, string | number>) => {
        router.get(
            '/absensi-siswa',
            { kelas_id: kelasTerpilih?.id ?? '', tanggal: tanggal.iso, cari, ...patch },
            { preserveState: true, replace: true },
        );
    };

    const submitKetidakhadiran = (e: FormEvent) => {
        e.preventDefault();
        form.post('/absensi-siswa/ketidakhadiran', {
            onSuccess: () => form.reset('siswa_id', 'keterangan'),
        });
    };

    const toggleLibur = (libur: boolean) => {
        if (!kelasTerpilih) return;
        router.post('/absensi-siswa/status-hari', {
            kelas_id: kelasTerpilih.id,
            tanggal: tanggal.iso,
            libur,
        });
    };

    return (
        <>
            <Head title="Absensi Harian Siswa" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="page-title">Absensi Harian Siswa</h1>
                        <p className="text-sm text-muted-foreground">
                            {kelasTerpilih ? `Kelas ${kelasTerpilih.nama}` : 'Pilih kelas'} &bull; {tanggal.label}
                            {!bolehInput && ' • Mode Lihat Saja'}
                        </p>
                    </div>
                    {bolehInput && kelasTerpilih && (
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                variant={absensi?.libur ? 'default' : 'outline'}
                                onClick={() => toggleLibur(!absensi?.libur)}
                            >
                                {absensi?.libur ? 'Batalkan Status Libur' : 'Tandai Hari Libur'}
                            </Button>
                            {!absensi && (
                                <Button size="sm" variant="secondary" onClick={() => toggleLibur(false)}>
                                    Tandai Hadir Semua
                                </Button>
                            )}
                        </div>
                    )}
                </div>

                {/* Filter */}
                <Card>
                    <CardContent className="flex flex-wrap items-end gap-3 pt-6">
                        <div className="min-w-[180px]">
                            <Label>Kelas</Label>
                            <select
                                className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={kelasTerpilih?.id ?? ''}
                                onChange={(e) => ubahFilter({ kelas_id: e.target.value })}
                            >
                                {daftarKelas.map((k) => (
                                    <option key={k.id} value={k.id}>
                                        {k.nama}{k.sedang_pkl ? ' (Sedang PKL)' : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <Label>Tanggal</Label>
                            <Input
                                type="date"
                                className="mt-1"
                                value={tanggal.iso}
                                onChange={(e) => ubahFilter({ tanggal: e.target.value })}
                            />
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                ubahFilter({ cari });
                            }}
                            className="flex flex-1 min-w-[200px] gap-2"
                        >
                            <Input
                                value={cari}
                                onChange={(e) => setCari(e.target.value)}
                                placeholder="Cari nama, NIS, status, atau keterangan..."
                            />
                            <Button type="submit" variant="secondary">
                                <Search className="h-4 w-4" />
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {kelasTerpilih?.sedang_pkl ? (
                    <KartuStatusPkl namaKelas={kelasTerpilih.nama} />
                ) : (
                    <>
                        {/* Form input sakit/izin/alfa */}
                        {bolehInput && kelasTerpilih && !absensi?.libur && (
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">Catat Siswa Tidak Hadir (Sakit / Izin / Alfa)</CardTitle>
                            <CardDescription>
                                Hanya 2 perwakilan kelas (KM & Sekretaris), Wali Kelas, atau Admin yang dapat menginput. Siswa yang tidak tercantum otomatis dianggap hadir.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitKetidakhadiran} className="grid gap-3 md:grid-cols-4">
                                <div className="md:col-span-2">
                                    <Label>Siswa</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.siswa_id}
                                        onChange={(e) => form.setData('siswa_id', e.target.value)}
                                        required
                                    >
                                        <option value="">-- Pilih Siswa --</option>
                                        {daftarSiswa.map((s) => (
                                            <option key={s.siswa_id} value={s.siswa_id}>
                                                {s.nomor_urut ? `${s.nomor_urut}. ` : ''}{s.nama} ({s.nis})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <Label>Status</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.status}
                                        onChange={(e) => form.setData('status', e.target.value as 'sakit' | 'izin' | 'alfa')}
                                    >
                                        <option value="sakit">Sakit (S)</option>
                                        <option value="izin">Izin (I)</option>
                                        <option value="alfa">Alfa (A)</option>
                                    </select>
                                </div>
                                <div>
                                    <Label>Keterangan</Label>
                                    <div className="mt-1 flex gap-2">
                                        <Input
                                            value={form.data.keterangan}
                                            onChange={(e) => form.setData('keterangan', e.target.value)}
                                            placeholder="Opsional..."
                                        />
                                        <Button type="submit" disabled={form.processing}>
                                            <Plus className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Daftar Ketidakhadiran */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Daftar Ketidakhadiran ({ketidakhadiran.length} dari {daftarSiswa.length} siswa)
                        </CardTitle>
                        <CardDescription>
                            {absensi?.libur
                                ? 'Hari ini ditandai sebagai HARI LIBUR.'
                                : absensi
                                  ? `Terakhir dicatat oleh: ${absensi.pengisi ?? '-'}`
                                  : 'Belum ada input absensi untuk tanggal ini.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b bg-muted/50 text-left">
                                <tr>
                                    <th className="p-3">NIS</th>
                                    <th className="p-3">Nama Siswa</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Keterangan</th>
                                    {bolehInput && <th className="p-3 text-right">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {ketidakhadiran.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="p-6 text-center text-muted-foreground">
                                            Tidak ada siswa yang tercatat sakit, izin, atau alfa pada tanggal ini.
                                        </td>
                                    </tr>
                                ) : (
                                    ketidakhadiran.map((k) => (
                                        <tr key={k.id} className="border-b last:border-0">
                                            <td className="p-3">{k.nis}</td>
                                            <td className="p-3 font-medium">{k.nama}</td>
                                            <td className="p-3">
                                                <Badge
                                                    variant={k.status === 'alfa' ? 'destructive' : 'secondary'}
                                                    className="uppercase"
                                                >
                                                    {k.status}
                                                </Badge>
                                            </td>
                                            <td className="p-3">{k.keterangan || '-'}</td>
                                            {bolehInput && (
                                                <td className="p-3 text-right">
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        onClick={() => router.delete(`/absensi-siswa/ketidakhadiran/${k.id}`)}
                                                    >
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
                    </>
                )}
            </div>
        </>
    );
}

AbsensiSiswaPage.layout = {
    breadcrumbs: [{ title: 'Absensi Siswa', href: '/absensi-siswa' }],
};
