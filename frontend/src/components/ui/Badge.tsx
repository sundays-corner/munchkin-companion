import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  variant?: 'gold' | 'crimson' | 'brown' | 'green';
  size?: 'sm' | 'md';
}

const variants = {
  gold: 'bg-gold text-brown border border-gold-dark',
  crimson: 'bg-crimson text-parchment border border-crimson-dark',
  brown: 'bg-brown text-parchment border border-brown-mid',
  green: 'bg-emerald-600 text-white border border-emerald-700',
};
const sizes = { sm: 'px-2 py-0.5 text-xs', md: 'px-3 py-1 text-sm' };

export function Badge({ children, variant = 'gold', size = 'sm' }: Props) {
  return (
    <span className={`inline-flex items-center rounded-full font-body font-semibold ${variants[variant]} ${sizes[size]}`}>
      {children}
    </span>
  );
}
