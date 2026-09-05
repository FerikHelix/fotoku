import React, { useState, useEffect } from 'react';
import { Camera, Sparkles, Maximize2 } from 'lucide-react';
import { frames } from '../../data/assets';

interface AttractScreenProps {
  onStart: () => void;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
}

const FRIENDLY_STYLES = [
  { id: 'frame-1', name: 'Classic Film', desc: 'Timeless analog photo strip aesthetic' },
  { id: 'frame-2', name: 'Instant', desc: 'Authentic retro polaroid border' },
  { id: 'frame-3', name: 'Cyber Neon', desc: 'Vibrant cyberpunk neon styling' },
  { id: 'frame-4', name: 'Luxury Gold', desc: 'Elegant golden ornate frame' },
  { id: 'frame-none', name: 'Borderless', desc: 'Clean modern edge-to-edge portrait' },
];

export const AttractScreen: React.FC<AttractScreenProps> = ({
  onStart,
  onToggleFullscreen,
  isFullscreen = false,
}) => {
  const [activeIdx, setActiveIdx] = useState<number>(0);

  // Slowly cycle showcase frame every 4 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % FRIENDLY_STYLES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const currentStyle = FRIENDLY_STYLES[activeIdx];
  const currentFrame = frames.find((f) => f.id === currentStyle.id);

  return (
    <div
      onClick={onStart}
      className="relative w-full min-h-[85vh] md:min-h-[88vh] flex flex-col justify-between items-center text-center p-6 md:p-10 select-none cursor-pointer overflow-hidden animate-fade-in"
    >
      {/* Subtle Fullscreen Toggle (Top Right) */}
      {onToggleFullscreen && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFullscreen();
          }}
          title="Toggle Fullscreen Mode (F)"
          className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700/60 text-xs font-mono backdrop-blur-md transition-all active:scale-95"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
        </button>
      )}

      {/* 1. Header & Identity */}
      <div className="pt-4 md:pt-8 flex flex-col items-center z-10">
        <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-300 font-bold text-xs uppercase tracking-widest mb-4 shadow-lg shadow-pink-500/10">
          <Sparkles className="w-4 h-4 text-pink-400 animate-pulse" />
          <span>Self-Service Photo Booth</span>
        </div>

        <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-display font-black tracking-tight text-white mb-2 drop-shadow-2xl">
          FOTOKU
        </h1>

        <p className="text-lg sm:text-xl md:text-2xl font-semibold tracking-wide text-zinc-300">
          TAKE A PHOTO. MAKE IT YOURS.
        </p>
      </div>

      {/* 2. Visual Showcase: Transitioning Frame Previews */}
      <div className="my-6 md:my-8 flex flex-col items-center z-10 max-w-sm w-full">
        <div className="relative w-64 sm:w-72 aspect-[4/3] rounded-3xl overflow-hidden bg-zinc-950 border-2 border-pink-500/40 shadow-[0_20px_60px_rgba(236,72,153,0.25)] p-3 flex items-center justify-center transition-all duration-500">
          {/* Frame preview simulation */}
          <div className="w-full h-full rounded-2xl bg-gradient-to-br from-zinc-900 via-black to-zinc-900 border border-zinc-800 flex items-center justify-center relative overflow-hidden">
            {currentFrame?.src && (
              <img
                src={currentFrame.src}
                alt={currentStyle.name}
                className="w-full h-full object-fill pointer-events-none opacity-90 transition-opacity duration-700"
              />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-black/40 backdrop-blur-[1px]">
              <Camera className="w-10 h-10 text-pink-400/80 mb-2 animate-bounce" />
              <span className="text-sm font-display font-black tracking-wider text-white uppercase">
                {currentStyle.name}
              </span>
              <span className="text-[10px] text-zinc-400 text-center mt-0.5">
                {currentStyle.desc}
              </span>
            </div>
          </div>
        </div>

        {/* Carousel indicators */}
        <div className="flex items-center gap-1.5 mt-3">
          {FRIENDLY_STYLES.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIdx ? 'w-6 bg-pink-500' : 'w-1.5 bg-zinc-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 3. Primary Start Call-to-Action */}
      <div className="pb-4 md:pb-6 flex flex-col items-center z-10 w-full max-w-md">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onStart();
          }}
          className="w-full py-5 md:py-6 px-10 rounded-3xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-600 text-white font-display font-black text-2xl md:text-3xl tracking-wide shadow-[0_15px_45px_rgba(236,72,153,0.45)] hover:shadow-[0_20px_60px_rgba(236,72,153,0.65)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-4 cursor-pointer border border-pink-400/50"
        >
          <Camera className="w-8 h-8 md:w-9 md:h-9" />
          <span>START</span>
        </button>

        <p className="text-xs sm:text-sm text-zinc-400 font-mono mt-3">
          Tap screen or press <span className="text-pink-400 font-bold">Space</span> to start your photo session
        </p>

        {/* Creator Attribution */}
        <div className="mt-6 text-[11px] font-mono text-zinc-500 uppercase tracking-widest">
          Fotoku — by FerikHelix
        </div>
      </div>
    </div>
  );
};
