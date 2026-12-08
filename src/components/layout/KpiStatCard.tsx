import { cn } from '../ui/utils';
import type { LucideIcon } from 'lucide-react';

interface KpiStatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  trend?: string;
  loading?: boolean;
  className?: string;
  accentClassName?: string;
}

export function KpiStatCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  loading,
  className,
  accentClassName,
}: KpiStatCardProps) {
  return (
    <div
      className={cn(
        'vf-card-surface relative overflow-hidden transition-colors',
        className
      )}
      style={{ padding: 'var(--vf-card-pad)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {label}
          </p>
          {loading ? (
            <div className="mt-2 h-8 w-20 rounded-md bg-muted animate-pulse" />
          ) : (
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {value}
            </p>
          )}
          {(hint || trend) && (
            <p className="mt-1 text-xs text-muted-foreground truncate">
              {trend ? <span className="text-success font-medium mr-1">{trend}</span> : null}
              {hint}
            </p>
          )}
        </div>
        {Icon ? (
          <span
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary',
              accentClassName
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={1.75} />
          </span>
        ) : null}
      </div>
    </div>
  );
}
