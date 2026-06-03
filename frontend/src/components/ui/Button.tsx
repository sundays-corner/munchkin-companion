import { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'gold' | 'crimson' | 'brown' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

const variants = {
  gold: 'bg-gold text-brown font-semibold border-2 border-gold-dark hover:bg-gold-light active:scale-95 shadow-gold',
  crimson: 'bg-crimson text-parchment font-semibold border-2 border-crimson-dark hover:bg-crimson-light active:scale-95',
  brown: 'bg-brown text-parchment font-semibold border-2 border-brown-mid hover:bg-brown-mid active:scale-95',
  ghost: 'bg-transparent text-brown border-2 border-brown/30 hover:border-gold hover:text-gold active:scale-95',
};
const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-5 py-2.5 text-base', lg: 'px-7 py-3.5 text-lg' };

export function Button({ variant = 'gold', size = 'md', className = '', children, ...props }: Props) {
  return (
    <button
      className={`rounded-lg font-body transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
