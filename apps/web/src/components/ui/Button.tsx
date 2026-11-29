import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon' | 'retry';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const secondary = 'border-border bg-surface px-3.5 text-primary hover:bg-surface-active';
const variants: Record<ButtonVariant, string> = {
  primary: 'border-accent bg-action px-3.5 text-action-text hover:brightness-95',
  secondary,
  ghost: 'px-3.5 text-tertiary hover:bg-surface-active hover:text-primary',
  icon: 'w-10 shrink-0 text-tertiary hover:bg-surface-active hover:text-primary',
  retry: secondary,
};

export function Button({ variant = 'primary', className = '', children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-transparent py-2 text-sm font-semibold disabled:opacity-55 [&>svg]:shrink-0 ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  fullWidthOnMobile?: boolean;
}

export function ActionButton({ children, fullWidthOnMobile = true, className = '', ...rest }: ActionButtonProps) {
  return <Button className={`${fullWidthOnMobile ? 'w-full sm:w-auto' : ''} ${className}`} {...rest}>{children}</Button>;
}
