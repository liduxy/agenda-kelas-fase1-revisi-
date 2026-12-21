import { Link, usePage } from '@inertiajs/react';
import {
    Bell,
    BookOpenCheck,
    Bot,
    CalendarClock,
    CalendarDays,
    ClipboardCheck,
    Eye,
    FileSpreadsheet,
    GraduationCap,
    History,
    LayoutGrid,
    Settings2,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { Auth, NavItem, SemesterAktif } from '@/types';

type SharedProps = {
    auth: Auth;
    semesterAktif?: SemesterAktif | null;
};

export function AppSidebar() {
    const { auth, semesterAktif } = usePage<SharedProps>().props;
    const user = auth?.user;
    const bukanSiswa = user && user.peran !== 'siswa';
    const aksesPenuh = Boolean(user?.akses_penuh);
    const punyaPerwalian = Boolean(user?.kelas_wali) || aksesPenuh;

    const labelAgenda = user?.peran === 'guru' ? 'Agenda Mengajar' : 'Agenda Kelas';

    const navUtama: NavItem[] = [
        { title: 'Beranda', href: '/dashboard', icon: LayoutGrid },
        { title: 'Jadwal Kelas', href: '/jadwal-kelas', icon: CalendarDays },
        { title: 'Jadwal Guru', href: '/jadwal-guru', icon: CalendarClock },
        { title: labelAgenda, href: '/agenda-kelas', icon: BookOpenCheck },
    ];

    if (punyaPerwalian) {
        navUtama.push({
            title: user?.kelas_wali
                ? `Agenda Perwalian (${user.kelas_wali.nama})`
                : 'Agenda Perwalian',
            href: '/agenda-perwalian',
            icon: Eye,
        });
    }

    navUtama.push({ title: 'Absensi Siswa', href: '/absensi-siswa', icon: ClipboardCheck });

    if (punyaPerwalian || user?.peran === 'siswa') {
        navUtama.push({
            title: user?.peran === 'siswa' ? 'Rekap Kelas' : 'Rekap Wali Kelas',
            href: '/rekap',
            icon: FileSpreadsheet,
        });
    }

    navUtama.push(
        {
            title:
                user?.notifikasi_belum_dibaca > 0
                    ? `Pemberitahuan (${user.notifikasi_belum_dibaca})`
                    : 'Pemberitahuan',
            href: '/notifikasi',
            icon: Bell,
        },
        { title: 'Asisten Chatbot', href: '/chatbot', icon: Bot },
    );

    if (bukanSiswa) {
        navUtama.push(
            { title: 'Data Guru', href: '/data-guru', icon: Users },
            { title: 'Data Kelas', href: '/data-kelas', icon: GraduationCap },
            { title: 'Aktivitas Login', href: '/aktivitas-login', icon: History },
        );
    }

    if (aksesPenuh) {
        navUtama.push({
            title: 'Pengaturan Akademik',
            href: '/pengaturan-akademik',
            icon: Settings2,
        });
    }

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader className="gap-2.5 px-3 pt-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            asChild
                            className="h-11 rounded-xl px-1.5 hover:bg-sidebar-accent/40 active:bg-sidebar-accent/40"
                        >
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                {semesterAktif && (
                    <div className="mx-1 flex items-center gap-2 rounded-xl border border-sidebar-border/70 bg-sidebar-accent/40 px-2.5 py-2 text-[11px] text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary ring-3 ring-primary/15" />
                        <span className="truncate font-medium">{semesterAktif.label}</span>
                    </div>
                )}
            </SidebarHeader>

            <SidebarContent className="px-1 py-1">
                <NavMain items={navUtama} />
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border/70 p-2.5">
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
