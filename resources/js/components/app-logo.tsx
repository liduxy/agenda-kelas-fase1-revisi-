import { usePage } from '@inertiajs/react';

import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <>
            <div className="flex aspect-square size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/25">
                <AppLogoIcon className="size-5 fill-current" />
            </div>
            <div className="ml-2.5 grid min-w-0 flex-1 text-left">
                <span className="line-clamp-2 text-[13px] leading-[1.25] font-semibold tracking-tight">
                    {name}
                </span>
            </div>
        </>
    );
}
