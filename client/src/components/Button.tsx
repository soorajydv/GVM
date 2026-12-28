import { LoaderCircle, type LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: LucideIcon;
  busy?: boolean;
}

export function Button({ variant = 'secondary', icon: Icon, busy, disabled, children, ...props }: ButtonProps) {
  return (
    <button type="button" className={`button button--${variant}`} disabled={disabled || busy} {...props}>
      {busy ? <LoaderCircle className="spin" size={16} aria-hidden /> : Icon && <Icon size={16} aria-hidden />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ComponentProps<'button'> {
  icon: LucideIcon;
  label: string;
}

export function IconButton({ icon: Icon, label, className = '', ...props }: IconButtonProps) {
  return (
    <button type="button" className={`icon-button ${className}`} aria-label={label} title={label} {...props}>
      <Icon size={16} aria-hidden />
    </button>
  );
}
