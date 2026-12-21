import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Auth } from '@/types';

type GuruItem = {
    id: number;
    kode_guru: string | null;
    nip: string | null;
    nama: string;
    jenis_kelamin: string | null;
    status_kepegawaian: string | null;
    no_hp: string | null;
    email: string | null;
    punya_paraf: boolean;
    kelas_wali: string | null;
};

type Props = {
    daftarGuru: { data: GuruItem[] };
    filter: { cari: string };
};

export default function DataGuruPage({ daftarGuru, filter }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const [cari, setCari] = useState(filter.cari);
    const [tampilForm, setTampilForm] = useState(false);

    const form = useForm({
        kode_guru: '',
        nip: '',
        nama: '',
        jenis_kelamin: 'L',
        status_kepegawaian: 'PNS',
        no_hp: '',
        email: '',
        password: 'password',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/data-guru', {
            onSuccess: () => {
                setTampilForm(false);
                form.reset();
            },
        });
    };

    return (
        <>
            <Head title="Data Guru" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="page-title">Data Guru</h1>
                        <p className="text-sm text-muted-foreground">
                            Daftar pendidik SMKN 1 Kawali beserta status wali kelas (tidak semua guru menjadi wali kelas)
                        </p>
                    </div>
                    {auth.user.akses_penuh && (
                        <Button onClick={() => setTampilForm((v) => !v)}>
                            <Plus className="mr-1 h-4 w-4" /> Tambah Guru
                        </Button>
                    )}
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        router.get('/data-guru', { cari }, { preserveState: true, replace: true });
                    }}
                    className="flex gap-2"
                >
                    <Input
                        value={cari}
                        onChange={(e) => setCari(e.target.value)}
                        placeholder="Cari kode guru, NIP, nama, email, status, atau kelas wali..."
                    />
                    <Button type="submit" variant="secondary">
                        <Search className="h-4 w-4" />
                    </Button>
                </form>

                {tampilForm && auth.user.akses_penuh && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Tambah Data Guru & Akun Login</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="grid gap-3 md:grid-cols-3">
                                <div>
                                    <Label>Kode Guru (di jadwal)</Label>
                                    <Input value={form.data.kode_guru} onChange={(e) => form.setData('kode_guru', e.target.value)} />
                                </div>
                                <div>
                                    <Label>NIP</Label>
                                    <Input value={form.data.nip} onChange={(e) => form.setData('nip', e.target.value)} />
                                </div>
                                <div>
                                    <Label>Nama Lengkap *</Label>
                                    <Input value={form.data.nama} onChange={(e) => form.setData('nama', e.target.value)} required />
                                </div>
                                <div>
                                    <Label>Email Akun (opsional)</Label>
                                    <Input type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                                </div>
                                <div>
                                    <Label>No. HP / WhatsApp</Label>
                                    <Input value={form.data.no_hp} onChange={(e) => form.setData('no_hp', e.target.value)} />
                                </div>
                                <div>
                                    <Label>Status Kepegawaian</Label>
                                    <Input value={form.data.status_kepegawaian} onChange={(e) => form.setData('status_kepegawaian', e.target.value)} />
                                </div>
                                <div className="md:col-span-3 flex justify-end gap-2">
                                    <Button type="button" variant="outline" onClick={() => setTampilForm(false)}>Batal</Button>
                                    <Button type="submit" disabled={form.processing}>Simpan</Button>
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
                                    <th className="p-3">Kode</th>
                                    <th className="p-3">Nama & NIP</th>
                                    <th className="p-3">Email</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Wali Kelas</th>
                                    <th className="p-3">Paraf</th>
                                    {auth.user.akses_penuh && <th className="p-3 text-right">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {daftarGuru.data.map((g) => (
                                    <tr key={g.id} className="border-b last:border-0">
                                        <td className="p-3 font-mono">{g.kode_guru || '-'}</td>
                                        <td className="p-3">
                                            <div className="font-medium">{g.nama}</div>
                                            <div className="text-xs text-muted-foreground">{g.nip || '-'}</div>
                                        </td>
                                        <td className="p-3">{g.email || '-'}</td>
                                        <td className="p-3">{g.status_kepegawaian || '-'}</td>
                                        <td className="p-3">
                                            {g.kelas_wali ? <Badge>{g.kelas_wali}</Badge> : <span className="text-muted-foreground">-</span>}
                                        </td>
                                        <td className="p-3">
                                            {g.punya_paraf ? (
                                                <Badge variant="secondary">Tersedia</Badge>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">Belum</span>
                                            )}
                                        </td>
                                        {auth.user.akses_penuh && (
                                            <td className="p-3 text-right">
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() => {
                                                        if (confirm(`Hapus guru ${g.nama}?`)) {
                                                            router.delete(`/data-guru/${g.id}`);
                                                        }
                                                    }}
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

DataGuruPage.layout = {
    breadcrumbs: [{ title: 'Data Guru', href: '/data-guru' }],
};
