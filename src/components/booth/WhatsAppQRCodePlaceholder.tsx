import React, { useState, useEffect } from 'react';
import { Smartphone, AlertCircle } from 'lucide-react';
import {
  buildSessionWhatsAppUrl,
  generateQRCodeDataUrl,
  getOperatorWhatsAppNumber,
} from '../../lib/whatsapp/whatsapp';

interface WhatsAppQRCodeProps {
  sessionCode?: string;
}

export const WhatsAppQRCodePlaceholder: React.FC<WhatsAppQRCodeProps> = ({ sessionCode = 'FK-DEMO' }) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [hasPhone, setHasPhone] = useState<boolean>(true);

  useEffect(() => {
    const operatorPhone = getOperatorWhatsAppNumber();
    setHasPhone(Boolean(operatorPhone));

    const clickToChatUrl = buildSessionWhatsAppUrl(sessionCode, operatorPhone);
    generateQRCodeDataUrl(clickToChatUrl)
      .then((dataUrl) => setQrUrl(dataUrl))
      .catch((err) => console.error('[WhatsAppQRCode] Failed to generate QR:', err));
  }, [sessionCode]);

  return (
    <div className="w-full max-w-sm mx-auto p-6 bg-booth-surface/95 border-2 border-emerald-500/40 rounded-3xl flex flex-col items-center text-center shadow-2xl backdrop-blur-md">
      {/* High-Contrast TV-Readable QR Code */}
      <div className="w-52 h-52 rounded-2xl bg-white p-3 flex flex-col items-center justify-center relative overflow-hidden mb-4 shadow-inner">
        {qrUrl ? (
          <img
            src={qrUrl}
            alt={`WhatsApp QR Code for Session ${sessionCode}`}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="w-full h-full bg-zinc-100 flex items-center justify-center animate-pulse">
            <span className="text-xs font-mono text-zinc-500">Generating QR...</span>
          </div>
        )}
      </div>

      {/* Session Identifier */}
      <div className="mb-3">
        <div className="text-[11px] font-mono text-zinc-400 uppercase tracking-widest">
          Session Code
        </div>
        <div className="text-2xl font-mono font-black text-emerald-400 tracking-wider">
          {sessionCode}
        </div>
        <div className="text-[11px] text-zinc-500 mt-0.5">
          Show this code if asked.
        </div>
      </div>

      {/* Helper message */}
      <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200 mb-1">
        <Smartphone className="w-4 h-4 text-emerald-400" />
        <span>Scan with phone to start WhatsApp chat</span>
      </div>

      {!hasPhone && (
        <div className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-300">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Operator WhatsApp number not set in Settings.</span>
        </div>
      )}
    </div>
  );
};
