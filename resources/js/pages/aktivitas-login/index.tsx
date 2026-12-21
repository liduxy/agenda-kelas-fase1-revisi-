import { Head, router, usePage } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    CheckCircle2,
    LogOut,
    MonitorSmartphone,
    RotateCcw,
    Search,
    ShieldCheck,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Auth } from '@/types';

type AktivitasItem = {
    id: number;
    pengguna_id: number | null;
    nama_pengguna: string;
    email: string | null;
    jabatan: string | null;
    peran: string | null;
    label_peran: string;
    status: 'berhasil' | 'keluar' | 'gagal' | string;
    alamat_ip: string;
    peramban: string;
    agen_pengguna: string | null;
    waktu_format: string;
    waktu_relatif: string;
};

type SesiAktifItem = {
    pengguna_id: number;
    nama: string;
    email: string;
    jabatan: string | null;
    peran: string;
    label_peran: string;
    alamat_ip: string;
    peramban: string;
    terakhir_aktif: string;
};

type PaginatorLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type Props = {
    daftarAktivitas: {
        data: AktivitasItem[];
        current_page: number;
        last_page: number;
        total: number;
        from: number | null;
        to: number | null;
        links: PaginatorLink[];
    };
    sesiAktif: SesiAktifItem[];
    statistik: {
        sesi_aktif: number;
        login_hari_ini: number;
        pengguna_unik_hari_ini: number;
        gagal_hari_ini: number;
        per_peran_hari_ini: Record<string, number>;
    };
    opsiPeran: Array<{ value: string; label: string }>;
    filter: {
        cari: string;
        peran: string;
        status: string;
        tanggal: string;
        hanya_saya: boolean;
    };
};

function gayaBadgePeran(peran: string | null): string {
    switch (peran) {
        case 'developer':
            return 'border-violet-300 bg-violet-50 text-violet-900 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200';
        case 'admin':
            return 'border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200';
        case 'pimpinan':
            return 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200';
        case 'guru':
            return 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200';
        case 'siswa':
            return 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200';
        default:
            return 'border-slate-300 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200';
    }
}

