import { cn } from '../ui/utils';

export function PageContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn('vf-page w-full max-w-[1600px] mx-auto', className)}>{children}</div>;
}
