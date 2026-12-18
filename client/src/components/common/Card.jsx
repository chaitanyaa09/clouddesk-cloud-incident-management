import { cn } from '../../utils/cn';

export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={cn('rounded-xl border bg-surface text-foreground shadow-card', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={cn('px-5 py-4 border-b flex items-center justify-between gap-4', className)}>{children}</div>;
}

export function CardTitle({ children, className = '' }) {
  return <h3 className={cn('text-sm font-semibold tracking-tight text-foreground', className)}>{children}</h3>;
}

export function CardContent({ children, className = '' }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}
