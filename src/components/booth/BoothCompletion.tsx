import React, { useState, useEffect } from 'react';
import { WhatsAppQRCodePlaceholder } from './WhatsAppQRCodePlaceholder';
import { Sparkles, Download, RotateCcw, Clock, Columns } from 'lucide-react';
import { PhotoComposer } from '../../lib/photo/PhotoComposer';
import { loadBoothSettings } from '../../lib/settings/boothSettings';
import confetti from 'canvas-confetti';

interface BoothCompletionProps {
  photos: Blob[];
  sessionCode?: string;
  onRestartSession: () => void;
}

export const BoothCompletion: React.FC<BoothCompletionProps> = ({
  photos,
  sessionCode = 'FK-LIVE',
  onRestartSession,
}) => {
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [stripBlob, setStripBlob] = useState<Blob | null>(null);
  const [stripUrl, setStripUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'strip'>('grid');
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  useEffect(() => {
    const urls = photos.map((blob) => URL.createObjectURL(blob));
    setPhotoUrls(urls);

    try {
      confetti({
        particleCount: 100,
        spread: 90,
        origin: { y: 0.5 },
        colors: ['#ec4899', '#f43f5e', '#a855f7', '#38bdf8', '#fbbf24'],
      });
    } catch {}

    const settings = loadBoothSettings();

    // Generate 2x6 Photo Strip if multiple photos
    if (photos.length >= 2) {
      const composer = new PhotoComposer(1600, 1200);
      composer
        .composePhotoStrip(photos, {
          eventTitle: settings.eventTitle || undefined,
          footerCredit: 'Fotoku — by FerikHelix',
        })
        .then((strip) => {
          setStripBlob(strip);
          const sUrl = URL.createObjectURL(strip);
          setStripUrl(sUrl);
          if (settings.outputMode === 'strip') {
            setViewMode('strip');
          }
        })
        .catch((err) => {
          console.warn('[BoothCompletion] Strip composition skipped:', err);
        });
    }

    // Auto Reset Timer
    const duration = typeof settings.autoResetDuration === 'number' ? settings.autoResetDuration : 15;

    if (duration > 0) {
      setSecondsRemaining(duration);
      const timer = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(timer);
            onRestartSession();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        clearInterval(timer);
        urls.forEach((url) => URL.revokeObjectURL(url));
        if (stripUrl) URL.revokeObjectURL(stripUrl);
      };
    }

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      if (stripUrl) URL.revokeObjectURL(stripUrl);
    };
  }, [photos, onRestartSession]);

  const handleDownloadAll = () => {
    photos.forEach((blob, idx) => {
      setTimeout(() => {
        PhotoComposer.downloadPhoto(blob, `fotoku-${sessionCode}-photo-${idx + 1}.png`);
      }, idx * 250);
    });

    if (stripBlob) {
      setTimeout(() => {
        PhotoComposer.downloadPhoto(stripBlob, `fotoku-${sessionCode}-strip-2x6.png`);
      }, photos.length * 250);
    }
  };

  const handleDownloadStrip = () => {
    if (stripBlob) {
      PhotoComposer.downloadPhoto(stripBlob, `fotoku-${sessionCode}-strip-2x6.png`);
    }
  };


  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center animate-scale-in py-4 select-none">
      {/* 1. Celebration Header */}
      <div className="mb-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/20 text-pink-300 font-bold text-xs uppercase tracking-wider border border-pink-500/30 mb-2.5">
          <Sparkles className="w-4 h-4 text-pink-400" />
          <span>Session Complete</span>
        </div>
        <h2 className="text-4xl md:text-6xl font-display font-black text-white tracking-tight">
          ALL DONE! ✨
        </h2>
        <p className="text-sm md:text-base text-zinc-400 mt-1">
          Your photos have been captured and saved locally.
        </p>
      </div>

      {/* 2. Photo Preview (Grid or 2x6 Strip) */}
      {stripUrl && (
        <div className="flex items-center gap-2 mb-4 bg-zinc-900/90 p-1.5 rounded-full border border-zinc-800">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-3.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-pink-500 text-white shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Photos ({photos.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('strip')}
            className={`px-3.5 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'strip'
                ? 'bg-pink-500 text-white shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Columns className="w-3 h-3" />
            <span>2x6 Photo Strip</span>
          </button>
        </div>
      )}

      {viewMode === 'grid' || !stripUrl ? (
        <div className="w-full max-w-2xl grid grid-cols-3 gap-3 md:gap-4 mb-6">
          {photoUrls.map((url, idx) => (
            <div
              key={idx}
              className="aspect-[4/3] rounded-2xl overflow-hidden bg-black border-2 border-booth-border shadow-xl relative group"
            >
              <img
                src={url}
                alt={`Captured Photo ${idx + 1}`}
                className="w-full h-full object-cover select-none"
              />
              <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-mono font-bold text-white backdrop-blur-xs">
                #{idx + 1}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="w-full flex justify-center mb-6">
          <div className="max-w-[240px] rounded-2xl overflow-hidden bg-white shadow-2xl border-4 border-white">
            <img
              src={stripUrl}
              alt="2x6 Photo Strip"
              className="w-full h-auto object-contain select-none"
            />
          </div>
        </div>
      )}

      {/* 3. High-Contrast WhatsApp Session QR Card */}
      <div className="mb-6 w-full">
        <WhatsAppQRCodePlaceholder sessionCode={sessionCode} />
      </div>

      {/* 4. Auto Reset Notice Bar */}
      {secondsRemaining !== null && secondsRemaining > 0 && (
        <div className="flex items-center justify-center gap-2 text-xs font-mono text-zinc-400 mb-6 px-4 py-2 rounded-full bg-zinc-900/80 border border-zinc-800">
          <Clock className="w-3.5 h-3.5 text-pink-400 animate-spin" />
          <span>
            Returning to start in <strong className="text-pink-300 font-bold">{secondsRemaining}s</strong>
          </span>
          <span>•</span>
          <button
            type="button"
            onClick={onRestartSession}
            className="text-pink-400 hover:text-white underline font-semibold cursor-pointer"
          >
            Reset Now
          </button>
        </div>
      )}

      {/* 5. Action Controls */}
      <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-lg justify-center">
        <button
          type="button"
          onClick={handleDownloadAll}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs md:text-sm font-bold border border-zinc-700 transition-all active:scale-95 cursor-pointer"
        >
          <Download className="w-4 h-4 text-pink-400" />
          <span>Download All</span>
        </button>

        {stripBlob && (
          <button
            type="button"
            onClick={handleDownloadStrip}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs md:text-sm font-bold border border-zinc-700 transition-all active:scale-95 cursor-pointer"
          >
            <Columns className="w-4 h-4 text-amber-400" />
            <span>Download 2x6 Strip</span>
          </button>
        )}

        <button
          type="button"
          onClick={onRestartSession}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs md:text-sm font-display font-black shadow-xl shadow-pink-500/35 transition-all active:scale-95 cursor-pointer border border-pink-400/50"
        >
          <RotateCcw className="w-4 h-4" />
          <span>START NEW SESSION</span>
        </button>
      </div>
    </div>
  );
};
