import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Eye, Plus, Search, Trash2, BriefcaseBusiness } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Auth } from '@/types';

type ProgramItem = {
    id: number;
    kode: string;
    nama: string;
    konsentrasi: Array<{ id: number; kode: string; nama: string }>;
};

type Props = {
    daftarKelas: {
        data: Array<{
            id: number;
            nama: string;
            tingkat: string;
            program_kode: string | null;
            program_nama: string | null;
            konsentrasi_kode: string | null;
            wali_kelas: string | null;
            sedang_pkl?: boolean;
            sedang_pkl_hari_ini?: boolean;
            tanggal_mulai_pkl?: string | null;
            tanggal_selesai_pkl?: string | null;
            jumlah_siswa: number;
            perwakilan: Array<{ jabatan: string; nama: string }>;
        }>;
    };
    programKeahlian: ProgramItem[];
    daftarGuru: Array<{ id: number; kode_guru: string | null; nama: string }>;
    filter: { cari: string };
};

export default function DataKelasPage({ daftarKelas, programKeahlian, daftarGuru, filter }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const [cari, setCari] = useState(filter.cari);
    const [tampilForm, setTampilForm] = useState(false);
    const [pklEdit, setPklEdit] = useState<{
        id: number;
        nama: string;
        sedang_pkl: boolean;
        tanggal_mulai_pkl: string;
        tanggal_selesai_pkl: string;
    } | null>(null);

    const form = useForm({
        program_keahlian_id: programKeahlian[0] ? String(programKeahlian[0].id) : '',
        konsentrasi_keahlian_id: '',
        tingkat: 'X',
        nama: '',
        wali_kelas_id: '',
    });

    const programTerpilih = programKeahlian.find((p) => String(p.id) === form.data.program_keahlian_id);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/data-kelas', {
            onSuccess: () => {
                setTampilForm(false);
                form.reset('nama', 'konsentrasi_keahlian_id', 'wali_kelas_id');
            },
        });
    };

    return (
        <>
            <Head title="Data Kelas" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="page-title">Data Kelas & Rombongan Belajar</h1>
                        <p className="text-sm text-muted-foreground">
                            Program keahlian, konsentrasi, wali kelas, dan perwakilan kelas (KM + Sekretaris)
                        </p>
                    </div>
                    {auth.user.akses_penuh && (
                        <Button onClick={() => setTampilForm((v) => !v)}>
                            <Plus className="mr-1 h-4 w-4" /> Tambah Kelas
                        </Button>
                    )}
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        router.get('/data-kelas', { cari }, { preserveState: true, replace: true });
                    }}
                    className="flex gap-2"
                >
                    <Input
                        value={cari}
                        onChange={(e) => setCari(e.target.value)}
                        placeholder="Cari nama kelas, tingkat, program keahlian, konsentrasi, atau wali kelas..."
                    />
                    <Button type="submit" variant="secondary">
                        <Search className="h-4 w-4" />
                    </Button>
                </form>

                {tampilForm && auth.user.akses_penuh && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Tambah Kelas Baru</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="grid gap-3 md:grid-cols-3">
                                <div>
                                    <Label>Program Keahlian</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.program_keahlian_id}
                                        onChange={(e) => {
                                            form.setData('program_keahlian_id', e.target.value);
                                            form.setData('konsentrasi_keahlian_id', '');
                                        }}
                                        required
                                    >
                                        {programKeahlian.map((p) => (
                                            <option key={p.id} value={p.id}>{p.kode} — {p.nama}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <Label>Konsentrasi (opsional)</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.konsentrasi_keahlian_id}
                                        onChange={(e) => form.setData('konsentrasi_keahlian_id', e.target.value)}
                                    >
                                        <option value="">Tidak ada / Umum</option>
                                        {programTerpilih?.konsentrasi.map((k) => (
                                            <option key={k.id} value={k.id}>{k.kode} — {k.nama}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <Label>Tingkat</Label>
                                        <select
                                            className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                            value={form.data.tingkat}
                                            onChange={(e) => form.setData('tingkat', e.target.value)}
                                        >
                                            <option value="X">X</option>
                                            <option value="XI">XI</option>
                                            <option value="XII">XII</option>
                                        </select>
                                    </div>
                                    <div>
                                        <Label>Nama Kelas *</Label>
                                        <Input
                                            value={form.data.nama}
                                            onChange={(e) => form.setData('nama', e.target.value)}
                                            placeholder="X RPL 1"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="md:col-span-2">
                                    <Label>Wali Kelas</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.wali_kelas_id}
                                        onChange={(e) => form.setData('wali_kelas_id', e.target.value)}
                                    >
                                        <option value="">-- Belum ditentukan --</option>
                                        {daftarGuru.map((g) => (
                                            <option key={g.id} value={g.id}>{g.nama}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex items-end justify-end gap-2">
                                    <Button type="button" variant="outline" onClick={() => setTampilForm(false)}>Batal</Button>
                                    <Button type="submit" disabled={form.processing}>Simpan</Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {pklEdit && auth.user.akses_penuh && (
                    <Card className="border-sky-300 dark:border-sky-800">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">
                                Pengaturan Status & Periode PKL — Kelas {pklEdit.nama}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    router.patch(
                                        `/data-kelas/${pklEdit.id}/toggle-pkl`,
                                        {
                                            sedang_pkl: pklEdit.sedang_pkl,
                                            tanggal_mulai_pkl: pklEdit.tanggal_mulai_pkl || null,
                                            tanggal_selesai_pkl: pklEdit.tanggal_selesai_pkl || null,
                                        },
                                        { preserveScroll: true, onSuccess: () => setPklEdit(null) },
                                    );
                                }}
                                className="flex flex-wrap items-end gap-3"
                            >
                                <label className="flex h-9 items-center gap-2 rounded-md border px-3 text-sm cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={pklEdit.sedang_pkl}
                                        onChange={(e) => setPklEdit({ ...pklEdit, sedang_pkl: e.target.checked })}
                                    />
                                    <span>Aktifkan Mode PKL</span>
                                </label>
                                {pklEdit.sedang_pkl && (
                                    <>
                                        <div>
                                            <Label>Mulai PKL (opsional)</Label>
                                            <Input
                                                type="date"
                                                className="mt-1"
                                                value={pklEdit.tanggal_mulai_pkl}
                                                onChange={(e) =>
                                                    setPklEdit({ ...pklEdit, tanggal_mulai_pkl: e.target.value })
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Selesai PKL (opsional)</Label>
                                            <Input
                                                type="date"
                                                className="mt-1"
                                                value={pklEdit.tanggal_selesai_pkl}
                                                onChange={(e) =>
                                                    setPklEdit({ ...pklEdit, tanggal_selesai_pkl: e.target.value })
                                                }
                                            />
                                        </div>
                                    </>
                                )}
                                <Button type="submit">Simpan Status PKL</Button>
                                <Button type="button" variant="outline" onClick={() => setPklEdit(null)}>
                                    Batal
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardContent className="p-0 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b bg-muted/50 text-left">
                                <tr>
                                    <th className="p-3">Kelas</th>
                                    <th className="p-3">Program / Konsentrasi</th>
                                    <th className="p-3">Wali Kelas</th>
                                    <th className="p-3 text-center">Siswa</th>
                                    <th className="p-3">Perwakilan (KM & Sekretaris)</th>
                                    <th className="p-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {daftarKelas.data.map((k) => (
                                    <tr key={k.id} className="border-b last:border-0">
                                        <td className="p-3 font-semibold">
                                            <div>
                                                <span>{k.nama}</span>
                                                {k.sedang_pkl && (
                                                    <Badge className="ml-2 bg-sky-600 text-white hover:bg-sky-600 text-[10px]">
                                                        {k.sedang_pkl_hari_ini ? 'Sedang PKL' : 'PKL Terjadwal'}
                                                    </Badge>
                                                )}
                                            </div>
                                            {k.sedang_pkl && (k.tanggal_mulai_pkl || k.tanggal_selesai_pkl) && (
                                                <div className="text-[11px] font-normal text-muted-foreground">
                                                    PKL: {k.tanggal_mulai_pkl ?? 'Awal'} s.d. {k.tanggal_selesai_pkl ?? 'Selesai'}
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-3">
                                            <Badge variant="outline">{k.program_kode}</Badge>
                                            {k.konsentrasi_kode && <Badge variant="secondary" className="ml-1">{k.konsentrasi_kode}</Badge>}
                                        </td>
                                        <td className="p-3">{k.wali_kelas || <span className="text-muted-foreground">Belum diatur</span>}</td>
                                        <td className="p-3 text-center">{k.jumlah_siswa}</td>
                                        <td className="p-3 text-xs">
                                            {k.perwakilan.length === 0 ? (
                                                <span className="text-muted-foreground">-</span>
                                            ) : (
                                                k.perwakilan.map((p, i) => (
                                                    <div key={i}>
                                                        <strong className="capitalize">{p.jabatan.replace('_', ' ')}:</strong> {p.nama}
                                                    </div>
                                                ))
                                            )}
                                        </td>
                                        <td className="p-3 text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button size="sm" variant="outline" asChild>
                                                    <Link href={`/data-kelas/${k.id}`}>
                                                        <Eye className="mr-1 h-3.5 w-3.5" /> Siswa
                                                    </Link>
                                                </Button>
                                                {auth.user.akses_penuh && (
                                                    <Button
                                                        size="sm"
                                                        variant={k.sedang_pkl ? 'secondary' : 'ghost'}
                                                        title="Atur status & rentang tanggal PKL kelas ini"
                                                        onClick={() =>
                                                            setPklEdit({
                                                                id: k.id,
                                                                nama: k.nama,
                                                                sedang_pkl: Boolean(k.sedang_pkl),
                                                                tanggal_mulai_pkl: k.tanggal_mulai_pkl ?? '2026-11-02',
                                                                tanggal_selesai_pkl: k.tanggal_selesai_pkl ?? '',
                                                            })
                                                        }
                                                    >
                                                        <BriefcaseBusiness className="mr-1 h-3.5 w-3.5" />
                                                        {k.sedang_pkl ? 'Atur PKL' : 'Set PKL'}
                                                    </Button>
                                                )}
                                                {auth.user.akses_penuh && (
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        onClick={() => {
                                                            if (confirm(`Hapus kelas ${k.nama}?`)) {
                                                                router.delete(`/data-kelas/${k.id}`);
                                                            }
                                                        }}
                                                    >
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

DataKelasPage.layout = {
    breadcrumbs: [{ title: 'Data Kelas', href: '/data-kelas' }],
};
