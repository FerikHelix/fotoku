import React from 'react';
import { Maximize2 } from 'lucide-react';

interface BoothHeaderProps {
  currentPhoto: number;
  totalPhotos: number;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
}

export const BoothHeader: React.FC<BoothHeaderProps> = ({
  currentPhoto,
  totalPhotos,
  onToggleFullscreen,
  isFullscreen = false,
}) => {
  return (
    <header className="w-full flex items-center justify-between pb-4 border-b border-booth-border/50 mb-6 select-none">
      {/* Brand logo & tagline */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-600 flex items-center justify-center text-white font-display font-black text-2xl shadow-lg shadow-pink-500/25">
          F
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold tracking-tight text-white leading-none">
            FOTOKU
          </h1>
          <p className="text-xs text-zinc-400 font-medium mt-1">
            Take a photo. Make it yours.
          </p>
        </div>
      </div>

      {/* Right controls: Visual Dots & Photo Counter & Fullscreen */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Dot Progress Pill */}
        <div className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 rounded-2xl bg-booth-surface border border-booth-border shadow-md">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPhotos }).map((_, idx) => (
              <span
                key={idx}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  idx + 1 === currentPhoto
                    ? 'bg-pink-500 scale-125 animate-pulse shadow-md shadow-pink-500/50'
                    : idx + 1 < currentPhoto
                    ? 'bg-emerald-400'
                    : 'bg-zinc-700'
                }`}
              />
            ))}
          </div>
          <span className="text-xs md:text-sm font-mono font-bold tracking-wider text-zinc-200 uppercase">
            PHOTO {currentPhoto} OF {totalPhotos}
          </span>
        </div>

        {/* Subtle Fullscreen Button */}
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)'}
            className="p-2 sm:p-2.5 rounded-2xl bg-booth-surface hover:bg-zinc-800 border border-booth-border text-zinc-400 hover:text-white transition-all active:scale-95"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
