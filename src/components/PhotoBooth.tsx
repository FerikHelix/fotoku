import React, { useState, useEffect, useRef, useCallback } from 'react';
import { WebcamCamera } from '../lib/camera/WebcamCamera';
import type { CameraDeviceInfo, CameraSourceType } from '../lib/camera/CameraSource';
import { PhotoComposer } from '../lib/photo/PhotoComposer';
import { backgrounds, frames } from '../data/assets';
import { loadPreferences, savePreferences } from '../lib/storage/preferences';
import { soundEffects } from '../lib/audio/shutterSound';
import { savePhoto } from '../lib/storage/photos';
import {
  type CustomerSession,
  type SessionStatus,
  getSession,
  updateSession,
  setActiveSessionId,
} from '../lib/storage/sessions';

import { CameraPreview } from './CameraPreview';
import { CameraSelector } from './CameraSelector';
import { BackgroundSelector } from './BackgroundSelector';
import { FrameSelector } from './FrameSelector';
import { PhotoPreview } from './PhotoPreview';
import { ActiveSessionBanner } from './session/ActiveSessionBanner';
import { Camera, UserPlus } from 'lucide-react';

interface PhotoBoothProps {
  activeSession: CustomerSession | null;
  onActiveSessionUpdated: (session: CustomerSession | null) => void;
  onOpenNewCustomerModal: () => void;
  onOpenQRModal: () => void;
  onOpenGallery: () => void;
}

