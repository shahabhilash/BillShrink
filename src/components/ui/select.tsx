import * as React from 'react';

import { cn } from '@/lib/utils';

import { Label } from './label';

export interface SelectProps extends React.ComponentProps<'select'> {
  label?: string;
  hint?: string;
  error?: string;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, id, label, hint, error, children, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? (label ? generatedId : undefined);
    const hintId = selectId && hint ? `${selectId}-hint` : undefined;
    const errorId = selectId && error ? `${selectId}-error` : undefined;
    const describedBy = [props['aria-describedby'], errorId, !error ? hintId : undefined]
      .filter(Boolean)
      .join(' ');

    const control = (
      <select
        id={selectId}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy || undefined}
        className={cn(
          'flex min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background transition-colors duration-fast ease-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-destructive focus-visible:ring-destructive',
          className,
        )}
        ref={ref}
        {...props}
      >
        {children}
      </select>
    );

    if (!label && !hint && !error) {
      return control;
    }

    return (
      <div className="space-y-1.5">
        {label && <Label htmlFor={selectId}>{label}</Label>}
        {control}
        {hint && !error && (
          <p id={hintId} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  },
);
Select.displayName = 'Select';

export { Select };
