import { cn } from '../../utils/cn';
import { getInitials } from '../../utils/formatters';

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
};

export function Avatar({ name, color = '#4f46e5', size = 'sm', className = '' }) {
  return (
    <span
      title={name}
      style={{ backgroundColor: color || '#4f46e5' }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none',
        SIZE_CLASSES[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
