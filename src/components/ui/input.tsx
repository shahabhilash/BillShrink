import * as React from 'react';

import { cn } from '@/lib/utils';

import { Label } from './label';

export interface InputProps extends React.ComponentProps<'input'> {
  label?: string;
  hint?: string;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, id, label, hint, error, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? (label ? generatedId : undefined);
    const hintId = inputId && hint ? `${inputId}-hint` : undefined;
    const errorId = inputId && error ? `${inputId}-error` : undefined;
    const describedBy = [props['aria-describedby'], errorId, !error ? hintId : undefined]
      .filter(Boolean)
      .join(' ');

    const control = (
      <input
        id={inputId}
        type={type}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy || undefined}
        className={cn(
          'flex min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground ring-offset-background transition-colors duration-fast ease-brand file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
          error && 'border-destructive focus-visible:ring-destructive',
          className,
        )}
        ref={ref}
        {...props}
      />
    );

    if (!label && !hint && !error) {
      return control;
    }

    return (
      <div className="space-y-1.5">
        {label && <Label htmlFor={inputId}>{label}</Label>}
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
Input.displayName = 'Input';

export { Input };
