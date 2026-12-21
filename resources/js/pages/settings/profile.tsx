import { Head, router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile() {
    const { auth } = usePage<PageProps>().props;
    const { data, setData, processing, errors } = useForm<{
        nama: string;
        email: string;
        no_whatsapp: string;
        tanda_tangan: File | null;
    }>({
        nama: auth.user.nama ?? auth.user.name,
        email: auth.user.email,
        no_whatsapp: auth.user.no_whatsapp ?? '',
        tanda_tangan: null,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        router.post(
            '/settings/profile',
            {
                _method: 'patch',
                nama: data.nama,
                email: data.email,
                no_whatsapp: data.no_whatsapp,
                ...(data.tanda_tangan ? { tanda_tangan: data.tanda_tangan } : {}),
            },
            { forceFormData: true, preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Pengaturan Profil" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profil & Paraf / Tanda Tangan Digital"
                    description="Perbarui identitas akun, nomor WhatsApp, serta unggah gambar paraf/tanda tangan untuk pengisian otomatis pada agenda dan cetak PDF."
                />

                <form onSubmit={submit} className="space-y-5">
                    <div className="grid gap-2">
                        <Label htmlFor="nama">Nama Lengkap</Label>
                        <Input
                            id="nama"
                            value={data.nama}
                            onChange={(e) => setData('nama', e.target.value)}
                            required
                        />
                        <InputError message={errors.nama} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="email">Alamat Email</Label>
                        <Input
                            id="email"
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            required
                        />
                        <InputError message={errors.email} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="no_whatsapp">Nomor WhatsApp (opsional)</Label>
                        <Input
                            id="no_whatsapp"
                            value={data.no_whatsapp}
                            onChange={(e) => setData('no_whatsapp', e.target.value)}
                            placeholder="08xxxxxxxxxx"
                        />
                        <InputError message={errors.no_whatsapp} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="tanda_tangan">
                            Unggah Paraf / Tanda Tangan Digital (PNG transparan disarankan)
                        </Label>
                        {auth.user.url_tanda_tangan && (
                            <div className="w-fit rounded-xl border border-border/70 bg-card p-3">
                                <img
                                    src={auth.user.url_tanda_tangan}
                                    alt="Tanda tangan saat ini"
                                    className="max-h-20 object-contain"
                                />
                            </div>
                        )}
                        <Input
                            id="tanda_tangan"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) =>
                                setData('tanda_tangan', e.target.files?.[0] ?? null)
                            }
                        />
                        <InputError message={errors.tanda_tangan} />
                    </div>

                    <Button type="submit" disabled={processing}>
                        Simpan Perubahan
                    </Button>
                </form>
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Pengaturan Profil',
            href: edit(),
        },
    ],
};
