import React from 'react';
import type { FrameItem } from '../../data/assets';
import { CountdownOverlay } from '../CountdownOverlay';
import { Sparkles, CameraOff, AlertCircle } from 'lucide-react';

interface BoothCameraProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isStreaming: boolean;
  isLoading: boolean;
  error: string | null;
  countdown: number | null;
  isFlashing: boolean;
  mirrorPreview: boolean;
  selectedFrame?: FrameItem;
  onRetry: () => void;
}

export const BoothCamera: React.FC<BoothCameraProps> = ({
  videoRef,
  isStreaming,
  isLoading,
  error,
  countdown,
  isFlashing,
  mirrorPreview,
  selectedFrame,
  onRetry,
}) => {
  return (
    <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden bg-black border border-booth-border/80 shadow-[0_20px_50px_rgba(0,0,0,0.7)] group select-none">
      {/* 1. Live Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-cover transition-transform duration-200 ${
          mirrorPreview ? '-scale-x-100' : 'scale-x-100'
        } ${!isStreaming ? 'opacity-0' : 'opacity-100'}`}
      />

      {/* 2. WYSIWYG Frame Overlay */}
      {isStreaming && selectedFrame?.src && (
        <div className="absolute inset-0 pointer-events-none z-10">
          <img
            src={selectedFrame.src}
            alt={selectedFrame.name}
            className="w-full h-full object-fill select-none"
          />
        </div>
      )}

      {/* 3. Countdown & Flash Overlay */}
      <CountdownOverlay count={countdown} isFlashing={isFlashing} />

      {/* 4. Minimal Customer Status Badge (Hides all technical hardware names) */}
      {isStreaming && (
        <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-xs font-mono text-white pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold tracking-wider">LIVE VIEW</span>
        </div>
      )}

      {/* 5. Loading State */}
      {isLoading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-booth-bg/95 backdrop-blur-sm text-center p-6">
          <div className="relative mb-4">
            <div className="w-16 h-16 rounded-full border-3 border-pink-500/20 border-t-pink-500 animate-spin" />
            <Sparkles className="w-7 h-7 text-pink-400 absolute inset-0 m-auto animate-pulse" />
          </div>
          <h3 className="text-lg font-bold text-white mb-1">Starting Photo Booth</h3>
          <p className="text-xs text-zinc-400 max-w-xs">
            Connecting camera. Please smile and get ready!
          </p>
        </div>
      )}

      {/* 6. Customer-Friendly Error State */}
      {!isLoading && error && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-booth-bg/95 backdrop-blur-sm text-center p-6 select-none">
          <div className="w-16 h-16 rounded-3xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mb-4 shadow-lg shadow-rose-500/10">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-display font-black text-white tracking-tight mb-2">
            CAMERA UNAVAILABLE
          </h3>
          <p className="text-sm text-zinc-400 max-w-sm mb-6 leading-relaxed">
            Please ask the booth operator for help.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-sm font-bold shadow-lg shadow-pink-500/25 transition-all active:scale-95 cursor-pointer"
          >
            TRY AGAIN
          </button>
        </div>
      )}

      {/* 7. Stopped / Standby State */}
      {!isLoading && !error && !isStreaming && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-booth-surface/90 text-center p-6">
          <div className="w-14 h-14 rounded-2xl bg-zinc-800 text-zinc-400 flex items-center justify-center mb-4">
            <CameraOff className="w-7 h-7" />
          </div>
          <h3 className="text-base font-semibold text-zinc-200 mb-3">Camera is in standby</h3>
          <button
            type="button"
            onClick={onRetry}
            className="px-5 py-2.5 rounded-xl bg-pink-500/20 text-pink-300 border border-pink-500/40 text-xs font-semibold hover:bg-pink-500/30 transition-all"
          >
            Start Camera
          </button>
        </div>
      )}
    </div>
  );
};
