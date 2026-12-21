import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    Eye,
    History,
    MessageSquareText,
    Pencil,
    Plus,
    Search,
    SlidersHorizontal,
    Trash2,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Auth } from '@/types';

type RiwayatItem = {
    oleh_id: number;
    oleh_nama: string;
    peran: string;
    aksi: string;
    waktu: string;
};

type AgendaItem = {
    id: number;
    tanggal: string;
    tanggal_label: string;
    kelas_id: number;
    kelas: string;
    pertemuan_ke?: number | null;
    mata_pelajaran_id: number;
    mata_pelajaran: string;
    guru_id: number | null;
    guru: string;
    paraf_guru_url: string | null;
    jam_ke_mulai: number;
    jam_ke_selesai: number;
    status: string;
    program_diklat: string | null;
    pokok_bahasan: string | null;
    jenis_tugas: string | null;
    tugas: string | null;
    diparaf_pada: string | null;
    catatan: string | null;
    catatan_wali_kelas: string | null;
    catatan_oleh_nama: string | null;
    catatan_pada_label: string | null;
    diisi_oleh_nama: string | null;
    diubah_oleh_nama: string | null;
    diubah_pada_label: string | null;
    riwayat_perubahan: RiwayatItem[];
    boleh_ubah: boolean;
};

type SlotItem = {
    id: number;
    kelas_id: number;
    kelas: string;
    mata_pelajaran_id: number;
    mata_pelajaran: string;
    guru_id: number | null;
    guru: string;
    jam_ke_mulai: number;
    jam_ke_selesai: number;
    pertemuan_ke?: number | null;
    sudah_diisi: boolean;
    ditandai_wali: boolean;
    status_saat_ini: string | null;
};

type TunggakanSebelumnyaItem = {
    jadwal_id: number;
    kelas_id: number;
    kelas: string;
    mata_pelajaran_id: number;
    mata_pelajaran: string;
    tanggal: string;
    tanggal_label: string;
    hari_singkat: string;
    jam_ke_mulai: number;
    jam_ke_selesai: number;
    pertemuan_ke: number;
    adalah_pekan_lalu: boolean;
    ditandai_wali: boolean;
    status_saat_ini: string | null;
};

type Props = {
    daftarAgenda: { data: AgendaItem[]; links: Array<{ url: string | null; label: string; active: boolean }> };
    slotJadwal: SlotItem[];
    tunggunganSebelumnya?: TunggakanSebelumnyaItem[];
    jadwalTerpilihId?: number | null;
    daftarKelas: Array<{ id: number; nama: string }>;
    daftarMapel: Array<{ id: number; kode: string; nama: string }>;
    daftarGuru: Array<{ id: number; kode_guru: string | null; nama: string }>;
    statusTanggal: { tanggal: string; label: string; pekan: string; keterangan: string | null };
    bolehInput: boolean;
    aksesPenuh: boolean;
    filter: { kelas_id: number | null; tanggal: string; cari: string };
};

