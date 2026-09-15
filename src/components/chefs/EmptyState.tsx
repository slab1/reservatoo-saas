import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ChefHat, SearchX, CalendarX, LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

type EmptyVariant = 'no-data' | 'no-results' | 'no-bookings';

interface EmptyStateProps {
  variant?: EmptyVariant;
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  children?: ReactNode;
  className?: string;
}

const variantIcon: Record<EmptyVariant, LucideIcon> = {
  'no-data': ChefHat,
  'no-results': SearchX,
  'no-bookings': CalendarX,
};

export function EmptyState({
  variant = 'no-data',
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  children,
  className,
}: EmptyStateProps) {
  const Icon = icon ?? variantIcon[variant];
  return (
    <Card
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center border-dashed bg-muted/30 px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
        <Icon className="h-7 w-7 text-primary" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      {children && <div className="mt-4 w-full max-w-md">{children}</div>}
      {(actionLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {actionLabel && onAction && (
            <Button onClick={onAction} className="min-h-11">
              {actionLabel}
            </Button>
          )}
          {secondaryLabel && onSecondary && (
            <Button variant="outline" onClick={onSecondary} className="min-h-11">
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
