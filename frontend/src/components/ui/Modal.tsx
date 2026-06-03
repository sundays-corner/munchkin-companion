import { ReactNode, useEffect } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function Modal({ open, onClose, title, children }: Props) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-brown/60 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg bg-parchment rounded-t-3xl border-t-4 border-gold shadow-2xl animate-slide-up pb-safe max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1.5 bg-gold/40 rounded-full mx-auto mt-3 mb-1" />
        {title && (
          <div className="px-6 py-3 border-b border-gold/30">
            <h2 className="font-display text-xl text-brown font-bold">{title}</h2>
          </div>
        )}
        <div className="px-6 py-4">{children}</div>
      </div>
    </div>
  );
}
