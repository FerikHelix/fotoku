import React from 'react';
import { Camera, Loader2 } from 'lucide-react';

interface TakePhotoButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isCountingDown?: boolean;
  isProcessing?: boolean;
}

export const TakePhotoButton: React.FC<TakePhotoButtonProps> = ({
  onClick,
  disabled = false,
  isCountingDown = false,
  isProcessing = false,
}) => {
  const isBusy = disabled || isCountingDown || isProcessing;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isBusy}
      aria-label="Capture Photo"
      className={`group relative w-full flex items-center justify-center gap-3.5 py-4 sm:py-5 md:py-6 px-6 sm:px-8 rounded-3xl font-display font-black text-lg sm:text-xl md:text-2xl tracking-wide shadow-2xl transition-all select-none ${
        isBusy
          ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed border border-zinc-700/60'
          : 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-600 text-white shadow-[0_12px_40px_rgba(236,72,153,0.45)] hover:shadow-[0_16px_50px_rgba(236,72,153,0.65)] hover:scale-[1.02] active:scale-[0.98] border border-pink-400/50 cursor-pointer'
      }`}
    >
      {/* State Icons */}
      {isProcessing ? (
        <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 animate-spin text-pink-400" />
      ) : (
        <Camera
          className={`w-7 h-7 sm:w-8 sm:h-8 transition-transform ${
            isCountingDown ? 'animate-bounce' : 'group-hover:rotate-12'
          }`}
        />
      )}

      {/* State Text */}
      <span>
        {isProcessing
          ? 'PROCESSING PHOTO...'
          : isCountingDown
          ? 'GET READY...'
          : 'TAKE PHOTO'}
      </span>

      {/* Keyboard Shortcut Hint */}
      {!isBusy && (
        <span className="hidden md:inline-block ml-2 text-xs uppercase font-mono px-2.5 py-1 rounded-full bg-black/40 border border-white/20 text-pink-200">
          Space
        </span>
      )}
    </button>
  );
};
