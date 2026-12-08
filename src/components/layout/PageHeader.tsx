import { cn } from '../ui/utils';

interface PageHeaderProps {
  /** Si el Header global ya muestra el título, usa showTitle=false y solo acciones */
  title?: string;
  description?: string;
  showTitle?: boolean;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Encabezado de página único. Evita duplicar el h1 del Header global.
 */
export function PageHeader({
  title,
  description,
  showTitle = false,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between',
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        {showTitle && title ? <h1 className="vf-page-title">{title}</h1> : null}
        {description ? (
          <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      ) : null}
    </div>
  );
}
