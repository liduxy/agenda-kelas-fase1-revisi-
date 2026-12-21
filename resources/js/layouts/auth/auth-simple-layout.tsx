import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background bg-paper-grid p-6 md:p-10">
            <div
                aria-hidden
                className="pointer-events-none absolute -top-28 -left-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute -right-24 -bottom-28 h-72 w-72 rounded-full bg-[var(--chart-3)]/10 blur-3xl"
            />

            <div className="relative w-full max-w-[400px]">
                <div className="rounded-2xl border border-border/80 bg-card p-7 shadow-lift md:p-8">
                    <div className="mb-7 flex flex-col items-center gap-4 text-center">
                        <Link
                            href={home()}
                            className="group flex items-center gap-2.5"
                        >
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/25 transition-transform duration-200 group-hover:scale-105">
                                <AppLogoIcon className="size-6 fill-current" />
                            </span>
                            <span className="text-left">
                                <span className="block text-sm font-semibold tracking-tight">
                                    SMK Negeri 1 Kawali
                                </span>
                                <span className="block text-[10px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                                    Buku Administrasi Kelas
                                </span>
                            </span>
                        </Link>

                        <div className="space-y-1.5">
                            <h1 className="text-xl font-semibold tracking-tight">
                                {title}
                            </h1>
                            {description && (
                                <p className="text-sm text-balance text-muted-foreground">
                                    {description}
                                </p>
                            )}
                        </div>
                    </div>
                    {children}
                </div>

                <p className="mt-5 text-center text-[11px] text-muted-foreground">
                    Sistem Agenda Kelas &bull; SMK Negeri 1 Kawali
                </p>
            </div>
        </div>
    );
}
