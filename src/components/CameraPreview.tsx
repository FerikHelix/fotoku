import React from 'react';
import type { BackgroundItem, FrameItem } from '../data/assets';
import { CountdownOverlay } from './CountdownOverlay';
import { CameraOff, AlertCircle, RefreshCw, FlipHorizontal, ShieldAlert, Sparkles } from 'lucide-react';

interface CameraPreviewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isStreaming: boolean;
  isLoading: boolean;
  error: string | null;
  countdown: number | null;
  isFlashing: boolean;
  mirrorPreview: boolean;
  onToggleMirror: () => void;
  onRetry: () => void;
  selectedBackground?: BackgroundItem;
  selectedFrame?: FrameItem;
}

export const CameraPreview: React.FC<CameraPreviewProps> = ({
  videoRef,
  isStreaming,
  isLoading,
  error,
  countdown,
  isFlashing,
  mirrorPreview,
  onToggleMirror,
  onRetry,
  selectedBackground,
  selectedFrame,
}) => {
  return (
    <div className="relative w-full max-w-3xl mx-auto aspect-[4/3] rounded-3xl overflow-hidden bg-booth-bg border border-booth-border/80 shadow-[0_20px_50px_rgba(0,0,0,0.6)] group">
      {/* 1. Backdrop layer (visible in preview) */}
      {selectedBackground && (
        <div
          className="absolute inset-0 pointer-events-none transition-all duration-300 opacity-20"
          style={{ background: selectedBackground.previewGradient }}
        />
      )}

      {/* 2. Video element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-cover transition-transform duration-200 ${
          mirrorPreview ? '-scale-x-100' : 'scale-x-100'
        } ${!isStreaming ? 'opacity-0' : 'opacity-100'}`}
      />

      {/* 3. Real-time WYSIWYG Frame overlay preview */}
      {isStreaming && selectedFrame?.src && (
        <div className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-200">
          <img
            src={selectedFrame.src}
            alt={selectedFrame.name}
            className="w-full h-full object-fill select-none"
          />
        </div>
      )}

      {/* 4. Countdown & Camera Flash Animation */}
      <CountdownOverlay count={countdown} isFlashing={isFlashing} />

      {/* 5. Live Viewport Controls / Watermark Badges */}
      {isStreaming && (
        <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
          {/* Live Recording Dot */}
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[11px] font-mono text-white">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span className="font-semibold tracking-wider">LIVE VIEW</span>
            <span className="text-zinc-500">• 4:3</span>
          </div>

          {/* Mirror toggle control */}
          <button
            type="button"
            onClick={onToggleMirror}
            title={mirrorPreview ? 'Preview is mirrored (Click to unmirror)' : 'Preview is normal (Click to mirror)'}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-[11px] font-medium text-zinc-300 hover:text-white transition-all shadow-lg"
          >
            <FlipHorizontal className="w-3.5 h-3.5 text-pink-400" />
            <span>{mirrorPreview ? 'Mirrored' : 'Original'}</span>
          </button>
        </div>
      )}

      {/* 6. Loading State */}
      {isLoading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-booth-bg/95 backdrop-blur-sm text-center p-6">
          <div className="relative mb-4">
            <div className="w-14 h-14 rounded-full border-2 border-pink-500/20 border-t-pink-500 animate-spin" />
            <Sparkles className="w-6 h-6 text-pink-400 absolute inset-0 m-auto animate-pulse" />
          </div>
          <h3 className="text-base font-semibold text-white mb-1">Starting Camera</h3>
          <p className="text-xs text-zinc-400 max-w-xs">
            Connecting to your camera feed. If prompted, please allow camera permission.
          </p>
        </div>
      )}

      {/* 7. Error State (Permission Denied / Hardware Busy) */}
      {!isLoading && error && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-booth-bg/95 backdrop-blur-sm text-center p-6">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4 shadow-lg shadow-rose-500/10">
            {error.includes('denied') || error.includes('permission') ? (
              <ShieldAlert className="w-7 h-7" />
            ) : (
              <AlertCircle className="w-7 h-7" />
            )}
          </div>
          <h3 className="text-base font-semibold text-white mb-2">Camera Unavailable</h3>
          <p className="text-xs text-zinc-400 max-w-sm mb-6 leading-relaxed">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-semibold hover:from-pink-600 hover:to-rose-600 transition-all shadow-lg shadow-pink-500/25 active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
        </div>
      )}

      {/* 8. Stopped / Inactive State */}
      {!isLoading && !error && !isStreaming && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-booth-surface/90 text-center p-6">
          <div className="w-14 h-14 rounded-2xl bg-zinc-800/80 border border-zinc-700 text-zinc-400 flex items-center justify-center mb-4">
            <CameraOff className="w-7 h-7" />
          </div>
          <h3 className="text-base font-semibold text-zinc-200 mb-1">Camera is Off</h3>
          <p className="text-xs text-zinc-400 max-w-xs mb-5">
            Turn on the camera preview to pose and capture your photo booth shot.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pink-500/20 text-pink-300 border border-pink-500/40 text-xs font-semibold hover:bg-pink-500/30 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Turn On Camera
          </button>
        </div>
      )}
    </div>
  );
};
