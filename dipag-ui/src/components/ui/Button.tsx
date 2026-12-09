import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-blue-700 text-white shadow-card hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none border border-transparent',
  secondary: 'bg-white text-slate-700 border border-slate-300/80 shadow-card hover:bg-slate-50 hover:border-slate-300 disabled:text-slate-400 disabled:shadow-none',
  ghost: 'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-semibold',
        // Al presionar se hunde un poco: confirma que el clic llegó
        'transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out-strong motion-safe:active:scale-[0.97]',
        'disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});
