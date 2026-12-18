import { cn } from '../../utils/cn';
import {
  INCIDENT_STATUS_META,
  PRIORITY_META,
  SERVICE_STATUS_META,
} from '../../utils/formatters';

export function StatusBadge({ status, type = 'incident', className = '' }) {
  const map = type === 'service' ? SERVICE_STATUS_META : INCIDENT_STATUS_META;
  const meta = map[status] || {
    label: status || 'Unknown',
    className: 'bg-muted text-muted-foreground border-border',
    dotClass: 'bg-muted-foreground',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        meta.className,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority, className = '' }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        meta.className,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
      {meta.label}
    </span>
  );
}