export default function AktivitasLoginPage({
    daftarAktivitas,
    sesiAktif,
    statistik,
    opsiPeran,
    filter,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const [cari, setCari] = useState(filter.cari);

    const terapkanFilter = (patch: Record<string, string | number | null>) => {
        router.get(
            '/aktivitas-login',
            {
                cari,
                peran: filter.peran,
                status: filter.status,
                tanggal: filter.tanggal,
                hanya_saya: filter.hanya_saya ? 1 : '',
                ...patch,
            },
            { preserveState: true, replace: true },
        );
    };

    const resetFilter = () => {
        setCari('');
        router.get('/aktivitas-login', {}, { preserveState: false, replace: true });
    };

    return (
        <>
            <Head title="Aktivitas Login" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="page-title">Aktivitas Login Pengguna</h1>
                        <p className="text-sm text-muted-foreground">
                            Rekam jejak autentikasi dan sesi aktif untuk seluruh peran pengguna (Developer, Admin TU, Pimpinan, Guru, dan Siswa)
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant={filter.hanya_saya ? 'default' : 'outline'}
                            onClick={() => terapkanFilter({ hanya_saya: filter.hanya_saya ? '' : 1 })}
                        >
                            {filter.hanya_saya ? 'Menampilkan: Aktivitas Saya' : 'Filter Aktivitas Saya'}
                        </Button>
                        {(filter.cari || filter.peran || filter.status || filter.tanggal || filter.hanya_saya) && (
                            <Button type="button" size="sm" variant="ghost" onClick={resetFilter}>
                                <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset
                            </Button>
                        )}
                    </div>
                </div>

                {/* Kartu Ringkasan */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardDescription>Sedang Online (Sesi Aktif)</CardDescription>
                            <Activity className="h-4 w-4 text-emerald-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{statistik.sesi_aktif} Akun</div>
                            <p className="text-xs text-muted-foreground">Memiliki sesi aktif saat ini</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardDescription>Login Berhasil Hari Ini</CardDescription>
                            <ShieldCheck className="h-4 w-4 text-primary" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{statistik.login_hari_ini} Kali</div>
                            <p className="text-xs text-muted-foreground">
                                Guru: {statistik.per_peran_hari_ini.guru ?? 0} &bull; Siswa:{' '}
                                {statistik.per_peran_hari_ini.siswa ?? 0} &bull; Staf/Pimpinan:{' '}
                                {(statistik.per_peran_hari_ini.admin ?? 0) +
                                    (statistik.per_peran_hari_ini.pimpinan ?? 0) +
                                    (statistik.per_peran_hari_ini.developer ?? 0)}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardDescription>Pengguna Unik Hari Ini</CardDescription>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{statistik.pengguna_unik_hari_ini} Pengguna</div>
                            <p className="text-xs text-muted-foreground">Masuk minimal satu kali hari ini</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardDescription>Percobaan Gagal Hari Ini</CardDescription>
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{statistik.gagal_hari_ini} Percobaan</div>
                            <p className="text-xs text-muted-foreground">Kesalahan email atau kata sandi</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Daftar Sesi Sedang Aktif */}
                {sesiAktif.length > 0 && (
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                Pengguna yang Sedang Aktif Saat Ini ({sesiAktif.length})
                            </CardTitle>
                            <CardDescription>
                                Daftar sesi pengguna yang masih aktif dalam rentang masa sesi aplikasi.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                {sesiAktif.map((s) => (
                                    <div
                                        key={s.pengguna_id}
                                        className="flex flex-col justify-between gap-1.5 rounded-lg border bg-muted/20 p-3 text-xs"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="truncate font-semibold text-sm text-foreground">
                                                    {s.nama}
                                                    {s.pengguna_id === auth.user.id && (
                                                        <span className="ml-1.5 text-[11px] font-normal text-primary">
                                                            (Anda)
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="truncate text-muted-foreground">{s.email}</div>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-semibold capitalize ${gayaBadgePeran(s.peran)}`}
                                            >
                                                {s.peran}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 border-t pt-1.5 text-[11px] text-muted-foreground">
                                            <span className="truncate">
                                                {s.peramban} ({s.alamat_ip})
                                            </span>
                                            <span className="shrink-0 font-medium text-emerald-700 dark:text-emerald-400">
                                                {s.terakhir_aktif}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Panel Filter Riwayat */}
                <Card>
                    <CardContent className="flex flex-wrap items-end gap-3 pt-6">
                        <div className="min-w-[190px]">
                            <Label>Filter Peran (Role)</Label>
                            <select
                                className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={filter.peran}
                                onChange={(e) => terapkanFilter({ peran: e.target.value })}
                            >
                                <option value="">Semua Peran</option>
                                {opsiPeran.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="min-w-[165px]">
                            <Label>Status Aktivitas</Label>
                            <select
                                className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={filter.status}
                                onChange={(e) => terapkanFilter({ status: e.target.value })}
                            >
                                <option value="">Semua Status</option>
                                <option value="berhasil">Berhasil Masuk</option>
                                <option value="keluar">Keluar (Logout)</option>
                                <option value="gagal">Gagal Masuk</option>
                            </select>
                        </div>

                        <div className="min-w-[155px]">
                            <Label>Tanggal</Label>
                            <Input
                                type="date"
                                className="mt-1"
                                value={filter.tanggal}
                                onChange={(e) => terapkanFilter({ tanggal: e.target.value })}
                            />
                        </div>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                terapkanFilter({ cari });
                            }}
                            className="flex min-w-[230px] flex-1 gap-2"
                        >
                            <Input
                                value={cari}
                                onChange={(e) => setCari(e.target.value)}
                                placeholder="Cari nama, email, IP, jabatan, atau peramban..."
                            />
                            <Button type="submit" variant="secondary">
                                <Search className="h-4 w-4" />
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Tabel Riwayat Aktivitas Login */}
                <Card>
                    <CardHeader className="border-b py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <CardTitle className="text-base">
                                Riwayat Aktivitas Login ({daftarAktivitas.total} catatan)
                            </CardTitle>
                            {daftarAktivitas.from && daftarAktivitas.to && (
                                <span className="text-xs text-muted-foreground">
                                    Menampilkan {daftarAktivitas.from}–{daftarAktivitas.to} dari {daftarAktivitas.total}
                                </span>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="overflow-x-auto p-0">
                        <table className="w-full text-sm">
                            <thead className="border-b bg-muted/50 text-left">
                                <tr>
                                    <th className="p-3">Waktu</th>
                                    <th className="p-3">Pengguna</th>
                                    <th className="p-3">Peran (Role)</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Perangkat & Peramban</th>
                                    <th className="p-3">Alamat IP</th>
                                </tr>
                            </thead>
                            <tbody>
                                {daftarAktivitas.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="p-8 text-center text-muted-foreground">
                                            Belum ada catatan aktivitas login yang sesuai dengan filter ini.
                                        </td>
                                    </tr>
                                ) : (
                                    daftarAktivitas.data.map((item) => (
                                        <tr key={item.id} className="border-b last:border-0 hover:bg-muted/30">
                                            <td className="p-3 whitespace-nowrap">
                                                <div className="font-medium">{item.waktu_format}</div>
                                                <div className="text-xs text-muted-foreground">{item.waktu_relatif}</div>
                                            </td>
                                            <td className="p-3">
                                                <div className="font-medium">
                                                    {item.nama_pengguna}
                                                    {item.pengguna_id === auth.user.id && (
                                                        <span className="ml-1.5 text-xs font-normal text-primary">
                                                            (Anda)
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {item.email ?? '-'}
                                                    {item.jabatan ? ` • ${item.jabatan}` : ''}
                                                </div>
                                            </td>
                                            <td className="p-3">
                                                <span
                                                    className={`inline-flex rounded border px-2 py-0.5 text-xs font-medium ${gayaBadgePeran(item.peran)}`}
                                                >
                                                    {item.label_peran}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                {item.status === 'berhasil' && (
                                                    <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                                                        <CheckCircle2 className="mr-1 h-3 w-3" /> Berhasil Masuk
                                                    </Badge>
                                                )}
                                                {item.status === 'keluar' && (
                                                    <Badge variant="secondary">
                                                        <LogOut className="mr-1 h-3 w-3" /> Keluar
                                                    </Badge>
                                                )}
                                                {item.status === 'gagal' && (
                                                    <Badge variant="destructive">
                                                        <AlertTriangle className="mr-1 h-3 w-3" /> Gagal Masuk
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="p-3">
                                                <div
                                                    className="inline-flex items-center gap-1.5 text-xs"
                                                    title={item.agen_pengguna ?? undefined}
                                                >
                                                    <MonitorSmartphone className="h-3.5 w-3.5 text-muted-foreground" />
                                                    <span>{item.peramban}</span>
                                                </div>
                                            </td>
                                            <td className="p-3 font-mono text-xs text-muted-foreground">
                                                {item.alamat_ip}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        {/* Navigasi Halaman */}
                        {daftarAktivitas.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-end gap-1 border-t p-3">
                                {daftarAktivitas.links.map((lnk, idx) => {
                                    const labelBersih = lnk.label
                                        .replace('&laquo; Previous', '← Sebelumnya')
                                        .replace('Next &raquo;', 'Berikutnya →')
                                        .replace('&laquo;', '←')
                                        .replace('&raquo;', '→');
                                    return (
                                        <Button
                                            key={idx}
                                            type="button"
                                            size="sm"
                                            variant={lnk.active ? 'default' : 'outline'}
                                            disabled={!lnk.url}
                                            onClick={() => {
                                                if (lnk.url) {
                                                    router.get(lnk.url, {}, { preserveState: true });
                                                }
                                            }}
                                        >
                                            {labelBersih}
                                        </Button>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

AktivitasLoginPage.layout = {
    breadcrumbs: [{ title: 'Aktivitas Login', href: '/aktivitas-login' }],
};
