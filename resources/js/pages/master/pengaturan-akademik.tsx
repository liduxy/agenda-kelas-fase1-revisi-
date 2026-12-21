import { Head, router, useForm } from '@inertiajs/react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { type FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type SemesterItem = {
    id: number;
    jenis: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    tanggal_mulai_pekan: string;
    aktif: boolean;
    kalender_khusus: Array<{ id: number; tanggal_mulai: string; tanggal_selesai: string; jenis: string; keterangan: string | null }>;
};

type Props = {
    tahunAjaran: Array<{ id: number; nama: string; aktif: boolean; semester: SemesterItem[] }>;
    mataPelajaran: Array<{ id: number; kode: string; nama: string; kelompok: string | null }>;
    pengguna: Array<{ id: number; nama: string; email: string; peran: string; jabatan: string | null; no_whatsapp: string | null; aktif: boolean }>;
    opsiPeran: Array<{ value: string; label: string }>;
    urlAplikasiPkl?: string;
};

export default function PengaturanAkademikPage({ tahunAjaran, mataPelajaran, pengguna, opsiPeran, urlAplikasiPkl = '' }: Props) {
    const formMapel = useForm({ kode: '', nama: '', kelompok: 'Kejuruan' });
    const formUser = useForm({ nama: '', email: '', password: 'password', peran: 'pimpinan', jabatan: '', no_whatsapp: '' });
    const formImpor = useForm<{ jenis: string; berkas: File | null }>({ jenis: 'siswa', berkas: null });
    const formPkl = useForm({ url_aplikasi_pkl: urlAplikasiPkl });

    const submitImpor = (e: FormEvent) => {
        e.preventDefault();
        if (!formImpor.data.berkas) return;
        router.post('/pengaturan-akademik/impor', {
            jenis: formImpor.data.jenis,
            berkas: formImpor.data.berkas,
        }, { forceFormData: true });
    };

    return (
        <>
            <Head title="Pengaturan Akademik & Impor" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="page-title">Pengaturan Akademik, Akun & Impor Excel</h1>
                    <p className="text-sm text-muted-foreground">
                        Kelola semester, tautan Aplikasi PKL, impor massal Excel/CSV, mata pelajaran, dan akun pimpinan/admin
                    </p>
                </div>

                {/* Integrasi Sistem Aplikasi PKL */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Tautan Sistem Aplikasi PKL (Praktik Kerja Lapangan)</CardTitle>
                        <CardDescription>
                            Kelas yang berstatus Sedang PKL (mis. kelas XII) tidak mengisi absensi/agenda di sini dan akan diarahkan ke URL Aplikasi PKL berikut.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                formPkl.post('/pengaturan-akademik/sistem', { preserveScroll: true });
                            }}
                            className="flex flex-wrap items-end gap-3"
                        >
                            <div className="flex-1 min-w-[260px]">
                                <Label>URL Aplikasi PKL Sekolah</Label>
                                <Input
                                    type="url"
                                    className="mt-1"
                                    placeholder="https://pkl.smkn1kawali.sch.id"
                                    value={formPkl.data.url_aplikasi_pkl}
                                    onChange={(e) => formPkl.setData('url_aplikasi_pkl', e.target.value)}
                                />
                            </div>
                            <Button type="submit" disabled={formPkl.processing}>
                                Simpan URL PKL
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Impor Excel */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Impor Massal Excel / CSV (Guru, 1.636 Siswa, Jadwal)</CardTitle>
                        <CardDescription>
                            Unduh template CSV terlebih dahulu agar urutan kolom sesuai.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" asChild>
                                <a href="/pengaturan-akademik/template/guru">
                                    <Download className="mr-1 h-3.5 w-3.5" /> Template Guru
                                </a>
                            </Button>
                            <Button size="sm" variant="outline" asChild>
                                <a href="/pengaturan-akademik/template/siswa">
                                    <Download className="mr-1 h-3.5 w-3.5" /> Template Siswa
                                </a>
                            </Button>
                            <Button size="sm" variant="outline" asChild>
                                <a href="/pengaturan-akademik/template/jadwal">
                                    <Download className="mr-1 h-3.5 w-3.5" /> Template Jadwal
                                </a>
                            </Button>
                        </div>

                        <form onSubmit={submitImpor} className="flex flex-wrap items-end gap-3">
                            <div>
                                <Label>Jenis Data</Label>
                                <select
                                    className="mt-1 flex h-9 rounded-md border bg-background px-3 text-sm"
                                    value={formImpor.data.jenis}
                                    onChange={(e) => formImpor.setData('jenis', e.target.value)}
                                >
                                    <option value="guru">Data Guru</option>
                                    <option value="siswa">Data Siswa & Anggota Kelas</option>
                                    <option value="jadwal">Data Jadwal Ganjil/Genap</option>
                                </select>
                            </div>
                            <div className="min-w-[240px]">
                                <Label>Berkas (.xlsx / .csv)</Label>
                                <Input
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={(e) => formImpor.setData('berkas', e.target.files?.[0] ?? null)}
                                    required
                                />
                            </div>
                            <Button type="submit">
                                <Upload className="mr-1.5 h-4 w-4" /> Unggah & Impor
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Semester & Acuan Pekan Ganjil */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Semester & Acuan Minggu Ke-1 (Pekan Ganjil)</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {tahunAjaran.map((ta) => (
                            <div key={ta.id} className="space-y-2">
                                <div className="font-semibold">
                                    Tahun Pelajaran {ta.nama} {ta.aktif && <Badge className="ml-2">Aktif</Badge>}
                                </div>
                                <div className="grid gap-3 md:grid-cols-2">
                                    {ta.semester.map((s) => (
                                        <div key={s.id} className="rounded-lg border p-3 text-sm space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="font-medium capitalize">Semester {s.jenis}</span>
                                                {s.aktif ? (
                                                    <Badge>Aktif</Badge>
                                                ) : (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            router.post('/pengaturan-akademik/semester', {
                                                                id: s.id,
                                                                tanggal_mulai: s.tanggal_mulai.slice(0, 10),
                                                                tanggal_selesai: s.tanggal_selesai.slice(0, 10),
                                                                tanggal_mulai_pekan: s.tanggal_mulai_pekan.slice(0, 10),
                                                                aktif: true,
                                                            })
                                                        }
                                                    >
                                                        Aktifkan
                                                    </Button>
                                                )}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                Rentang: {s.tanggal_mulai.slice(0, 10)} s.d. {s.tanggal_selesai.slice(0, 10)}
                                                <br />
                                                Mulai Pekan Ganjil (Minggu 1): <strong>{s.tanggal_mulai_pekan.slice(0, 10)}</strong>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                {/* Mata Pelajaran */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Mata Pelajaran ({mataPelajaran.length})</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                formMapel.post('/pengaturan-akademik/mapel', { onSuccess: () => formMapel.reset('kode', 'nama') });
                            }}
                            className="flex flex-wrap items-end gap-2"
                        >
                            <div className="w-28">
                                <Label>Kode</Label>
                                <Input value={formMapel.data.kode} onChange={(e) => formMapel.setData('kode', e.target.value)} required />
                            </div>
                            <div className="flex-1 min-w-[200px]">
                                <Label>Nama Mata Pelajaran</Label>
                                <Input value={formMapel.data.nama} onChange={(e) => formMapel.setData('nama', e.target.value)} required />
                            </div>
                            <Button type="submit"><Plus className="mr-1 h-4 w-4" /> Tambah</Button>
                        </form>
                        <div className="flex flex-wrap gap-2">
                            {mataPelajaran.map((m) => (
                                <Badge key={m.id} variant="secondary" className="gap-1.5 py-1">
                                    <span>{m.kode} — {m.nama}</span>
                                    <button type="button" onClick={() => router.delete(`/pengaturan-akademik/mapel/${m.id}`)}>
                                        <Trash2 className="h-3 w-3 text-destructive" />
                                    </button>
                                </Badge>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Akun Pengawas / Pimpinan / Admin / Developer */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Akun Akses Penuh (Developer, Admin TU, Pimpinan/Pengawas)</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                formUser.post('/pengaturan-akademik/pengguna', { onSuccess: () => formUser.reset('nama', 'email', 'jabatan', 'no_whatsapp') });
                            }}
                            className="grid gap-3 md:grid-cols-3"
                        >
                            <Input placeholder="Nama Lengkap" value={formUser.data.nama} onChange={(e) => formUser.setData('nama', e.target.value)} required />
                            <Input type="email" placeholder="Email" value={formUser.data.email} onChange={(e) => formUser.setData('email', e.target.value)} required />
                            <Input placeholder="Jabatan (mis. Kepala TU)" value={formUser.data.jabatan} onChange={(e) => formUser.setData('jabatan', e.target.value)} />
                            <select
                                className="flex h-9 rounded-md border bg-background px-3 text-sm"
                                value={formUser.data.peran}
                                onChange={(e) => formUser.setData('peran', e.target.value)}
                            >
                                {opsiPeran.map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                            </select>
                            <Input placeholder="Password awal" value={formUser.data.password} onChange={(e) => formUser.setData('password', e.target.value)} required />
                            <Button type="submit">Buat Akun</Button>
                        </form>

                        <div className="divide-y rounded-md border">
                            {pengguna.map((u) => (
                                <div key={u.id} className="flex items-center justify-between p-3 text-sm">
                                    <div>
                                        <div className="font-medium">{u.nama} {u.jabatan && <span className="text-muted-foreground">({u.jabatan})</span>}</div>
                                        <div className="text-xs text-muted-foreground">{u.email}</div>
                                    </div>
                                    <Badge variant="outline" className="capitalize">{u.peran}</Badge>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

PengaturanAkademikPage.layout = {
    breadcrumbs: [{ title: 'Pengaturan Akademik', href: '/pengaturan-akademik' }],
};