export const PhotoBooth: React.FC<PhotoBoothProps> = ({
  activeSession,
  onActiveSessionUpdated,
  onOpenNewCustomerModal,
  onOpenQRModal,
  onOpenGallery,
}) => {
  // ----------------------------------------------------
  // Core State
  // ----------------------------------------------------
  const [sourceType, setSourceType] = useState<CameraSourceType>('webcam');
  const [devices, setDevices] = useState<CameraDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  const [selectedBackgroundId, setSelectedBackgroundId] = useState<string>('bg-1');
  const [selectedFrameId, setSelectedFrameId] = useState<string>('frame-1');

  const [mirrorPreview, setMirrorPreview] = useState<boolean>(true);
  const [mirrorCapture, setMirrorCapture] = useState<boolean>(true);

  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Capture & Countdown State
  const [isCountingDown, setIsCountingDown] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);
  const [composedBlob, setComposedBlob] = useState<Blob | null>(null);

  // References
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraRef = useRef<WebcamCamera | null>(null);
  const composerRef = useRef<PhotoComposer>(new PhotoComposer(1600, 1200));

  // ----------------------------------------------------
  // Initialization & Camera Setup
  // ----------------------------------------------------
  const initCamera = useCallback(async (deviceId?: string) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!cameraRef.current) {
        cameraRef.current = new WebcamCamera();
      }

      if (videoRef.current) {
        cameraRef.current.attachVideoElement(videoRef.current);
      }

      await cameraRef.current.start({
        deviceId: deviceId || undefined,
        aspectRatio: 4 / 3,
        idealWidth: 1280,
        idealHeight: 960,
      });

      setIsStreaming(true);
      setError(null);

      // Refresh available devices list once permission is granted
      const available = await WebcamCamera.getAvailableDevices();
      setDevices(available);
      if (!deviceId && available.length > 0) {
        setSelectedDeviceId(available[0].deviceId);
      }
    } catch (err: unknown) {
      setIsStreaming(false);
      const msg = err instanceof Error ? err.message : 'Failed to start camera.';
      setError(msg);
      console.error('[Fotoku] Camera start failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Mount effect: load persistent preferences and start camera
  useEffect(() => {
    const prefs = loadPreferences();
    setSelectedBackgroundId(prefs.selectedBackgroundId);
    setSelectedFrameId(prefs.selectedFrameId);
    setMirrorPreview(prefs.mirrorPreview);
    setMirrorCapture(prefs.mirrorCapture);

    initCamera(prefs.cameraDeviceId);

    // Teardown camera stream when component unmounts
    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
    };
  }, [initCamera]);

  // Keep videoRef bound to camera instance if DOM re-renders
  useEffect(() => {
    if (cameraRef.current && videoRef.current && isStreaming) {
      cameraRef.current.attachVideoElement(videoRef.current);
    }
  }, [isStreaming, composedBlob]);

  // ----------------------------------------------------
  // Handlers for Hardware & Options
  // ----------------------------------------------------
  const handleDeviceChange = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    savePreferences({ cameraDeviceId: deviceId });
    initCamera(deviceId);
  };

  const handleTogglePower = () => {
    if (!cameraRef.current) return;

    if (isStreaming) {
      cameraRef.current.stop();
      setIsStreaming(false);
    } else {
      initCamera(selectedDeviceId);
    }
  };

  const handleRestart = () => {
    initCamera(selectedDeviceId);
  };

  const handleBackgroundSelect = (id: string) => {
    setSelectedBackgroundId(id);
    savePreferences({ selectedBackgroundId: id });
  };

  const handleFrameSelect = (id: string) => {
    setSelectedFrameId(id);
    savePreferences({ selectedFrameId: id });
  };

  const handleToggleMirror = () => {
    const next = !mirrorPreview;
    setMirrorPreview(next);
    setMirrorCapture(next); // keep capture mirror in sync with preview preference
    savePreferences({ mirrorPreview: next, mirrorCapture: next });
  };

  // ----------------------------------------------------
  // Session Handlers
  // ----------------------------------------------------
  const handleStatusChange = async (status: SessionStatus) => {
    if (!activeSession) return;
    const updated = await updateSession(activeSession.id, { status });
    if (updated) {
      onActiveSessionUpdated(updated);
    }
  };

  const handleEndSession = () => {
    if (!activeSession) return;
    const confirmed = window.confirm(`End current session for "${activeSession.customerName}"?`);
    if (confirmed) {
      setActiveSessionId(null);
      onActiveSessionUpdated(null);
    }
  };

  // ----------------------------------------------------
  // Photo Booth Capture Workflow
  // ----------------------------------------------------
  const handleStartCapture = useCallback(async () => {
    if (isCountingDown || !isStreaming || !cameraRef.current || composedBlob) {
      return;
    }

    setIsCountingDown(true);
    setCountdown(3);
    soundEffects.playCountdownTick(false);

    let count = 3;
    const interval = setInterval(async () => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
        soundEffects.playCountdownTick(false);
      } else if (count === 0) {
        clearInterval(interval);
        setCountdown(0);
        soundEffects.playCountdownTick(true);

        // Flash and snap photo
        setIsFlashing(true);
        soundEffects.playShutterSound();

        try {
          // 1. Capture camera frame as Blob
          const rawBlob = await cameraRef.current!.capture(mirrorCapture);

          // 2. Lookup selected assets
          const currentBg = backgrounds.find((b) => b.id === selectedBackgroundId);
          const currentFrame = frames.find((f) => f.id === selectedFrameId);

          // 3. Compose final photo booth image
          const finalResult = await composerRef.current.compose(rawBlob, {
            canvasWidth: 1600,
            canvasHeight: 1200,
            backgroundImageUrl: currentBg?.src,
            frameImageUrl: currentFrame?.src || undefined,
            mirrorCamera: false, // already mirrored in capture step if enabled
          });

          // 4. Save to IndexedDB under active customer session if active
          if (activeSession) {
            await savePhoto(activeSession.id, finalResult);
            const refreshed = await getSession(activeSession.id);
            if (refreshed) {
              onActiveSessionUpdated(refreshed);
            }
          }

          setComposedBlob(finalResult);
        } catch (captureErr) {
          console.error('[Fotoku] Photo capture composition failed:', captureErr);
          setError('Failed to compose photo. Please try again.');
        } finally {
          setTimeout(() => {
            setIsFlashing(false);
            setCountdown(null);
            setIsCountingDown(false);
          }, 400);
        }
      }
    }, 1000);
  }, [
    isCountingDown,
    isStreaming,
    composedBlob,
    mirrorCapture,
    selectedBackgroundId,
    selectedFrameId,
    activeSession,
    onActiveSessionUpdated,
  ]);

  const handleRetake = () => {
    setComposedBlob(null);
    setError(null);
  };

  const handleDownload = () => {
    if (!composedBlob) return;
    PhotoComposer.downloadPhoto(composedBlob);
  };

  // ----------------------------------------------------
  // Keyboard Shortcuts: Space (Shoot), Escape (Cancel/Retake)
  // ----------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (!composedBlob && isStreaming && !isCountingDown) {
          handleStartCapture();
        }
      } else if (e.code === 'Escape') {
        e.preventDefault();
        if (isCountingDown) {
          setIsCountingDown(false);
          setCountdown(null);
        } else if (composedBlob) {
          handleRetake();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [composedBlob, isStreaming, isCountingDown, handleStartCapture]);

  // Find active items
  const activeBg = backgrounds.find((b) => b.id === selectedBackgroundId);
  const activeFrame = frames.find((f) => f.id === selectedFrameId);

  return (
    <div className="w-full flex flex-col items-center">
      {/* -------------------------------------------------- */}
      {/* Active Session Banner or Guest Notice */}
      {/* -------------------------------------------------- */}
      {activeSession ? (
        <ActiveSessionBanner
          session={activeSession}
          onStatusChange={handleStatusChange}
          onOpenQRModal={onOpenQRModal}
          onOpenGallery={onOpenGallery}
          onEndSession={handleEndSession}
        />
      ) : (
        <div className="w-full max-w-4xl flex items-center justify-between px-4 py-3 mb-6 bg-booth-surface/70 border border-booth-border/80 rounded-2xl backdrop-blur-md text-xs">
          <span className="text-zinc-400">
            No customer session active. Photos taken won't be assigned to a session.
          </span>
          <button
            type="button"
            onClick={onOpenNewCustomerModal}
            className="flex items-center gap-1.5 font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Start Customer Session</span>
          </button>
        </div>
      )}

      {/* -------------------------------------------------- */}
      {/* MODE 1: Final Photo Result Display */}
      {/* -------------------------------------------------- */}
      {composedBlob ? (
        <PhotoPreview
          photoBlob={composedBlob}
          onRetake={handleRetake}
          onDownload={handleDownload}
        />
      ) : (
        /* -------------------------------------------------- */
        /* MODE 2: Live Photo Booth Mode */
        /* -------------------------------------------------- */
        <div className="w-full max-w-4xl flex flex-col gap-6">
          {/* Main Camera Viewport */}
          <CameraPreview
            videoRef={videoRef}
            isStreaming={isStreaming}
            isLoading={isLoading}
            error={error}
            countdown={countdown}
            isFlashing={isFlashing}
            mirrorPreview={mirrorPreview}
            onToggleMirror={handleToggleMirror}
            onRetry={handleRestart}
            selectedBackground={activeBg}
            selectedFrame={activeFrame}
          />

          {/* Primary Action Button: Take Photo */}
          <div className="flex flex-col items-center justify-center -mt-2">
            <button
              type="button"
              onClick={handleStartCapture}
              disabled={!isStreaming || isCountingDown || isLoading}
              className={`group relative flex items-center justify-center gap-3 px-10 py-4 md:px-14 md:py-5 rounded-3xl font-display font-bold text-base md:text-lg tracking-wide shadow-2xl transition-all select-none ${
                !isStreaming || isCountingDown || isLoading
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700/50'
                  : 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-pink-500/30 hover:shadow-pink-500/50 hover:scale-[1.02] active:scale-95 border border-pink-400/30'
              }`}
            >
              {/* Outer pulsing glow */}
              {isStreaming && !isCountingDown && (
                <div className="absolute -inset-1 rounded-3xl bg-pink-500/20 blur-md group-hover:bg-pink-500/40 transition-all pointer-events-none" />
              )}

              <Camera className="w-6 h-6 md:w-7 md:h-7 transition-transform group-hover:rotate-6" />
              <span>{isCountingDown ? 'SMILE!' : 'TAKE PHOTO'}</span>

              <span className="hidden sm:inline-block ml-2 text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-black/30 border border-white/10 text-pink-200">
                Space
              </span>
            </button>
          </div>

          {/* Control Panels: Customization Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Background Backdrop Selector */}
            <BackgroundSelector
              backgrounds={backgrounds}
              selectedId={selectedBackgroundId}
              onSelect={handleBackgroundSelect}
              disabled={isCountingDown}
            />

            {/* Frame Overlay Selector */}
            <FrameSelector
              frames={frames}
              selectedId={selectedFrameId}
              onSelect={handleFrameSelect}
              disabled={isCountingDown}
            />
          </div>

          {/* Hardware & Camera Settings Bar */}
          <CameraSelector
            sourceType={sourceType}
            onSourceTypeChange={setSourceType}
            devices={devices}
            selectedDeviceId={selectedDeviceId}
            onDeviceChange={handleDeviceChange}
            isStreaming={isStreaming}
            isLoading={isLoading}
            onRestart={handleRestart}
            onTogglePower={handleTogglePower}
          />
        </div>
      )}
    </div>
  );
};
