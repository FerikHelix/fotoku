import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Wifi, QrCode, KeyRound, Copy, Check, ShieldCheck } from 'lucide-react';

interface PairingInfo {
  lanIp: string;
  httpPort: number;
  lanUrl: string;
  adminUrl: string;
  pairCode: string;
}

export const NetworkPanel: React.FC = () => {
  const [info, setInfo] = useState<PairingInfo | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    fetch('/pairing-info.json')
      .then((r) => r.json())
      .then((data: PairingInfo) => {
        setInfo(data);
        if (data.adminUrl) {
          QRCode.toDataURL(data.adminUrl, {
            width: 200,
            margin: 2,
            color: { dark: '#000000', light: '#ffffff' },
          }).then(setQrUrl);
        }
      })
      .catch(() => {});
  }, []);

  const handleCopyUrl = () => {
    if (!info?.adminUrl) return;
    navigator.clipboard.writeText(info.adminUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-5 rounded-3xl bg-booth-surface border border-booth-border shadow-xl space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-booth-border/60">
        <div className="flex items-center gap-2">
          <Wifi className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            BOOTH LOCAL NETWORK
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          ONLINE
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        {/* Network Details */}
        <div className="space-y-2.5 text-xs">
          <div>
            <span className="text-zinc-500 text-[11px] block">Local Address:</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-mono font-bold text-zinc-200">
                {info?.lanUrl || 'http://localhost:4321'}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                title="Copy admin link"
                className="p-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          </div>

          <div>
            <span className="text-zinc-500 text-[11px] block">Pairing Code:</span>
            <span className="font-mono text-xl font-extrabold text-pink-400 tracking-wider">
              {info?.pairCode || '482731'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Connect admin phone on same local Wi-Fi</span>
          </div>
        </div>

        {/* QR Code for Phone */}
        {qrUrl && (
          <div className="flex flex-col items-center p-3 bg-zinc-950/60 rounded-2xl border border-zinc-800">
            <div className="w-36 h-36 bg-white p-2 rounded-xl mb-1.5 shadow-md">
              <img src={qrUrl} alt="Admin Phone Pairing QR" className="w-full h-full object-contain" />
            </div>
            <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-tight">
              Scan with phone camera
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
