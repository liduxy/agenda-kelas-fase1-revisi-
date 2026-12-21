import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BookOpen,
    Building2,
    CalendarDays,
    Clock,
    GraduationCap,
    LayoutGrid,
    LogIn,
    Printer,
    Search,
    Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
    bangunSelBarisAsc,
    DAFTAR_HARI_ASC,
    JAM_LIST_ASC,
    type JamInfoAsc,
    MatriksJadwalAsc,
    type SlotMatriksAsc,
    warnaMapelAsc,
} from '@/components/matriks-jadwal-asc';
import { NotifikasiMenu } from '@/components/notifikasi-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Auth } from '@/types';

type KelasRingkas = {
    id: number;
    nama: string;
    tingkat: string;
    program_id: number;
    program_kode: string | null;
    wali_kelas_id?: number | null;
    wali_kelas: string | null;
    sedang_pkl?: boolean;
};

type Props = {
    hariIni: { tanggal: string; hari_ke: number; pekan: 'ganjil' | 'genap' | 'libur'; keterangan: string | null };
    semester: { label: string; tahun_ajaran: string; jenis: string } | null;
    statistik: {
        total_kelas: number;
        kelas_pkl?: number;
        kelas_pbm_aktif?: number;
        total_guru: number;
        total_ruang?: number;
        total_program: number;
        total_slot: number;
    };
    daftarProgram: Array<{ id: number; kode: string; nama: string }>;
    daftarKelas: KelasRingkas[];
    daftarGuru: Array<{ id: number; kode_guru: string | null; nama: string }>;
    daftarRuang: string[];
    kelasTerpilih: KelasRingkas | null;
    guruTerpilih: { id: number; kode_guru: string | null; nama: string } | null;
    ruangTerpilih: string | null;
    slotJadwal: SlotMatriksAsc[];
    jamPelajaran: Record<string, JamInfoAsc[]>;
    filter: {
        mode: 'harian' | 'semua' | 'kelas' | 'guru' | 'ruang';
        pekan: 'ganjil' | 'genap';
        kelas_id: number | null;
        guru_id: number | null;
        ruang?: string | null;
        hari: number;
        program_id: number | null;
        lihat_asli?: boolean;
        cari: string;
    };
};

