import React from 'react';

interface CountdownOverlayProps {
  count: number | null; // 3, 2, 1, 0 (0 represents the shutter flash moment)
  isFlashing: boolean;
}

export const CountdownOverlay: React.FC<CountdownOverlayProps> = ({ count, isFlashing }) => {
  return (
    <>
      {/* Screen flash whiteout when photo is snapped */}
      {isFlashing && (
        <div className="absolute inset-0 bg-white z-50 pointer-events-none animate-flash" />
      )}

      {/* Countdown numbers overlay */}
      {count !== null && count > 0 && (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none bg-black/25 backdrop-blur-[2px]">
          <div
            key={count}
            className="animate-scale-in flex flex-col items-center justify-center select-none"
          >
            <div className="relative">
              {/* Outer pulsing ring */}
              <div className="absolute -inset-6 rounded-full bg-pink-500/20 blur-xl animate-ping opacity-75" />

              {/* Countdown circle badge */}
              <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full bg-gradient-to-tr from-pink-600 via-rose-500 to-amber-400 p-[3px] shadow-[0_0_50px_rgba(225,29,72,0.6)]">
                <div className="w-full h-full rounded-full bg-booth-bg/95 flex items-center justify-center">
                  <span className="text-6xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-100 to-pink-200 tracking-tighter drop-shadow">
                    {count}
                  </span>
                </div>
              </div>
            </div>

            <span className="mt-4 text-xs font-mono uppercase tracking-widest text-pink-300 font-semibold drop-shadow bg-black/40 px-3 py-1 rounded-full border border-pink-500/30">
              Smile! Taking photo...
            </span>
          </div>
        </div>
      )}

      {/* Camera shutter icon right when count hits 0 */}
      {count === 0 && !isFlashing && (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="text-7xl animate-bounce">📸</div>
        </div>
      )}
    </>
  );
};
