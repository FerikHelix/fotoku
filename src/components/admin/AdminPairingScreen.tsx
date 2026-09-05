import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Smartphone, QrCode, AlertCircle, ArrowRight, RefreshCw, KeyRound } from 'lucide-react';

interface AdminPairingScreenProps {
  onPair: (code: string) => void;
  isConnecting: boolean;
  error: string | null;
}

interface PairingInfo {
  lanIp: string;
  httpPort: number;
  lanUrl: string;
  adminUrl: string;
  pairCode: string;
}

export const AdminPairingScreen: React.FC<AdminPairingScreenProps> = ({
  onPair,
  isConnecting,
  error,
}) => {
  const [inputCode, setInputCode] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [pairingInfo, setPairingInfo] = useState<PairingInfo | null>(null);

  // Attempt to load pairing info from server for QR generation (useful on laptop/admin display)
  useEffect(() => {
    fetch('/pairing-info.json')
      .then((res) => res.json())
      .then((data: PairingInfo) => {
        setPairingInfo(data);
        if (data.adminUrl) {
          QRCode.toDataURL(data.adminUrl, {
            width: 240,
            margin: 2,
            color: { dark: '#000000', light: '#ffffff' },
          }).then(setQrDataUrl);
        }
      })
      .catch(() => {
        // May fail if offline or static preview without file write
      });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputCode.trim().length >= 4) {
      onPair(inputCode.trim());
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto p-4 flex flex-col items-center text-center animate-scale-in">
      {/* Brand Header */}
      <div className="mb-5">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-600 flex items-center justify-center text-white font-display font-black text-2xl shadow-lg shadow-pink-500/30 mx-auto mb-2">
          F
        </div>
        <h2 className="text-xl font-display font-bold text-white tracking-tight">
          FOTOKU ADMIN
        </h2>
        <p className="text-xs text-zinc-400">Connect to your photo booth</p>
      </div>

      {/* QR Code Container (If available on laptop or local display) */}
      {qrDataUrl && (
        <div className="w-full p-4 bg-booth-surface border border-booth-border rounded-3xl shadow-xl mb-5 flex flex-col items-center">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400 mb-2">
            <QrCode className="w-4 h-4" />
            <span>SCAN WITH SMARTPHONE</span>
          </div>

          <div className="w-48 h-48 bg-white p-2.5 rounded-2xl shadow-md mb-2">
            <img src={qrDataUrl} alt="Pairing QR Code" className="w-full h-full object-contain" />
          </div>

          <p className="text-[11px] text-zinc-400">
            Open camera on operator phone to connect automatically
          </p>

          {pairingInfo?.pairCode && (
            <div className="mt-2 text-xs font-mono text-zinc-300">
              Booth Code:{' '}
              <span className="font-bold text-pink-400 tracking-wider">
                {pairingInfo.pairCode}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Pairing Code Form */}
      <div className="w-full p-5 bg-booth-surface border border-booth-border rounded-3xl shadow-xl">
        <div className="flex items-center justify-center gap-2 mb-3 text-xs font-mono font-bold text-zinc-300">
          <KeyRound className="w-4 h-4 text-pink-400" />
          <span>ENTER PAIRING CODE</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              placeholder="e.g. 482731"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.replace(/\D/g, ''))}
              className="w-full py-3 px-4 bg-booth-bg border-2 border-booth-border focus:border-pink-500 rounded-2xl text-center font-mono font-extrabold text-2xl tracking-[0.25em] text-white outline-none transition-colors placeholder:text-zinc-600 placeholder:tracking-normal placeholder:text-sm"
            />
          </div>

          {error && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-rose-400 py-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isConnecting || inputCode.length < 4}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs font-extrabold shadow-lg shadow-pink-500/25 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isConnecting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>CONNECTING...</span>
              </>
            ) : (
              <>
                <span>CONNECT TO BOOTH</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
