import { Moon, Sun } from 'lucide-react';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isDark = resolvedAppearance === 'dark';

    return (
        <button
            type="button"
            onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            title={isDark ? 'Mode terang' : 'Mode gelap'}
            className={cn(
                'relative inline-flex h-9 w-[60px] shrink-0 items-center rounded-full border border-border/80 bg-muted/70 p-1 text-muted-foreground transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
                className,
            )}
        >
            <Sun className="absolute left-2 h-3.5 w-3.5" />
            <Moon className="absolute right-2 h-3.5 w-3.5" />
            <span
                className={cn(
                    'relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-card text-primary shadow-sm ring-1 ring-border/70 transition-transform duration-300 ease-out',
                    isDark ? 'translate-x-[24px]' : 'translate-x-0',
                )}
            >
                {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </span>
        </button>
    );
}
