import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Auth } from '@/types';

type Props = {
    kelas: {
        id: number;
        nama: string;
        tingkat: string;
        program: string | null;
        konsentrasi: string | null;
        wali_kelas: string | null;
        tahun_ajaran: string | null;
    };
    anggota: Array<{
        id: number;
        siswa_id: number;
        nomor_urut: number | null;
        nis: string;
        nisn: string | null;
        nama: string;
        jenis_kelamin: string | null;
        email: string | null;
        jabatan: 'anggota' | 'ketua_murid' | 'sekretaris';
    }>;
    filter: { cari: string };
};

export default function KelasDetailPage({ kelas, anggota, filter }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const [cari, setCari] = useState(filter.cari);

    const form = useForm({
        nis: '',
        nisn: '',
        nama: '',
        jenis_kelamin: 'L',
        email: '',
        jabatan: 'anggota',
    });

    const submitSiswa = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/data-kelas/${kelas.id}/siswa`, {
            onSuccess: () => form.reset('nis', 'nisn', 'nama', 'email'),
        });
    };

    const ubahJabatan = (anggotaId: number, jabatan: string) => {
        router.patch(`/data-kelas/${kelas.id}/siswa/${anggotaId}`, { jabatan }, { preserveScroll: true });
    };

    return (
        <>
            <Head title={`Siswa Kelas ${kelas.nama}`} />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div>
                    <h1 className="page-title">Anggota Kelas {kelas.nama}</h1>
                    <p className="text-sm text-muted-foreground">
                        {kelas.program} {kelas.konsentrasi ? `(${kelas.konsentrasi})` : ''} &bull; Wali Kelas: {kelas.wali_kelas ?? '-'} &bull; Tahun Pelajaran {kelas.tahun_ajaran}
                    </p>
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        router.get(`/data-kelas/${kelas.id}`, { cari }, { preserveState: true, replace: true });
                    }}
                    className="flex gap-2"
                >
                    <Input
                        value={cari}
                        onChange={(e) => setCari(e.target.value)}
                        placeholder="Cari NIS, NISN, nama siswa, email, atau jabatan..."
                    />
                    <Button type="submit" variant="secondary">
                        <Search className="h-4 w-4" />
                    </Button>
                </form>

                {auth.user.akses_penuh && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Tambah Siswa & Akun Login</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitSiswa} className="grid gap-3 md:grid-cols-3">
                                <div>
                                    <Label>NIS / No. Induk *</Label>
                                    <Input value={form.data.nis} onChange={(e) => form.setData('nis', e.target.value)} required />
                                </div>
                                <div>
                                    <Label>Nama Siswa *</Label>
                                    <Input value={form.data.nama} onChange={(e) => form.setData('nama', e.target.value)} required />
                                </div>
                                <div>
                                    <Label>Email Login *</Label>
                                    <Input type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} required />
                                </div>
                                <div>
                                    <Label>Jabatan Perwakilan</Label>
                                    <select
                                        className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.data.jabatan}
                                        onChange={(e) => form.setData('jabatan', e.target.value)}
                                    >
                                        <option value="anggota">Siswa Biasa (Read-only)</option>
                                        <option value="ketua_murid">Ketua Murid (Input Absensi)</option>
                                        <option value="sekretaris">Sekretaris (Input Absensi)</option>
                                    </select>
                                </div>
                                <div className="md:col-span-2 flex items-end justify-end">
                                    <Button type="submit" disabled={form.processing}>
                                        <Plus className="mr-1 h-4 w-4" /> Tambah ke Kelas
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardContent className="p-0 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b bg-muted/50 text-left">
                                <tr>
                                    <th className="p-3">Urt</th>
                                    <th className="p-3">NIS</th>
                                    <th className="p-3">Nama Siswa</th>
                                    <th className="p-3">Email</th>
                                    <th className="p-3">Jabatan</th>
                                    {auth.user.akses_penuh && <th className="p-3 text-right">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {anggota.map((a, idx) => (
                                    <tr key={a.id} className="border-b last:border-0">
                                        <td className="p-3">{a.nomor_urut ?? idx + 1}</td>
                                        <td className="p-3 font-mono">{a.nis}</td>
                                        <td className="p-3 font-medium">{a.nama}</td>
                                        <td className="p-3">{a.email || '-'}</td>
                                        <td className="p-3">
                                            {auth.user.akses_penuh ? (
                                                <select
                                                    className="h-8 rounded border bg-background px-2 text-xs"
                                                    value={a.jabatan}
                                                    onChange={(e) => ubahJabatan(a.id, e.target.value)}
                                                >
                                                    <option value="anggota">Siswa Biasa</option>
                                                    <option value="ketua_murid">Ketua Murid (KM)</option>
                                                    <option value="sekretaris">Sekretaris</option>
                                                </select>
                                            ) : (
                                                <Badge variant={a.jabatan === 'anggota' ? 'outline' : 'default'}>
                                                    {a.jabatan.replace('_', ' ')}
                                                </Badge>
                                            )}
                                        </td>
                                        {auth.user.akses_penuh && (
                                            <td className="p-3 text-right">
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() => router.delete(`/data-kelas/${kelas.id}/siswa/${a.id}`)}
                                                >
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </td>
                                        )}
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

KelasDetailPage.layout = {
    breadcrumbs: [
        { title: 'Data Kelas', href: '/data-kelas' },
        { title: 'Anggota Kelas', href: '#' },
    ],
};
