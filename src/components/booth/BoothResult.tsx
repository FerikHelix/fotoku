import React, { useState, useEffect } from 'react';
import { RotateCcw, Check, Sparkles, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';

interface BoothResultProps {
  photoBlob: Blob;
  onRetake: () => void;
  onKeep: () => void;
  photoIndex: number;
  totalPhotos: number;
}

export const BoothResult: React.FC<BoothResultProps> = ({
  photoBlob,
  onRetake,
  onKeep,
  photoIndex,
  totalPhotos,
}) => {
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [isSavedFeedback, setIsSavedFeedback] = useState<boolean>(false);

  useEffect(() => {
    const url = URL.createObjectURL(photoBlob);
    setPhotoUrl(url);

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#ec4899', '#f43f5e', '#a855f7', '#38bdf8', '#fbbf24'],
      });
    } catch {}

    return () => URL.revokeObjectURL(url);
  }, [photoBlob]);

  const handleKeepWithFeedback = () => {
    if (isSavedFeedback) return;
    setIsSavedFeedback(true);
    setTimeout(() => {
      onKeep();
    }, 400);
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center animate-scale-in py-2 select-none">
      {/* Title & Prompt */}
      <div className="text-center mb-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-300 font-mono font-bold text-xs uppercase tracking-widest mb-2">
          <Sparkles className="w-3.5 h-3.5 text-pink-400" />
          <span>PHOTO {photoIndex} OF {totalPhotos}</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-display font-black text-white tracking-tight">
          LOOKS GOOD?
        </h2>
        <p className="text-sm md:text-base text-zinc-400 mt-1">
          Keep this shot or pose again!
        </p>
      </div>

      {/* Large Composed Photo Result */}
      <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden bg-black border-2 border-pink-500/30 shadow-[0_25px_60px_rgba(0,0,0,0.85)] mb-6">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Captured Photo Booth Result"
            className="w-full h-full object-contain select-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-zinc-600 text-xs">
            Preparing photo...
          </div>
        )}

        {/* Success Feedback Overlay */}
        {isSavedFeedback && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center animate-scale-in z-20">
            <CheckCircle2 className="w-16 h-16 text-emerald-400 mb-3 animate-bounce" />
            <span className="text-2xl md:text-3xl font-display font-black text-white tracking-wide">
              ✓ PHOTO {photoIndex} SAVED
            </span>
          </div>
        )}
      </div>

      {/* Action Controls Bar with Clear Primary vs Secondary Hierarchy */}
      <div className="w-full max-w-xl flex flex-row items-center justify-between gap-4 p-4 bg-booth-surface/90 border border-booth-border/90 rounded-3xl shadow-2xl backdrop-blur-md">
        {/* Retake Button (Secondary) */}
        <button
          type="button"
          disabled={isSavedFeedback}
          onClick={onRetake}
          className="flex-1 flex items-center justify-center gap-2 py-4 px-6 rounded-2xl bg-zinc-800/90 hover:bg-zinc-700/90 text-zinc-300 hover:text-white text-sm md:text-base font-bold border border-zinc-700/80 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-4 h-4" />
          <span>RETAKE</span>
        </button>

        {/* Keep Photo Button (Primary) */}
        <button
          type="button"
          disabled={isSavedFeedback}
          onClick={handleKeepWithFeedback}
          className="flex-1 flex items-center justify-center gap-2.5 py-4 px-8 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-600 text-white text-base md:text-lg font-display font-black shadow-xl shadow-pink-500/35 transition-all active:scale-95 cursor-pointer border border-pink-400/50 disabled:opacity-50"
        >
          <Check className="w-5 h-5 stroke-[3]" />
          <span>KEEP PHOTO</span>
        </button>
      </div>
    </div>
  );
};
