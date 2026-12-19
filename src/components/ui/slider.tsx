'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';

import { Label } from './label';

export interface SliderProps extends Omit<React.ComponentProps<'input'>, 'type'> {
  label?: string;
  valueLabel?: string;
  hint?: string;
  error?: string;
}

const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ className, id, label, valueLabel, hint, error, ...props }, ref) => {
    const generatedId = React.useId();
    const sliderId = id ?? (label ? generatedId : undefined);
    const hintId = sliderId && hint ? `${sliderId}-hint` : undefined;
    const errorId = sliderId && error ? `${sliderId}-error` : undefined;
    const describedBy = [props['aria-describedby'], errorId, !error ? hintId : undefined]
      .filter(Boolean)
      .join(' ');

    return (
      <div className="space-y-1.5">
        {(label || valueLabel) && (
          <div className="flex items-center justify-between gap-2">
            {label && <Label htmlFor={sliderId}>{label}</Label>}
            {valueLabel && (
              <span className="text-xs font-semibold tabular-nums text-foreground">
                {valueLabel}
              </span>
            )}
          </div>
        )}
        <div className="flex min-h-[44px] items-center">
          <input
            id={sliderId}
            type="range"
            aria-invalid={error ? true : props['aria-invalid']}
            aria-describedby={describedBy || undefined}
            className={cn(
              'h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
              className,
            )}
            ref={ref}
            {...props}
          />
        </div>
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
Slider.displayName = 'Slider';

export { Slider };
