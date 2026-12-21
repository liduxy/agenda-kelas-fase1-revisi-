import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    BookOpenCheck,
    Bot,
    CalendarClock,
    CalendarDays,
    CheckCircle2,
    ClipboardCheck,
    FileSpreadsheet,
    GraduationCap,
    ShieldCheck,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Auth } from '@/types';

type Props = {
    hariIni: {
        tanggal: string;
        tanggal_iso: string;
        hari: string;
        pekan: 'ganjil' | 'genap' | 'libur';
        keterangan: string | null;
    };
    statistik: {
        total_kelas: number;
        total_guru: number;
        total_siswa: number;
        agenda_bulan_ini: number;
        absensi_hari_ini: number;
    };
    jadwalHariIni: Array<{
        id: number;
        kelas: string;
        kelas_id: number;
        mata_pelajaran: string;
        guru: string;
        jam_ke_mulai: number;
        jam_ke_selesai: number;
        sudah_diisi: boolean;
    }>;
    pengingat: {
        pengingat_bulanan: boolean;
        pengingat_triwulan: boolean;
        pesan_bulanan: string | null;
        pesan_triwulan: string | null;
    };
    agendaKosongWali: Array<{
        tanggal: string;
        hari: string;
        jam_ke_mulai: number;
        jam_ke_selesai: number;
        mata_pelajaran: string;
        guru: string;
    }>;
    kelasWali: { id: number; nama: string } | null;
};

const quickLinks: Array<{
    href: string;
    label: string;
    desc: string;
    icon: LucideIcon;
}> = [
    { href: '/jadwal-kelas', label: 'Jadwal Kelas', desc: 'Jadwal PBM tiap kelas', icon: CalendarDays },
    { href: '/jadwal-guru', label: 'Jadwal Guru', desc: 'Jadwal mengajar guru', icon: CalendarClock },
    { href: '/agenda-kelas', label: 'Agenda Kelas', desc: 'Isi materi & catatan', icon: BookOpenCheck },
    { href: '/absensi-siswa', label: 'Absensi Siswa', desc: 'Daftar hadir harian', icon: ClipboardCheck },
    { href: '/chatbot', label: 'Asisten Chatbot', desc: 'Tanya seputar agenda', icon: Bot },
];