export default function Welcome({
    hariIni,
    semester,
    statistik,
    daftarProgram,
    daftarKelas,
    daftarGuru,
    daftarRuang = [],
    kelasTerpilih,
    guruTerpilih,
    ruangTerpilih,
    slotJadwal,
    jamPelajaran,
    filter,
}: Props) {
    const { auth, urlAplikasiPkl } = usePage<{ auth?: Auth | null; urlAplikasiPkl?: string | null }>().props;
    const [cari, setCari] = useState(filter.cari);

    const terapkan = (patch: Record<string, string | number | null>) => {
        router.get(
            '/',
            {
                mode: filter.mode,
                pekan: filter.pekan,
                kelas_id: filter.kelas_id ?? '',
                guru_id: filter.guru_id ?? '',
                ruang: filter.ruang ?? '',
                hari: filter.hari,
                program_id: filter.program_id ?? '',
                lihat_asli: filter.lihat_asli ? 1 : '',
                cari,
                ...patch,
            },
            { preserveState: true, replace: true },
        );
    };

    const bukaJadwalKelas = (idKelas: number) => {
        terapkan({ mode: 'kelas', kelas_id: idKelas, program_id: '', cari: '' });
    };

    const bukaJadwalGuru = (idGuru: number) => {
        terapkan({ mode: 'guru', guru_id: idGuru, cari: '' });
    };

    const bukaJadwalRuang = (namaRuang: string) => {
        terapkan({ mode: 'ruang', ruang: namaRuang, cari: '' });
    };

    const jamHeader = useMemo(() => {
        const refHari = filter.mode === 'harian' ? String(filter.hari) : '2';
        const list = jamPelajaran[refHari] ?? jamPelajaran['1'] ?? [];
        const map: Record<number, JamInfoAsc> = {};
        for (const item of list) {
            map[item.jam_ke] = item;
        }
        return map;
    }, [jamPelajaran, filter.mode, filter.hari]);

    // Kelompokkan slot berdasarkan kelas_id untuk mode 'harian' dan 'semua'
    const daftarKelasBesertaSlot = useMemo(() => {
        if (filter.mode !== 'harian' && filter.mode !== 'semua') return [];
        const byKelas = new Map<number, SlotMatriksAsc[]>();
        for (const s of slotJadwal) {
            const arr = byKelas.get(s.kelas_id) ?? [];
            arr.push(s);
            byKelas.set(s.kelas_id, arr);
        }
        const q = cari.trim().toLowerCase();
        return daftarKelas
            .filter((k) => {
                if (!q) return true;
                if (k.nama.toLowerCase().includes(q) || (k.wali_kelas ?? '').toLowerCase().includes(q)) {
                    return true;
                }
                return byKelas.has(k.id);
            })
            .map((k) => ({ kelas: k, slots: byKelas.get(k.id) ?? [] }));
    }, [filter.mode, slotJadwal, daftarKelas, cari]);

    const hariAktifObj = DAFTAR_HARI_ASC.find((h) => h.id === filter.hari) ?? DAFTAR_HARI_ASC[0];

    return (
        <>
            <Head title="Jadwal PBM — SMK Negeri 1 Kawali" />

            <div className="min-h-screen bg-background bg-paper-grid text-foreground">
                {/* Header Publik */}
                <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md print:hidden">
                    <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/25">
                                <GraduationCap className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="text-[15px] font-semibold tracking-tight leading-tight">
                                    SMK Negeri 1 Kawali — Jadwal PBM & Buku Agenda Kelas
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {semester?.label ?? 'Tahun Ajaran 2026/2027'} &bull; {hariIni.tanggal}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Badge
                                variant={hariIni.pekan === 'genap' ? 'default' : 'secondary'}
                                className="gap-1.5 px-3 py-1 text-[11px] font-semibold tracking-wide uppercase"
                            >
                                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                                {hariIni.pekan === 'libur'
                                    ? 'Hari Libur'
                                    : `Minggu Ini: Pekan ${hariIni.pekan}`}
                            </Badge>
                            <Button size="sm" variant="outline" onClick={() => window.print()}>
                                <Printer className="mr-1.5 h-4 w-4" /> Cetak
                            </Button>
                            {auth?.user ? (
                                <>
                                    <NotifikasiMenu />
                                    <Button size="sm" asChild>
                                        <Link href="/dashboard">
                                            <LayoutGrid className="mr-1.5 h-4 w-4" /> Dasbor ({auth.user.nama.split(' ')[0]})
                                        </Link>
                                    </Button>
                                </>
                            ) : (
                                <Button size="sm" asChild>
                                    <Link href="/login">
                                        <LogIn className="mr-1.5 h-4 w-4" /> Masuk
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </div>
                </header>

                <main className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-6 md:px-6">
                    {/* Ringkasan Singkat Terkorelasi */}
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardDescription>Status Pekan Aktif</CardDescription>
                                <CalendarDays className="h-4 w-4 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-xl font-bold uppercase">Pekan {filter.pekan}</div>
                                <p className="text-xs text-muted-foreground">
                                    Tersinkronisasi langsung dengan Agenda Kelas
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardDescription>Rombongan Belajar</CardDescription>
                                <GraduationCap className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-xl font-bold">{statistik.total_kelas} Kelas</div>
                                <p className="text-xs text-muted-foreground">
                                    {statistik.kelas_pbm_aktif ?? statistik.total_kelas} PBM Aktif &bull;{' '}
                                    {statistik.kelas_pkl ?? 0} Sedang PKL
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardDescription>Guru & Wali Kelas</CardDescription>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-xl font-bold">{statistik.total_guru} Guru</div>
                                <p className="text-xs text-muted-foreground">
                                    Klik nama guru di sel jadwal untuk korelasi
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardDescription>Slot & Ruangan PBM</CardDescription>
                                <BookOpen className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-xl font-bold">{statistik.total_slot} Blok</div>
                                <p className="text-xs text-muted-foreground">
                                    Tersebar di {statistik.total_ruang ?? daftarRuang.length} ruang/lab/bengkel
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Panel Filter & Mode Tampilan aSc */}
                    <Card className="print:hidden">
                        <CardContent className="space-y-4 pt-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                {/* Tab Mode aSc */}
                                <div className="flex flex-wrap gap-1.5">
                                    <Button
                                        size="sm"
                                        variant={filter.mode === 'harian' ? 'default' : 'outline'}
                                        onClick={() => terapkan({ mode: 'harian' })}
                                    >
                                        Rekap Semua Kelas (Per Hari)
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={filter.mode === 'semua' ? 'default' : 'outline'}
                                        onClick={() => terapkan({ mode: 'semua' })}
                                    >
                                        Matriks Semua Kelas (Senin–Jumat)
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={filter.mode === 'kelas' ? 'default' : 'outline'}
                                        onClick={() => terapkan({ mode: 'kelas' })}
                                    >
                                        Matriks Per Kelas
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={filter.mode === 'guru' ? 'default' : 'outline'}
                                        onClick={() => terapkan({ mode: 'guru' })}
                                    >
                                        Matriks Per Guru
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={filter.mode === 'ruang' ? 'default' : 'outline'}
                                        onClick={() => terapkan({ mode: 'ruang' })}
                                    >
                                        <Building2 className="mr-1 h-3.5 w-3.5" /> Matriks Per Ruang
                                    </Button>
                                </div>

                                {/* Toggle Pekan Genap / Ganjil */}
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-medium text-muted-foreground">Pekan:</span>
                                    <Button
                                        size="sm"
                                        variant={filter.pekan === 'genap' ? 'default' : 'outline'}
                                        onClick={() => terapkan({ pekan: 'genap' })}
                                    >
                                        Pekan Genap {hariIni.pekan === 'genap' ? '(Sekarang)' : ''}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={filter.pekan === 'ganjil' ? 'default' : 'outline'}
                                        onClick={() => terapkan({ pekan: 'ganjil' })}
                                    >
                                        Pekan Ganjil {hariIni.pekan === 'ganjil' ? '(Sekarang)' : ''}
                                    </Button>
                                </div>
                            </div>

                            {/* Filter Kontekstual */}
                            <div className="flex flex-wrap items-end gap-3">
                                {(filter.mode === 'harian' || filter.mode === 'semua' || filter.mode === 'kelas') && (
                                    <div className="min-w-[175px]">
                                        <Label className="text-xs">Program Keahlian</Label>
                                        <select
                                            className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                            value={filter.program_id ?? ''}
                                            onChange={(e) => terapkan({ program_id: e.target.value, kelas_id: '' })}
                                        >
                                            <option value="">Semua Program ({statistik.total_kelas} Kelas)</option>
                                            {daftarProgram.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.kode} — {p.nama}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {filter.mode === 'kelas' && (
                                    <div className="min-w-[250px]">
                                        <Label className="text-xs">Pilih Kelas</Label>
                                        <select
                                            className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                            value={filter.kelas_id ?? ''}
                                            onChange={(e) => terapkan({ kelas_id: e.target.value })}
                                        >
                                            {daftarKelas.map((k) => (
                                                <option key={k.id} value={k.id}>
                                                    {k.nama}
                                                    {k.sedang_pkl ? ' (Sedang PKL)' : ''}{' '}
                                                    {k.wali_kelas ? `— ${k.wali_kelas}` : ''}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {filter.mode === 'guru' && (
                                    <div className="min-w-[270px]">
                                        <Label className="text-xs">Pilih Guru</Label>
                                        <select
                                            className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                            value={filter.guru_id ?? ''}
                                            onChange={(e) => terapkan({ guru_id: e.target.value })}
                                        >
                                            {daftarGuru.map((g) => (
                                                <option key={g.id} value={g.id}>
                                                    {g.kode_guru ? `[${g.kode_guru}] ` : ''}
                                                    {g.nama}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {filter.mode === 'ruang' && (
                                    <div className="min-w-[250px]">
                                        <Label className="text-xs">Pilih Ruang / Lab / Bengkel</Label>
                                        <select
                                            className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                            value={filter.ruang ?? ruangTerpilih ?? ''}
                                            onChange={(e) => terapkan({ ruang: e.target.value })}
                                        >
                                            {daftarRuang.map((r) => (
                                                <option key={r} value={r}>
                                                    {r}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {filter.mode === 'harian' && (
                                    <div>
                                        <Label className="text-xs">Hari</Label>
                                        <div className="mt-1 flex flex-wrap gap-1">
                                            {DAFTAR_HARI_ASC.map((h) => (
                                                <Button
                                                    key={h.id}
                                                    type="button"
                                                    size="sm"
                                                    variant={filter.hari === h.id ? 'default' : 'outline'}
                                                    onClick={() => terapkan({ hari: h.id })}
                                                >
                                                    {h.nama}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        terapkan({ cari });
                                    }}
                                    className="flex min-w-[220px] flex-1 gap-2"
                                >
                                    <Input
                                        value={cari}
                                        onChange={(e) => setCari(e.target.value)}
                                        placeholder="Cari kelas, mapel, guru, atau ruang..."
                                    />
                                    <Button type="submit" variant="secondary">
                                        <Search className="h-4 w-4" />
                                    </Button>
                                </form>
                            </div>

                            {/* Navigasi Cepat Daftar Kelas dalam Mode Per Kelas */}
                            {filter.mode === 'kelas' && daftarKelas.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1 border-t pt-3">
                                    <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                                        Lompat Kelas:
                                    </span>
                                    {daftarKelas.map((k) => (
                                        <button
                                            key={k.id}
                                            type="button"
                                            onClick={() => terapkan({ kelas_id: k.id })}
                                            className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                                kelasTerpilih?.id === k.id
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'bg-background hover:bg-muted'
                                            }`}
                                        >
                                            {k.nama}
                                            {k.sedang_pkl ? ' • PKL' : ''}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* 1. MODE MATRIKS SEMUA KELAS (SENIN–JUMAT PER KELAS) */}
                    {filter.mode === 'semua' ? (
                        <div className="flex flex-col gap-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-4 py-3">
                                <div>
                                    <h2 className="text-base font-bold">
                                        Matriks aSc Seluruh Kelas ({daftarKelasBesertaSlot.length} Kelas) — Pekan{' '}
                                        <span className="uppercase">{filter.pekan}</span>
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Klik nama guru atau ruangan di dalam kotak jadwal untuk langsung melihat jadwal guru/ruangan yang bersangkutan.
                                    </p>
                                </div>
                                <Button
                                    size="sm"
                                    variant={filter.lihat_asli ? 'default' : 'outline'}
                                    onClick={() => terapkan({ lihat_asli: filter.lihat_asli ? '' : 1 })}
                                >
                                    {filter.lihat_asli ? 'Tampilkan Status PKL Kelas XII' : 'Lihat Mapel Asli Kelas XII (Pra-PKL)'}
                                </Button>
                            </div>

                            {daftarKelasBesertaSlot.map(({ kelas, slots }) => (
                                <Card key={kelas.id} className="overflow-hidden">
                                    <CardHeader className="border-b bg-muted/40 py-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <CardTitle className="text-base">
                                                    <button
                                                        type="button"
                                                        onClick={() => bukaJadwalKelas(kelas.id)}
                                                        className="hover:text-primary hover:underline"
                                                    >
                                                        Kelas {kelas.nama}
                                                    </button>
                                                </CardTitle>
                                                {kelas.program_kode && (
                                                    <Badge variant="secondary" className="text-[11px]">
                                                        {kelas.program_kode}
                                                    </Badge>
                                                )}
                                                {kelas.sedang_pkl && (
                                                    <Badge className="bg-sky-600 text-[11px] text-white">
                                                        Sedang PKL
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {kelas.wali_kelas ? (
                                                    <>
                                                        Wali Kelas:{' '}
                                                        {kelas.wali_kelas_id ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => bukaJadwalGuru(kelas.wali_kelas_id!)}
                                                                className="font-semibold text-foreground hover:text-primary hover:underline"
                                                            >
                                                                {kelas.wali_kelas}
                                                            </button>
                                                        ) : (
                                                            <strong className="text-foreground">{kelas.wali_kelas}</strong>
                                                        )}
                                                    </>
                                                ) : (
                                                    'Wali Kelas belum diatur'
                                                )}
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-0">
                                        <MatriksJadwalAsc
                                            mode="kelas"
                                            slots={slots}
                                            jamHeader={jamHeader}
                                            hariIniKe={hariIni.hari_ke}
                                            urlAplikasiPkl={urlAplikasiPkl}
                                            onPilihGuru={bukaJadwalGuru}
                                            onPilihRuang={bukaJadwalRuang}
                                        />
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        /* 2. MODE REKAP HARIAN SEMUA KELAS, PER KELAS, PER GURU, & PER RUANG */
                        <Card className="overflow-hidden">
                            <CardHeader className="border-b bg-muted/40 py-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <CardTitle className="text-lg">
                                            {filter.mode === 'kelas' && (
                                                <>
                                                    Jadwal Kelas {kelasTerpilih?.nama ?? '-'} — Pekan{' '}
                                                    <span className="uppercase">{filter.pekan}</span>
                                                </>
                                            )}
                                            {filter.mode === 'guru' && (
                                                <>
                                                    Jadwal Guru:{' '}
                                                    {guruTerpilih?.kode_guru ? `[${guruTerpilih.kode_guru}] ` : ''}
                                                    {guruTerpilih?.nama ?? '-'} — Pekan{' '}
                                                    <span className="uppercase">{filter.pekan}</span>
                                                </>
                                            )}
                                            {filter.mode === 'ruang' && (
                                                <>
                                                    Pemakaian Ruang: {ruangTerpilih ?? '-'} — Pekan{' '}
                                                    <span className="uppercase">{filter.pekan}</span>
                                                </>
                                            )}
                                            {filter.mode === 'harian' && (
                                                <>
                                                    Rekap Jadwal Hari {hariAktifObj.nama} (Semua Kelas) — Pekan{' '}
                                                    <span className="uppercase">{filter.pekan}</span>
                                                </>
                                            )}
                                        </CardTitle>
                                        <CardDescription className="mt-0.5 flex flex-wrap items-center gap-3">
                                            {filter.mode === 'kelas' && kelasTerpilih?.wali_kelas && (
                                                <span>
                                                    Wali Kelas:{' '}
                                                    {kelasTerpilih.wali_kelas_id ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => bukaJadwalGuru(kelasTerpilih.wali_kelas_id!)}
                                                            className="font-semibold text-foreground hover:text-primary hover:underline"
                                                        >
                                                            {kelasTerpilih.wali_kelas}
                                                        </button>
                                                    ) : (
                                                        <strong>{kelasTerpilih.wali_kelas}</strong>
                                                    )}
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="h-3.5 w-3.5" />
                                                Istirahat 1 (MBG): 09:00–09:45 (Senin 09:15–10:00) &bull; Istirahat 2:
                                                11:45–12:45 (Jumat 11:45–13:00)
                                            </span>
                                            <span className="text-primary font-medium print:hidden">
                                                • Klik nama Kelas / Guru / Ruang untuk berpindah korelasi jadwal
                                            </span>
                                        </CardDescription>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {(filter.mode === 'harian' ||
                                            (filter.mode === 'kelas' && kelasTerpilih?.sedang_pkl)) && (
                                            <Button
                                                size="sm"
                                                variant={filter.lihat_asli ? 'default' : 'outline'}
                                                onClick={() => terapkan({ lihat_asli: filter.lihat_asli ? '' : 1 })}
                                            >
                                                {filter.lihat_asli
                                                    ? 'Tampilkan Status PKL'
                                                    : 'Lihat Mapel Asli (Pra-PKL)'}
                                            </Button>
                                        )}
                                        <Badge variant="outline" className="text-xs">
                                            {semester?.label ?? 'Semester Ganjil 2026/2027'}
                                        </Badge>
                                    </div>
                                </div>
                            </CardHeader>

                            <CardContent className="p-0">
                                {filter.mode === 'harian' ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[1050px] border-collapse text-xs">
                                            <thead>
                                                <tr className="bg-muted/60 text-center">
                                                    <th className="w-32 border p-2 font-semibold">Kelas</th>
                                                    {JAM_LIST_ASC.map((jam) => (
                                                        <th key={jam} className="min-w-[92px] border p-1.5">
                                                            <div className="text-sm font-bold">{jam}</div>
                                                            {jamHeader[jam] && (
                                                                <div className="text-[10px] font-normal text-muted-foreground">
                                                                    {jamHeader[jam].waktu_mulai}–
                                                                    {jamHeader[jam].waktu_selesai}
                                                                </div>
                                                            )}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {daftarKelasBesertaSlot.map(({ kelas, slots }) => {
                                                    const selBaris = bangunSelBarisAsc(
                                                        slots,
                                                        filter.hari,
                                                        hariAktifObj.pembiasaan,
                                                    );
                                                    return (
                                                        <tr key={kelas.id} className="hover:bg-muted/20">
                                                            <td className="border p-2 align-middle">
                                                                <div className="flex items-center gap-1">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => bukaJadwalKelas(kelas.id)}
                                                                        title={`Buka matriks penuh Kelas ${kelas.nama}`}
                                                                        className="text-left font-bold hover:text-primary hover:underline"
                                                                    >
                                                                        {kelas.nama}
                                                                    </button>
                                                                    {kelas.sedang_pkl && (
                                                                        <span className="rounded bg-sky-600 px-1 py-0.5 text-[9px] font-semibold text-white">
                                                                            PKL
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                {kelas.wali_kelas && (
                                                                    <div className="max-w-[125px] truncate text-[10px] text-muted-foreground">
                                                                        {kelas.wali_kelas_id ? (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    bukaJadwalGuru(kelas.wali_kelas_id!)
                                                                                }
                                                                                className="hover:text-primary hover:underline"
                                                                            >
                                                                                {kelas.wali_kelas}
                                                                            </button>
                                                                        ) : (
                                                                            kelas.wali_kelas
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            {selBaris.map((cell, idx) => {
                                                                if (cell.type === 'tutup') {
                                                                    return (
                                                                        <td
                                                                            key={idx}
                                                                            className="border bg-muted/50 text-center text-[10px] text-muted-foreground"
                                                                        >
                                                                            —
                                                                        </td>
                                                                    );
                                                                }
                                                                if (cell.type === 'pembiasaan') {
                                                                    return (
                                                                        <td
                                                                            key={idx}
                                                                            className="border bg-amber-50/50 p-1 text-center text-[10px] font-medium text-amber-900 dark:bg-amber-950/20 dark:text-amber-200"
                                                                        >
                                                                            Pembiasaan
                                                                        </td>
                                                                    );
                                                                }
                                                                if (cell.type === 'kosong') {
                                                                    return <td key={idx} className="border p-1" />;
                                                                }
                                                                const { slot, span } = cell;
                                                                const adalahPkl =
                                                                    slot.mata_pelajaran.toUpperCase() === 'PKL';
                                                                return (
                                                                    <td
                                                                        key={idx}
                                                                        colSpan={span}
                                                                        className="border p-1 align-top"
                                                                    >
                                                                        <div
                                                                            className={`rounded border px-1.5 py-1 ${warnaMapelAsc(slot.mata_pelajaran)}`}
                                                                        >
                                                                            <div className="truncate text-[11px] font-bold">
                                                                                {slot.mata_pelajaran}
                                                                            </div>
                                                                            <div className="flex flex-wrap items-center gap-1 truncate text-[10px] opacity-90">
                                                                                {adalahPkl ? (
                                                                                    urlAplikasiPkl ? (
                                                                                        <a
                                                                                            href={urlAplikasiPkl}
                                                                                            target="_blank"
                                                                                            rel="noopener noreferrer"
                                                                                            className="font-semibold text-sky-700 underline dark:text-sky-300"
                                                                                        >
                                                                                            Praktik Kerja Lapangan — Buka Aplikasi PKL ↗
                                                                                        </a>
                                                                                    ) : (
                                                                                        'Praktik Kerja Lapangan (Dikelola di Aplikasi PKL)'
                                                                                    )
                                                                                ) : (
                                                                                    <>
                                                                                        {slot.guru && slot.guru_id ? (
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() =>
                                                                                                    bukaJadwalGuru(
                                                                                                        slot.guru_id!,
                                                                                                    )
                                                                                                }
                                                                                                className="truncate font-medium hover:underline"
                                                                                            >
                                                                                                {slot.guru}
                                                                                            </button>
                                                                                        ) : (
                                                                                            <span>{slot.guru ?? '-'}</span>
                                                                                        )}
                                                                                        {slot.ruang && (
                                                                                            <>
                                                                                                <span>•</span>
                                                                                                <button
                                                                                                    type="button"
                                                                                                    onClick={() =>
                                                                                                        bukaJadwalRuang(
                                                                                                            slot.ruang!,
                                                                                                        )
                                                                                                    }
                                                                                                    className="truncate font-semibold hover:underline"
                                                                                                >
                                                                                                    {slot.ruang}
                                                                                                </button>
                                                                                            </>
                                                                                        )}
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                );
                                                            })}
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <MatriksJadwalAsc
                                        mode={filter.mode}
                                        slots={slotJadwal}
                                        jamHeader={jamHeader}
                                        hariIniKe={hariIni.hari_ke}
                                        urlAplikasiPkl={urlAplikasiPkl}
                                        onPilihKelas={bukaJadwalKelas}
                                        onPilihGuru={bukaJadwalGuru}
                                        onPilihRuang={bukaJadwalRuang}
                                    />
                                )}
                            </CardContent>
                        </Card>
                    )}

                    <footer className="pb-6 text-center text-xs text-muted-foreground print:hidden">
                        Sistem Buku Administrasi Agenda Kelas &bull; SMK Negeri 1 Kawali &bull; Jl. Talagasari No. 35,
                        Kawali, Kab. Ciamis
                    </footer>
                </main>
            </div>
        </>
    );
}
