import { ReactNode } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Spinner } from '../ui/Spinner';

export function AuthGate({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-parchment flex flex-col items-center justify-center gap-4">
        <div className="text-6xl">⚔️</div>
        <h1 className="font-display text-2xl text-brown font-bold">Munchkin Companion</h1>
        <Spinner size="lg" />
        <p className="font-body text-brown/60 text-sm">Connessione in corso...</p>
      </div>
    );
  }

  return <>{children}</>;
}