export default function Dashboard({
    hariIni,
    statistik,
    jadwalHariIni,
    pengingat,
    agendaKosongWali,
    kelasWali,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;

    const kartuStatistik: Array<{
        label: string;
        caption: string;
        value: number;
        icon: LucideIcon;
        tone: string;
    }> = [
        {
            label: 'Total Kelas',
            caption: 'Rombongan belajar aktif',
            value: statistik.total_kelas,
            icon: GraduationCap,
            tone: 'bg-primary/10 text-primary ring-primary/15',
        },
        {
            label: 'Total Guru',
            caption: 'Pendidik terdaftar',
            value: statistik.total_guru,
            icon: Users,
            tone: 'bg-sky-500/10 text-sky-700 ring-sky-500/15 dark:text-sky-300',
        },
        {
            label: 'Agenda Bulan Ini',
            caption: 'Catatan kemajuan tercatat',
            value: statistik.agenda_bulan_ini,
            icon: BookOpenCheck,
            tone: 'bg-amber-500/10 text-amber-700 ring-amber-500/15 dark:text-amber-300',
        },
        {
            label: 'Absensi Hari Ini',
            caption: 'Kelas sudah input daftar hadir',
            value: statistik.absensi_hari_ini,
            icon: ClipboardCheck,
            tone: 'bg-violet-500/10 text-violet-700 ring-violet-500/15 dark:text-violet-300',
        },
    ];

    const tautanCepat = [...quickLinks];
    if (auth.user.akses_penuh || auth.user.peran === 'siswa') {
        tautanCepat.splice(4, 0, {
            href: '/rekap',
            label: auth.user.peran === 'siswa' ? 'Rekap Kelas' : 'Rekap & Cetak PDF',
            desc: 'Rekap agenda & absensi',
            icon: FileSpreadsheet,
        });
    }

    const badgePekan =
        hariIni.pekan === 'libur'
            ? `Libur (${hariIni.keterangan ?? 'Akhir Pekan'})`
            : `Pekan ${hariIni.pekan.toUpperCase()}`;

    return (
        <>
            <Head title="Beranda — Agenda Kelas SMKN 1 Kawali" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-7">
                {/* Hero sambutan */}
                <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-6 shadow-soft md:p-7">
                    <div className="pointer-events-none absolute inset-0 bg-hero-glow" />
                    <div
                        aria-hidden
                        className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full border border-primary/10"
                    />
                    <div className="relative flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-0 space-y-3">
                            <span className="eyebrow">Beranda</span>
                            <h1 className="page-title text-2xl md:text-[28px]">
                                Selamat datang, {auth.user.nama}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-2.5 py-1">
                                    <CalendarDays className="h-3.5 w-3.5 text-primary" />
                                    {hariIni.tanggal}
                                </span>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-2.5 py-1">
                                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                                    Peran: {auth.user.peran_label}
                                </span>
                                {kelasWali && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-2.5 py-1">
                                        Wali Kelas {kelasWali.nama}
                                    </span>
                                )}
                                {auth.user.kelas_siswa && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-2.5 py-1">
                                        Kelas {auth.user.kelas_siswa.nama}
                                    </span>
                                )}
                            </div>
                        </div>
                        <Badge
                            variant={hariIni.pekan === 'libur' ? 'secondary' : 'default'}
                            className="gap-1.5 px-3 py-1 text-[11px] tracking-wide uppercase"
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                            {badgePekan}
                        </Badge>
                    </div>
                </section>

                {(pengingat.pengingat_bulanan || pengingat.pengingat_triwulan) && (
                    <div className="space-y-2.5">
                        {pengingat.pesan_bulanan && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/80 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/25 dark:text-amber-100">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                                        <AlertTriangle className="h-4 w-4" />
                                    </span>
                                    <span>{pengingat.pesan_bulanan}</span>
                                </div>
                                <Button size="sm" variant="outline" className="bg-transparent" asChild>
                                    <Link href="/rekap">Buka Rekap</Link>
                                </Button>
                            </div>
                        )}
                        {pengingat.pesan_triwulan && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300/70 bg-red-50/80 px-4 py-3 text-sm text-red-950 dark:border-red-900/70 dark:bg-red-950/25 dark:text-red-100">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300">
                                        <AlertTriangle className="h-4 w-4" />
                                    </span>
                                    <span>{pengingat.pesan_triwulan}</span>
                                </div>
                                <Button size="sm" variant="outline" className="bg-transparent" asChild>
                                    <Link href="/rekap?rentang=triwulan">Rekap 3 Bulan</Link>
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {kartuStatistik.map(({ label, caption, value, icon: Icon, tone }) => (
                        <Card
                            key={label}
                            className="group relative overflow-hidden py-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift"
                        >
                            <CardContent className="flex items-start justify-between gap-3 px-5">
                                <div className="min-w-0 space-y-1.5">
                                    <p className="text-xs font-medium text-muted-foreground">{label}</p>
                                    <p className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">
                                        {value}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground/85">{caption}</p>
                                </div>
                                <div
                                    className={cn(
                                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-105',
                                        tone,
                                    )}
                                >
                                    <Icon className="h-[18px] w-[18px]" />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card className="overflow-hidden">
                        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-0">
                            <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <CalendarDays className="h-[18px] w-[18px]" />
                                </span>
                                <div className="space-y-0.5">
                                    <CardTitle className="text-base">
                                        Jadwal Hari Ini ({hariIni.hari})
                                    </CardTitle>
                                    <CardDescription>
                                        Menampilkan jadwal sesuai pekan aktif ({hariIni.pekan})
                                    </CardDescription>
                                </div>
                            </div>
                            <Button size="sm" variant="outline" asChild>
                                <Link href="/agenda-kelas">Isi Agenda</Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {jadwalHariIni.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-background/40 px-4 py-8 text-center">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                        <CalendarDays className="h-4 w-4" />
                                    </span>
                                    <p className="text-sm text-muted-foreground">
                                        Tidak ada jadwal PBM hari ini.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {jadwalHariIni.map((j) => (
                                        <div
                                            key={j.id}
                                            className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/50 p-3 text-sm transition-colors hover:border-primary/30 hover:bg-accent/40"
                                        >
                                            <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-muted/80 text-[10px] leading-none text-muted-foreground">
                                                <span className="text-[13px] font-semibold text-foreground tabular-nums">
                                                    {j.jam_ke_mulai}
                                                </span>
                                                <span className="mt-0.5">–{j.jam_ke_selesai}</span>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="truncate font-medium">
                                                    {j.mata_pelajaran}
                                                </div>
                                                <div className="truncate text-xs text-muted-foreground">
                                                    Kelas {j.kelas} &bull; {j.guru}
                                                </div>
                                            </div>
                                            {j.sudah_diisi ? (
                                                <Badge
                                                    variant="secondary"
                                                    className="shrink-0 gap-1 border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                >
                                                    <CheckCircle2 className="h-3 w-3" /> Terisi
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="shrink-0">
                                                    Belum diisi
                                                </Badge>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="overflow-hidden">
                        <CardHeader className="flex-row items-center gap-3 pb-0">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                {kelasWali ? (
                                    <AlertTriangle className="h-[18px] w-[18px]" />
                                ) : (
                                    <BookOpenCheck className="h-[18px] w-[18px]" />
                                )}
                            </span>
                            <div className="min-w-0 space-y-0.5">
                                <CardTitle className="truncate text-base">
                                    {kelasWali
                                        ? `Kolom Agenda Kosong — ${kelasWali.nama}`
                                        : 'Pintasan Cepat'}
                                </CardTitle>
                                <CardDescription>
                                    {kelasWali
                                        ? 'Slot jadwal bulan ini yang belum memiliki catatan agenda'
                                        : 'Akses langsung fitur utama Buku Administrasi Kelas'}
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {kelasWali ? (
                                agendaKosongWali.length === 0 ? (
                                    <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                                        Semua slot jadwal kelas {kelasWali.nama} bulan ini sudah terisi.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {agendaKosongWali.map((k, idx) => (
                                            <div
                                                key={idx}
                                                className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3 text-sm transition-colors hover:border-amber-300 dark:border-amber-900/70 dark:bg-amber-950/15"
                                            >
                                                <div className="min-w-0">
                                                    <div className="truncate font-medium">
                                                        {k.hari}, {k.tanggal}{' '}
                                                        <span className="text-xs font-normal text-muted-foreground">
                                                            (Jam {k.jam_ke_mulai}–{k.jam_ke_selesai})
                                                        </span>
                                                    </div>
                                                    <div className="truncate text-xs text-muted-foreground">
                                                        {k.mata_pelajaran} &bull; {k.guru}
                                                    </div>
                                                </div>
                                                <Button size="sm" variant="outline" asChild>
                                                    <Link
                                                        href={`/agenda-perwalian?kelas_id=${kelasWali.id}&tanggal=${k.tanggal}`}
                                                    >
                                                        Pantau
                                                    </Link>
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )
                            ) : (
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {tautanCepat.map(({ href, label, desc, icon: Icon }) => (
                                        <Link
                                            key={href}
                                            href={href}
                                            className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background/50 p-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-accent/50 hover:shadow-soft"
                                        >
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                                <Icon className="h-4 w-4" />
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block truncate text-[13px] font-medium">
                                                    {label}
                                                </span>
                                                <span className="block truncate text-[11px] text-muted-foreground">
                                                    {desc}
                                                </span>
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Beranda', href: '/dashboard' }],
};
