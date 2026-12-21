import { Head, Link, router } from '@inertiajs/react';
import { Bell, CheckCheck, CheckCircle2, ClipboardEdit } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type ItemNotif = {
    id: string;
    judul: string;
    pesan: string;
    tautan: string | null;
    jenis: string;
    dibaca: boolean;
    waktu: string;
    wajib?: boolean;
};

type Props = {
    tanggungan?: ItemNotif[];
    notifikasi: ItemNotif[];
};

export default function NotifikasiPage({ tanggungan = [], notifikasi }: Props) {
    return (
        <>
            <Head title="Pemberitahuan & Tanggungan Pengisian" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="page-title">Pemberitahuan & Tanggungan Pengisian</h1>
                        <p className="text-sm text-muted-foreground">
                            Daftar kewajiban agenda / absensi yang belum Anda isi serta riwayat pengingat sistem
                        </p>
                    </div>
                    {notifikasi.some((n) => !n.dibaca) && (
                        <Button variant="outline" size="sm" onClick={() => router.post('/notifikasi/dibaca-semua')}>
                            <CheckCheck className="mr-1.5 h-4 w-4" /> Tandai Riwayat Dibaca
                        </Button>
                    )}
                </div>

                {/* Bagian 1: Tanggungan Belum Mengisi (Otomatis hilang setelah diisi) */}
                <Card className={tanggungan.length > 0 ? 'border-red-200 dark:border-red-900' : ''}>
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ClipboardEdit className="h-4 w-4 text-destructive" />
                                Tanggungan Belum Diisi ({tanggungan.length})
                            </CardTitle>
                            {tanggungan.length > 0 && (
                                <Badge variant="destructive">Wajib Dilengkapi</Badge>
                            )}
                        </div>
                        <CardDescription>
                            Item di bawah ini akan otomatis hilang begitu Anda selesai mengisi agenda atau absensi terkait.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="divide-y p-0">
                        {tanggungan.length === 0 ? (
                            <div className="flex items-center gap-2.5 p-5 text-sm text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="h-5 w-5 shrink-0" />
                                <span>Semua kewajiban pengisian Anda saat ini sudah lengkap!</span>
                            </div>
                        ) : (
                            tanggungan.map((t) => (
                                <div
                                    key={t.id}
                                    className="flex flex-wrap items-center justify-between gap-3 bg-red-50/40 p-4 text-sm dark:bg-red-950/15"
                                >
                                    <div className="space-y-0.5">
                                        <div className="font-semibold">{t.judul}</div>
                                        <p className="text-muted-foreground">{t.pesan}</p>
                                    </div>
                                    {t.tautan && (
                                        <Button size="sm" asChild>
                                            <Link href={t.tautan}>Isi Sekarang</Link>
                                        </Button>
                                    )}
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>

                {/* Bagian 2: Riwayat Pesan Pengingat */}
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Riwayat Pesan Pengingat</CardTitle>
                    </CardHeader>
                    <CardContent className="divide-y p-0">
                        {notifikasi.length === 0 ? (
                            <div className="flex flex-col items-center gap-2 p-10 text-sm text-muted-foreground">
                                <Bell className="h-8 w-8 opacity-40" />
                                <p>Belum ada pesan pengingat masuk.</p>
                            </div>
                        ) : (
                            notifikasi.map((n) => (
                                <div
                                    key={n.id}
                                    className={`flex items-start justify-between gap-4 p-4 text-sm ${n.dibaca ? 'opacity-70' : 'bg-muted/30'}`}
                                >
                                    <div className="space-y-1">
                                        <div className="font-semibold">{n.judul}</div>
                                        <p className="text-muted-foreground">{n.pesan}</p>
                                        <div className="text-xs text-muted-foreground">{n.waktu}</div>
                                    </div>
                                    <div className="flex shrink-0 gap-2">
                                        {n.tautan && (
                                            <Button size="sm" variant="outline" asChild>
                                                <Link href={n.tautan}>Buka</Link>
                                            </Button>
                                        )}
                                        {!n.dibaca && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => router.post(`/notifikasi/${n.id}/dibaca`)}
                                            >
                                                Dibaca
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

NotifikasiPage.layout = {
    breadcrumbs: [{ title: 'Pemberitahuan', href: '/notifikasi' }],
};
