import React, { useEffect } from 'react';
import { Download, RotateCcw, CheckCircle2, Sparkles, Image as ImageIcon } from 'lucide-react';
import confetti from 'canvas-confetti';

interface PhotoPreviewProps {
  photoBlob: Blob;
  onRetake: () => void;
  onDownload: () => void;
}

export const PhotoPreview: React.FC<PhotoPreviewProps> = ({
  photoBlob,
  onRetake,
  onDownload,
}) => {
  const [photoUrl, setPhotoUrl] = React.useState<string>('');

  useEffect(() => {
    const url = URL.createObjectURL(photoBlob);
    setPhotoUrl(url);

    // Fire celebration confetti when photo result is displayed!
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#ec4899', '#f43f5e', '#a855f7', '#38bdf8', '#fbbf24'],
      });
    } catch {
      // Ignore if canvas-confetti fails
    }

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [photoBlob]);

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col items-center animate-scale-in">
      {/* Result Status Bar */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 mb-3 bg-booth-surface/90 border border-booth-border/80 rounded-2xl backdrop-blur-md">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <CheckCircle2 className="w-4 h-4" />
          <span>Photo Ready! Composed at 1600 × 1200</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-zinc-400 font-mono">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Fotoku Booth</span>
        </div>
      </div>

      {/* Main Composed Image Container */}
      <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden bg-black border border-booth-border/80 shadow-[0_25px_60px_rgba(0,0,0,0.8)]">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Fotoku Booth Result"
            className="w-full h-full object-contain select-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-zinc-500">
            <ImageIcon className="w-8 h-8 animate-pulse" />
          </div>
        )}
      </div>

      {/* Action Controls Bar */}
      <div className="w-full mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-booth-surface/90 border border-booth-border/80 rounded-2xl backdrop-blur-md">
        <div className="text-left w-full sm:w-auto">
          <h4 className="text-sm font-semibold text-zinc-200">Keep this memory?</h4>
          <p className="text-xs text-zinc-400">
            Saved 100% locally to your device. No cloud upload.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          {/* Retake Button */}
          <button
            type="button"
            onClick={onRetake}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-semibold border border-zinc-700 transition-all active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake</span>
          </button>

          {/* Download Button */}
          <button
            type="button"
            onClick={onDownload}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-700 text-white text-xs font-bold shadow-lg shadow-pink-500/25 transition-all active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
};
