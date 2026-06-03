import { HTMLAttributes } from 'react';

interface Props extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'highlighted' | 'dark';
}

const variants = {
  default: 'bg-parchment border-2 border-gold/40 shadow-parchment',
  highlighted: 'bg-parchment border-2 border-gold shadow-gold',
  dark: 'bg-brown text-parchment border-2 border-gold/40',
};

export function Card({ variant = 'default', className = '', children, ...props }: Props) {
  return (
    <div className={`rounded-xl p-4 ${variants[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
}
