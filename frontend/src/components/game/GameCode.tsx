import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Card } from '../ui/Card';

interface Props { code: string; showQr?: boolean; }

export function GameCode({ code, showQr }: Props) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (showQr) {
    return (
      <Card variant="highlighted" className="text-center">
        <p className="font-body text-sm text-brown/60 mb-3">Scansiona per unirti</p>
        <div className="flex justify-center mb-3">
          <div className="bg-white p-3 rounded-xl inline-block">
            <QRCodeSVG
              value={`${import.meta.env.VITE_APP_URL ?? window.location.origin}/?code=${code}`}
              size={160}
              bgColor="#ffffff"
              fgColor="#2d1a0e"
              level="M"
            />
          </div>
        </div>
        <button onClick={copy} className="group">
          <span className="font-display text-4xl font-black text-brown tracking-widest group-hover:text-gold transition-colors">
            {code}
          </span>
        </button>
        <p className="font-body text-xs text-brown/50 mt-1">
          {copied ? '✓ Copiato!' : 'Tocca per copiare'}
        </p>
      </Card>
    );
  }

  return (
    <button onClick={copy} className="group flex flex-col items-center">
      <span className="font-display text-lg font-black text-gold tracking-widest group-hover:text-gold/70 transition-colors">
        {code}
      </span>
      <span className="font-body text-parchment/40 text-xs">{copied ? '✓' : '⧉'}</span>
    </button>
  );
}