export default function AgendaKelasPage({
    daftarAgenda,
    slotJadwal,
    tunggunganSebelumnya = [],
    jadwalTerpilihId = null,
    daftarKelas,
    daftarMapel,
    daftarGuru,
    statusTanggal,
    bolehInput,
    aksesPenuh,
    filter,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const adalahGuru = auth.user.peran === 'guru';
    const [cari, setCari] = useState(filter.cari);
    const [tampilForm, setTampilForm] = useState(false);
    const [tampilFilterLanjutan, setTampilFilterLanjutan] = useState(
        Boolean(filter.cari || filter.kelas_id || !adalahGuru),
    );
    const [tampilOpsiTambahan, setTampilOpsiTambahan] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);
    const [judulKonteks, setJudulKonteks] = useState<string | null>(null);
    const [infoSlot, setInfoSlot] = useState<string | null>(null);

    const form = useForm({
        kelas_id: filter.kelas_id ? String(filter.kelas_id) : (daftarKelas[0] ? String(daftarKelas[0].id) : ''),
        jadwal_id: '',
        mata_pelajaran_id: '',
        guru_id: '',
        tanggal: statusTanggal.tanggal,
        jam_ke_mulai: '2',
        jam_ke_selesai: '4',
        status: 'terisi',
        program_diklat: '',
        pokok_bahasan: '',
        jenis_tugas: '',
        tugas: '',
        paraf_otomatis: true,
        catatan: '',
    });

    const isiDariSlot = (s: SlotItem, tanggalSlot = statusTanggal.tanggal, tanggalLabel = statusTanggal.label) => {
        setEditId(null);
        setJudulKonteks(
            `${s.kelas} • ${s.mata_pelajaran}${s.pertemuan_ke ? ` (Pertemuan ke-${s.pertemuan_ke})` : ''}`,
        );
        setInfoSlot(
            s.ditandai_wali
                ? `Tanggal ${tanggalLabel} • Jam ke-${s.jam_ke_mulai}–${s.jam_ke_selesai}. Slot ini sempat ditandai "${s.status_saat_ini?.replaceAll('_', ' ')}" oleh Wali Kelas. Silakan lengkapi materi Anda.`
                : `Tanggal ${tanggalLabel} • Jam ke-${s.jam_ke_mulai} s.d. ${s.jam_ke_selesai}`,
        );
        setTampilOpsiTambahan(false);
        form.setData({
            ...form.data,
            kelas_id: String(s.kelas_id),
            jadwal_id: String(s.id),
            mata_pelajaran_id: String(s.mata_pelajaran_id),
            guru_id: s.guru_id ? String(s.guru_id) : '',
            tanggal: tanggalSlot,
            jam_ke_mulai: String(s.jam_ke_mulai),
            jam_ke_selesai: String(s.jam_ke_selesai),
            status: 'terisi',
            program_diklat: s.mata_pelajaran,
            pokok_bahasan: '',
            jenis_tugas: '',
            tugas: '',
            catatan: '',
        });
        setTampilForm(true);
    };

    // Jika dibuka dari tautan ?jadwal_id=...&tanggal=... (dari Beranda atau Lonceng Pemberitahuan), langsung buka form ringkasnya
    useEffect(() => {
        if (!jadwalTerpilihId || !bolehInput) return;
        const cocok = slotJadwal.find((s) => s.id === jadwalTerpilihId);
        if (cocok) {
            isiDariSlot(cocok);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [jadwalTerpilihId, statusTanggal.tanggal]);

    const mulaiEdit = (a: AgendaItem) => {
        setEditId(a.id);
        setJudulKonteks(`${a.kelas} • ${a.mata_pelajaran}${a.pertemuan_ke ? ` (Pertemuan ke-${a.pertemuan_ke})` : ''}`);
        setInfoSlot(`Mengedit agenda tanggal ${a.tanggal_label} (Jam ke-${a.jam_ke_mulai}–${a.jam_ke_selesai})`);
        setTampilOpsiTambahan(Boolean(a.tugas || a.catatan || a.status === 'tugas_mandiri'));
        form.setData({
            ...form.data,
            kelas_id: String(a.kelas_id),
            jadwal_id: '',
            mata_pelajaran_id: String(a.mata_pelajaran_id),
            guru_id: a.guru_id ? String(a.guru_id) : '',
            tanggal: a.tanggal,
            jam_ke_mulai: String(a.jam_ke_mulai),
            jam_ke_selesai: String(a.jam_ke_selesai),
            status: a.status,
            program_diklat: a.program_diklat ?? '',
            pokok_bahasan: a.pokok_bahasan ?? '',
            jenis_tugas: a.jenis_tugas ?? '',
            tugas: a.tugas ?? '',
            paraf_otomatis: true,
            catatan: a.catatan ?? '',
        });
        setTampilForm(true);
    };

    const terapkanFilter = (patch: Record<string, string | number | null>) => {
        router.get(
            '/agenda-kelas',
            { kelas_id: filter.kelas_id ?? '', tanggal: filter.tanggal, cari, ...patch },
            { preserveState: true, replace: true },
        );
    };

    const submitAgenda = (e: FormEvent) => {
        e.preventDefault();
        if (editId !== null) {
            form.put(`/agenda-kelas/${editId}`, {
                onSuccess: () => {
                    setTampilForm(false);
                    setEditId(null);
                    setJudulKonteks(null);
                    setInfoSlot(null);
                },
            });
            return;
        }

        form.post('/agenda-kelas', {
            onSuccess: () => {
                setTampilForm(false);
                setJudulKonteks(null);
                setInfoSlot(null);
                form.reset('pokok_bahasan', 'tugas', 'catatan', 'jadwal_id');
            },
        });
    };

    return (
        <>
            <Head title={adalahGuru ? 'Agenda Mengajar Saya' : 'Agenda Kelas'} />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-7">
                {/* Header */}
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="space-y-1.5">
                        <span className="eyebrow">Agenda Pembelajaran</span>
                        <h1 className="page-title">
                            {adalahGuru ? 'Agenda Mengajar Saya' : 'Agenda Kelas'}
                        </h1>
                        <p className="page-subtitle max-w-3xl">
                            {adalahGuru
                                ? `Pilih jadwal hari ini atau tunggungan pertemuan sebelumnya lalu isi materi pembelajaran — ${statusTanggal.label} (Pekan ${statusTanggal.pekan})`
                                : `Catatan kemajuan pembelajaran — ${statusTanggal.label} (Pekan ${statusTanggal.pekan})`}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {auth.user.kelas_wali && (
                            <Button variant="outline" asChild>
                                <Link href="/agenda-perwalian">
                                    <Eye className="mr-1.5 h-4 w-4" /> Pantau Perwalian ({auth.user.kelas_wali.nama})
                                </Link>
                            </Button>
                        )}
                        {adalahGuru && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setTampilFilterLanjutan((v) => !v)}
                            >
                                <SlidersHorizontal className="mr-1.5 h-4 w-4" />
                                {tampilFilterLanjutan ? 'Tutup Filter' : 'Cari / Pilih Tanggal'}
                            </Button>
                        )}
                        {bolehInput && (!adalahGuru || daftarKelas.length > 0) && (
                            <Button
                                onClick={() => {
                                    setEditId(null);
                                    setJudulKonteks(null);
                                    setInfoSlot(null);
                                    setTampilOpsiTambahan(!adalahGuru);
                                    setTampilForm((v) => !v);
                                }}
                            >
                                <Plus className="mr-1 h-4 w-4" /> Isi Manual
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filter & Pencarian (tersembunyi rapi secara default untuk Guru agar tidak memusingkan) */}
                {tampilFilterLanjutan && (
                    <Card>
                        <CardContent className="flex flex-wrap items-end gap-3 pt-6">
                            <div className="min-w-[180px]">
                                <Label>Filter Kelas</Label>
                                <select
                                    className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                    value={filter.kelas_id ?? ''}
                                    onChange={(e) => terapkanFilter({ kelas_id: e.target.value })}
                                >
                                    <option value="">
                                        {adalahGuru ? 'Semua Kelas yang Saya Ajar' : 'Semua Kelas'}
                                    </option>
                                    {daftarKelas.map((k) => (
                                        <option key={k.id} value={k.id}>
                                            {k.nama}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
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
                                className="flex min-w-[220px] flex-1 gap-2"
                            >
                                <Input
                                    value={cari}
                                    onChange={(e) => setCari(e.target.value)}
                                    placeholder="Cari mapel, materi, tugas, atau kelas..."
                                />
                                <Button type="submit" variant="secondary">
                                    <Search className="h-4 w-4" />
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Langkah 1a: Tunggungan Pertemuan Sebelumnya (Pekan Kemarin & Pertemuan Terlewat) */}
                {bolehInput && tunggunganSebelumnya.length > 0 && (
                    <Card className="border-amber-300 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-950/20">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base text-amber-900 dark:text-amber-200">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                Pertemuan Sebelumnya yang Belum Diisi ({tunggunganSebelumnya.length})
                            </CardTitle>
                            <CardDescription>
                                Termasuk agenda pekan kemarin yang terlewat — klik langsung tombol <strong>Isi Materi</strong> di sebelah kanan.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {tunggunganSebelumnya.map((t) => (
                                <div
                                    key={`${t.jadwal_id}-${t.tanggal}`}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-background p-3 text-sm dark:border-amber-900"
                                >
                                    <div className="space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-bold">{t.kelas}</span>
                                            <Badge variant="secondary" className="text-xs">
                                                Pertemuan ke-{t.pertemuan_ke}
                                            </Badge>
                                            {t.adalah_pekan_lalu && (
                                                <Badge variant="destructive" className="text-xs">
                                                    Pekan Kemarin
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="font-medium">{t.mata_pelajaran}</div>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <Clock className="h-3.5 w-3.5" />
                                            {t.tanggal_label} &bull; Jam ke-{t.jam_ke_mulai}–{t.jam_ke_selesai}
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() =>
                                            terapkanFilter({
                                                kelas_id: t.kelas_id,
                                                tanggal: t.tanggal,
                                                jadwal_id: t.jadwal_id,
                                            })
                                        }
                                    >
                                        Isi Materi
                                    </Button>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                {/* Langkah 1b: Jadwal pada tanggal terpilih */}
                {bolehInput && slotJadwal.length > 0 && (
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">
                                {adalahGuru
                                    ? `1. Pilih Jadwal Mengajar Anda (${statusTanggal.label})`
                                    : `Slot Jadwal (${statusTanggal.label})`}
                            </CardTitle>
                            <CardDescription>
                                Tekan kotak jadwal di bawah untuk langsung membuka formulir pengisian materi.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {slotJadwal.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => isiDariSlot(s)}
                                    className={`flex flex-col justify-between gap-2 rounded-lg border p-3.5 text-left transition hover:border-primary hover:bg-primary/[0.03] ${
                                        s.sudah_diisi
                                            ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20'
                                            : s.ditandai_wali
                                              ? 'border-red-300 bg-red-50/50 dark:border-red-900 dark:bg-red-950/20'
                                              : 'bg-background'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-base font-bold">{s.kelas}</span>
                                        {s.sudah_diisi ? (
                                            <Badge variant="secondary" className="gap-1 text-emerald-700">
                                                <CheckCircle2 className="h-3.5 w-3.5" /> Sudah Diisi
                                            </Badge>
                                        ) : s.ditandai_wali ? (
                                            <Badge variant="destructive">Belum Ada Materi</Badge>
                                        ) : (
                                            <Badge variant="outline">Belum Diisi</Badge>
                                        )}
                                    </div>
                                    <div className="text-sm font-medium">{s.mata_pelajaran}</div>
                                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
                                        <span>
                                            Jam ke-{s.jam_ke_mulai}–{s.jam_ke_selesai}
                                        </span>
                                        {s.pertemuan_ke ? (
                                            <span className="font-semibold text-primary">
                                                Pertemuan ke-{s.pertemuan_ke}
                                            </span>
                                        ) : (
                                            aksesPenuh && <span>{s.guru}</span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </CardContent>
                    </Card>
                )}

                {/* Langkah 2: Formulir Pengisian Ringkas (Ramah Guru 30+) */}
                {tampilForm && bolehInput && (
                    <Card className="border-primary/40 shadow-sm">
                        <CardHeader className="border-b bg-primary/[0.03] pb-4">
                            <CardTitle className="text-lg">
                                {editId !== null
                                    ? `Edit Agenda — ${judulKonteks ?? ''}`
                                    : judulKonteks
                                      ? `2. Isi Materi: ${judulKonteks}`
                                      : 'Formulir Agenda Mengajar'}
                            </CardTitle>
                            {infoSlot && <CardDescription className="text-sm">{infoSlot}</CardDescription>}
                        </CardHeader>
                        <CardContent className="pt-5">
                            <form onSubmit={submitAgenda} className="space-y-5">
                                {/* Pilihan manual kelas/mapel/tanggal hanya muncul jika tidak memilih dari slot */}
                                {editId === null && !form.data.jadwal_id && (
                                    <div className="grid gap-4 md:grid-cols-3">
                                        <div>
                                            <Label>Tanggal</Label>
                                            <Input
                                                type="date"
                                                className="mt-1"
                                                value={form.data.tanggal}
                                                onChange={(e) => form.setData('tanggal', e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <Label>Kelas yang Anda Ajar</Label>
                                            <select
                                                className="mt-1 flex h-10 w-full rounded-md border bg-background px-3 text-sm"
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
                                                className="mt-1 flex h-10 w-full rounded-md border bg-background px-3 text-sm"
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
                                    </div>
                                )}

                                {/* Pilihan Status dengan Tombol Besar yang Jelas */}
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold">Status Kehadiran Mengajar</Label>
                                    <div className="grid gap-2.5 sm:grid-cols-2">
                                        <button
                                            type="button"
                                            onClick={() => form.setData('status', 'terisi')}
                                            className={`rounded-lg border p-3.5 text-left transition ${
                                                form.data.status === 'terisi'
                                                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                                                    : 'bg-background hover:bg-muted/40'
                                            }`}
                                        >
                                            <div className="font-semibold">Hadir Mengajar (PBM Normal)</div>
                                            <div className="text-xs text-muted-foreground">
                                                Pembelajaran berlangsung langsung di kelas
                                            </div>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                form.setData('status', 'tugas_mandiri');
                                                setTampilOpsiTambahan(true);
                                            }}
                                            className={`rounded-lg border p-3.5 text-left transition ${
                                                form.data.status === 'tugas_mandiri'
                                                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                                                    : 'bg-background hover:bg-muted/40'
                                            }`}
                                        >
                                            <div className="font-semibold">Berhalangan — Tugas Mandiri</div>
                                            <div className="text-xs text-muted-foreground">
                                                Berhalangan hadir namun memberikan tugas kepada siswa
                                            </div>
                                        </button>
                                    </div>

                                    {aksesPenuh && (
                                        <div className="flex flex-wrap gap-2 pt-1">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={form.data.status === 'guru_tidak_hadir' ? 'destructive' : 'outline'}
                                                onClick={() => form.setData('status', 'guru_tidak_hadir')}
                                            >
                                                Guru Tidak Hadir (Audit)
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={form.data.status === 'kegiatan_sekolah' ? 'secondary' : 'outline'}
                                                onClick={() => form.setData('status', 'kegiatan_sekolah')}
                                            >
                                                Kegiatan Sekolah
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                {/* Kolom Utama: Pokok Bahasan / Materi */}
                                <div className="space-y-1.5">
                                    <Label className="text-sm font-semibold">
                                        Materi / Pokok Bahasan yang Diajarkan *
                                    </Label>
                                    <textarea
                                        className="flex min-h-[100px] w-full rounded-md border bg-background px-3.5 py-2.5 text-base leading-relaxed"
                                        value={form.data.pokok_bahasan}
                                        onChange={(e) => form.setData('pokok_bahasan', e.target.value)}
                                        placeholder="Contoh: Menjelaskan konsep basis data relasional dan latihan membuat tabel SQL..."
                                        required={form.data.status === 'terisi' || form.data.status === 'tugas_mandiri'}
                                    />
                                </div>

                                {/* Lipatan Opsi Tambahan (Tugas, Jam, Catatan) agar form utama tidak penuh */}
                                <div className="rounded-lg border bg-muted/20 p-3">
                                    <button
                                        type="button"
                                        onClick={() => setTampilOpsiTambahan((v) => !v)}
                                        className="flex w-full items-center justify-between text-sm font-medium text-foreground"
                                    >
                                        <span>Opsi Tambahan (Tugas Siswa, Jam ke-, & Keterangan)</span>
                                        {tampilOpsiTambahan ? (
                                            <ChevronUp className="h-4 w-4" />
                                        ) : (
                                            <ChevronDown className="h-4 w-4" />
                                        )}
                                    </button>

                                    {tampilOpsiTambahan && (
                                        <div className="mt-4 grid gap-4 border-t pt-4 md:grid-cols-2 lg:grid-cols-3">
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <Label>Jam ke- Mulai</Label>
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        max={12}
                                                        value={form.data.jam_ke_mulai}
                                                        onChange={(e) => form.setData('jam_ke_mulai', e.target.value)}
                                                        required
                                                    />
                                                </div>
                                                <div>
                                                    <Label>Jam ke- Selesai</Label>
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        max={12}
                                                        value={form.data.jam_ke_selesai}
                                                        onChange={(e) => form.setData('jam_ke_selesai', e.target.value)}
                                                        required
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <Label>Jenis Tugas (opsional)</Label>
                                                <select
                                                    className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                                    value={form.data.jenis_tugas}
                                                    onChange={(e) => form.setData('jenis_tugas', e.target.value)}
                                                >
                                                    <option value="">Tidak ada tugas</option>
                                                    <option value="individu">Tugas Individu</option>
                                                    <option value="kelompok">Tugas Kelompok</option>
                                                </select>
                                            </div>

                                            <div>
                                                <Label>Rincian Tugas (opsional)</Label>
                                                <Input
                                                    className="mt-1"
                                                    value={form.data.tugas}
                                                    onChange={(e) => form.setData('tugas', e.target.value)}
                                                    placeholder="Kosongkan jika hanya materi"
                                                />
                                            </div>

                                            {aksesPenuh && editId === null && !form.data.jadwal_id && (
                                                <div>
                                                    <Label>Guru Pengampu (Audit)</Label>
                                                    <select
                                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                                        value={form.data.guru_id}
                                                        onChange={(e) => form.setData('guru_id', e.target.value)}
                                                    >
                                                        <option value="">-- Pilih Guru --</option>
                                                        {daftarGuru.map((g) => (
                                                            <option key={g.id} value={g.id}>
                                                                {g.nama}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}

                                            <div className="md:col-span-2 lg:col-span-3">
                                                <Label>Keterangan Tambahan (opsional)</Label>
                                                <Input
                                                    className="mt-1"
                                                    value={form.data.catatan}
                                                    onChange={(e) => form.setData('catatan', e.target.value)}
                                                    placeholder="Mis. alasan berhalangan atau catatan kelas"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    {editId === null ? (
                                        <label className="flex items-center gap-2 text-sm">
                                            <input
                                                type="checkbox"
                                                checked={form.data.paraf_otomatis}
                                                onChange={(e) => form.setData('paraf_otomatis', e.target.checked)}
                                            />
                                            <span>Bubuhkan paraf digital otomatis dari profil saya</span>
                                        </label>
                                    ) : (
                                        <span />
                                    )}
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                setTampilForm(false);
                                                setEditId(null);
                                                setJudulKonteks(null);
                                            }}
                                        >
                                            Batal
                                        </Button>
                                        <Button type="submit" size="lg" disabled={form.processing}>
                                            {editId !== null ? 'Simpan Perubahan' : 'Simpan & Paraf Agenda'}
                                        </Button>
                                    </div>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Riwayat Agenda Mengajar */}
                {adalahGuru ? (
                    /* Tampilan Kartu Lega & Mudah Dibaca khusus Guru */
                    <div className="space-y-3">
                        <h2 className="text-base font-bold">Riwayat Agenda Mengajar Saya</h2>
                        {daftarAgenda.data.length === 0 ? (
                            <Card>
                                <CardContent className="p-6 text-center text-sm text-muted-foreground">
                                    Belum ada catatan agenda mengajar.
                                </CardContent>
                            </Card>
                        ) : (
                            daftarAgenda.data.map((a) => (
                                <Card key={a.id}>
                                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-base font-bold">{a.kelas}</span>
                                                <Badge variant="secondary">
                                                    {a.pertemuan_ke ? `Pertemuan ke-${a.pertemuan_ke}` : `Jam ${a.jam_ke_mulai}–${a.jam_ke_selesai}`}
                                                </Badge>
                                                <Badge
                                                    variant={
                                                        a.status === 'terisi'
                                                            ? 'secondary'
                                                            : a.status === 'tugas_mandiri'
                                                              ? 'outline'
                                                              : 'destructive'
                                                    }
                                                    className="capitalize"
                                                >
                                                    {a.status.replaceAll('_', ' ')}
                                                </Badge>
                                            </div>
                                            <div className="text-sm font-semibold text-foreground">
                                                {a.mata_pelajaran}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {a.tanggal_label} &bull; Jam ke-{a.jam_ke_mulai}–{a.jam_ke_selesai}
                                            </div>
                                            <p className="pt-1 text-sm leading-relaxed text-foreground">
                                                {a.pokok_bahasan || (
                                                    <span className="italic text-destructive">
                                                        Materi belum dilengkapi
                                                    </span>
                                                )}
                                            </p>
                                            {a.tugas && (
                                                <div className="text-xs text-muted-foreground">
                                                    <strong className="capitalize">Tugas {a.jenis_tugas ?? ''}:</strong>{' '}
                                                    {a.tugas}
                                                </div>
                                            )}
                                            {a.catatan_wali_kelas && (
                                                <div className="mt-1 rounded border border-amber-200 bg-amber-50/70 p-2 text-xs dark:border-amber-900 dark:bg-amber-950/30">
                                                    <span className="font-semibold text-amber-900 dark:text-amber-200">
                                                        Catatan {a.catatan_oleh_nama ?? 'Wali Kelas'}:
                                                    </span>{' '}
                                                    {a.catatan_wali_kelas}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                                            {a.diparaf_pada ? (
                                                <Badge variant="outline" className="text-emerald-700">
                                                    Terparaf Digital
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline">Belum Diparaf</Badge>
                                            )}
                                            {a.boleh_ubah && (
                                                <div className="flex gap-1">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => mulaiEdit(a)}
                                                    >
                                                        <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        title="Hapus agenda"
                                                        onClick={() => {
                                                            if (confirm('Hapus catatan agenda ini?')) {
                                                                router.delete(`/agenda-kelas/${a.id}`);
                                                            }
                                                        }}
                                                    >
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </div>
                ) : (
                    /* Tabel Audit Lengkap untuk Admin / Pimpinan / Siswa */
                    <Card>
                        <CardContent className="overflow-x-auto p-0">
                            <table className="w-full text-sm">
                                <thead className="border-b bg-muted/50 text-left">
                                    <tr>
                                        <th className="p-3">Tanggal</th>
                                        <th className="p-3">Kelas & Jam</th>
                                        <th className="p-3">Prog. Diklat / Mapel</th>
                                        <th className="p-3">Pokok Bahasan & Tugas</th>
                                        <th className="p-3">Catatan Mentoring / Audit</th>
                                        <th className="p-3">Guru & Paraf</th>
                                        <th className="p-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {daftarAgenda.data.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="p-6 text-center text-muted-foreground">
                                                Belum ada catatan agenda mengajar.
                                            </td>
                                        </tr>
                                    ) : (
                                        daftarAgenda.data.map((a) => (
                                            <tr key={a.id} className="border-b last:border-0 hover:bg-muted/30">
                                                <td className="p-3 whitespace-nowrap">{a.tanggal_label}</td>
                                                <td className="p-3 whitespace-nowrap">
                                                    <div className="font-medium">{a.kelas}</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        Jam ke-{a.jam_ke_mulai}–{a.jam_ke_selesai}
                                                    </div>
                                                </td>
                                                <td className="p-3">
                                                    <div className="font-medium">
                                                        {a.program_diklat || a.mata_pelajaran}
                                                    </div>
                                                    <Badge
                                                        variant={
                                                            a.status === 'terisi'
                                                                ? 'secondary'
                                                                : a.status === 'tugas_mandiri'
                                                                  ? 'outline'
                                                                  : 'destructive'
                                                        }
                                                        className="mt-1 text-[11px] capitalize"
                                                    >
                                                        {a.status.replaceAll('_', ' ')}
                                                    </Badge>
                                                </td>
                                                <td className="max-w-xs space-y-1 p-3">
                                                    <div>
                                                        {a.pokok_bahasan || (
                                                            <span className="italic text-destructive">
                                                                Belum diisi guru pengampu
                                                            </span>
                                                        )}
                                                    </div>
                                                    {a.tugas && (
                                                        <div className="text-xs text-muted-foreground">
                                                            {a.jenis_tugas && (
                                                                <strong className="capitalize">[{a.jenis_tugas}] </strong>
                                                            )}
                                                            {a.tugas}
                                                        </div>
                                                    )}
                                                    {a.catatan && (
                                                        <div className="text-xs italic text-muted-foreground">
                                                            Ket: {a.catatan}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="max-w-xs space-y-1 p-3 text-xs">
                                                    {a.catatan_wali_kelas ? (
                                                        <div className="rounded border border-amber-200 bg-amber-50/70 p-2 dark:border-amber-900 dark:bg-amber-950/30">
                                                            <div className="flex items-center gap-1 font-semibold text-amber-900 dark:text-amber-200">
                                                                <MessageSquareText className="h-3 w-3" />
                                                                Catatan {a.catatan_oleh_nama ?? 'Wali Kelas'}:
                                                            </div>
                                                            <div className="mt-0.5">{a.catatan_wali_kelas}</div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted-foreground">-</span>
                                                    )}
                                                    {a.diubah_oleh_nama && (
                                                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                            <History className="h-3 w-3" />
                                                            Diubah oleh {a.diubah_oleh_nama} ({a.diubah_pada_label})
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-3">
                                                    <div>{a.guru}</div>
                                                    {a.paraf_guru_url ? (
                                                        <img
                                                            src={a.paraf_guru_url}
                                                            alt="Paraf"
                                                            className="mt-1 max-h-7 object-contain"
                                                        />
                                                    ) : a.diparaf_pada ? (
                                                        <span className="text-xs text-emerald-600">
                                                            Terparaf digital
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            Belum diparaf
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="p-3 text-right">
                                                    {a.boleh_ubah && (
                                                        <div className="flex justify-end gap-1">
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                title="Edit agenda"
                                                                onClick={() => mulaiEdit(a)}
                                                            >
                                                                <Pencil className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                title="Hapus agenda"
                                                                onClick={() => {
                                                                    if (confirm('Hapus catatan agenda ini?')) {
                                                                        router.delete(`/agenda-kelas/${a.id}`);
                                                                    }
                                                                }}
                                                            >
                                                                <Trash2 className="h-4 w-4 text-destructive" />
                                                            </Button>
                                                        </div>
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

AgendaKelasPage.layout = {
    breadcrumbs: [{ title: 'Agenda Mengajar', href: '/agenda-kelas' }],
};
