import React, { useState, useEffect } from 'react';
import type { CustomerSession } from '../../lib/storage/sessions';
import {
  buildWhatsAppUrl,
  generateQRCodeDataUrl,
  getWhatsAppTemplate,
  formatWhatsAppMessage,
} from '../../lib/whatsapp/whatsapp';
import { X, Copy, ExternalLink, Check, QrCode, MessageSquare } from 'lucide-react';

interface WhatsAppQRModalProps {
  session: CustomerSession;
  isOpen: boolean;
  onClose: () => void;
}

export const WhatsAppQRModal: React.FC<WhatsAppQRModalProps> = ({
  session,
  isOpen,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [targetUrl, setTargetUrl] = useState<string>('');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;

    const template = getWhatsAppTemplate();
    const formattedMsg = formatWhatsAppMessage(template, session.customerName);
    const url = buildWhatsAppUrl(session.whatsappNumber, session.customerName, template);

    setMessage(formattedMsg);
    setTargetUrl(url);

    generateQRCodeDataUrl(url)
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch((err) => console.error('[Fotoku QR] Failed to generate QR:', err));
  }, [isOpen, session]);

  if (!isOpen) return null;

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleOpenWhatsApp = () => {
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-scale-in">
      <div className="relative w-full max-w-sm bg-booth-surface border border-booth-border rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-booth-bg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 mb-1 text-emerald-400 text-xs font-mono font-bold tracking-widest uppercase">
          <QrCode className="w-4 h-4" />
          <span>SCAN UNTUK WHATSAPP</span>
        </div>

        <h3 className="text-xl font-display font-bold text-white mb-4">
          {session.customerName}
        </h3>

        {/* QR Code Container */}
        <div className="w-64 h-64 bg-white p-3 rounded-2xl shadow-xl flex items-center justify-center mb-4">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="WhatsApp Click to Chat QR Code"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs animate-pulse">
              Generating QR Code...
            </div>
          )}
        </div>

        <p className="text-xs text-zinc-400 mb-4 px-2">
          Scan dengan kamera HP untuk membuka chat WhatsApp langsung.
        </p>

        {/* Formatted Message Box */}
        <div className="w-full bg-booth-bg/90 border border-booth-border rounded-xl p-3 text-left mb-4">
          <div className="flex items-center justify-between mb-1 text-[11px] text-zinc-400">
            <span className="flex items-center gap-1 font-semibold text-zinc-300">
              <MessageSquare className="w-3 h-3 text-emerald-400" />
              Pesan Template
            </span>
          </div>
          <p className="text-xs text-zinc-300 italic break-words">"{message}"</p>
        </div>

        {/* Action Controls for Operator */}
        <div className="w-full grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyMessage}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 transition-all active:scale-95"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Pesan</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenWhatsApp}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-bold shadow-lg shadow-emerald-500/25 transition-all active:scale-95"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Buka WA</span>
          </button>
        </div>
      </div>
    </div>
  );
};
