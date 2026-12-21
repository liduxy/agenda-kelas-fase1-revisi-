import { Link, usePage } from '@inertiajs/react';
import { CalendarDays } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { NotifikasiMenu } from '@/components/notifikasi-menu';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType, SemesterAktif } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { semesterAktif } = usePage<{ semesterAktif?: SemesterAktif | null }>().props;
    const pekan = semesterAktif?.pekan_hari_ini;

    return (
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-background/80 px-4 backdrop-blur-md transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
                <span className="mr-1 hidden h-4 w-px bg-border sm:block" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="ml-auto flex items-center gap-2">
                {pekan && (
                    <Badge
                        variant="outline"
                        className="hidden gap-1.5 border-border/80 bg-card/70 text-[11px] font-medium sm:inline-flex"
                    >
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${
                                pekan === 'libur' ? 'bg-muted-foreground/60' : 'bg-primary'
                            }`}
                        />
                        {pekan === 'libur' ? 'Hari Libur' : `Pekan ${pekan.toUpperCase()}`}
                    </Badge>
                )}
                <Button
                    variant="ghost"
                    size="sm"
                    className="hidden h-8 text-xs text-muted-foreground hover:text-foreground md:inline-flex"
                    asChild
                >
                    <Link href="/">
                        <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
                        Jadwal aSc
                    </Link>
                </Button>
                <ThemeToggle />
                <NotifikasiMenu />
            </div>
        </header>
    );
}
