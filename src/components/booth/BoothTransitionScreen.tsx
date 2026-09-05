import React, { useEffect } from 'react';
import { Camera, Sparkles } from 'lucide-react';

interface BoothTransitionScreenProps {
  photoIndex: number;
  totalPhotos: number;
  onComplete: () => void;
}

export const BoothTransitionScreen: React.FC<BoothTransitionScreenProps> = ({
  photoIndex,
  totalPhotos,
  onComplete,
}) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 1400);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="w-full max-w-xl mx-auto my-auto py-16 px-4 animate-scale-in flex flex-col items-center text-center select-none">
      <div className="p-10 md:p-14 rounded-3xl bg-booth-surface/95 border border-pink-500/40 shadow-2xl backdrop-blur-md w-full flex flex-col items-center">
        <div className="w-16 h-16 rounded-3xl bg-pink-500/20 text-pink-400 flex items-center justify-center mb-6 animate-pulse">
          <Camera className="w-8 h-8" />
        </div>

        <h2 className="text-5xl md:text-7xl font-display font-black text-white tracking-tight mb-3 animate-bounce">
          READY?
        </h2>

        <div className="text-xl md:text-2xl font-mono font-bold text-pink-300 tracking-wider mb-6">
          PHOTO {photoIndex} OF {totalPhotos}
        </div>

        {/* Visual Dots */}
        <div className="flex items-center gap-3">
          {Array.from({ length: totalPhotos }).map((_, idx) => (
            <span
              key={idx}
              className={`w-3.5 h-3.5 rounded-full transition-all ${
                idx < photoIndex
                  ? 'bg-pink-500 scale-110 shadow-lg shadow-pink-500/50'
                  : 'bg-zinc-700'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
