import React, { useState, useEffect, useRef, useCallback } from 'react';
import { WebcamCamera } from '../../lib/camera/WebcamCamera';
import { PhotoComposer } from '../../lib/photo/PhotoComposer';
import { frames, backgrounds, photoStyles } from '../../data/assets';
import { loadBoothSettings } from '../../lib/settings/boothSettings';
import { loadPreferences } from '../../lib/storage/preferences';
import { soundEffects } from '../../lib/audio/shutterSound';
import { logDiagnostic } from '../../lib/diagnostics/logger';
import {
  createSession,
  updateSession,
  getActiveSession,
  type CustomerSession,
} from '../../lib/storage/sessions';
import { savePhoto, getPhotosBySession } from '../../lib/storage/photos';
import { createThumbnailBlob } from '../../lib/photo/thumbnail';
import { uploadPhotoToServer } from '../../lib/network/photoSync';
import { useBoothSocket } from '../../lib/network/useBoothSocket';

import { AttractScreen } from './AttractScreen';
import { BoothWelcomeScreen } from './BoothWelcomeScreen';
import { BoothTransitionScreen } from './BoothTransitionScreen';
import { BoothHeader } from './BoothHeader';
import { BoothCamera } from './BoothCamera';
import { StyleSelector } from './StyleSelector';
import { TakePhotoButton } from './TakePhotoButton';
import { BoothResult } from './BoothResult';
import { BoothCompletion } from './BoothCompletion';

type BoothState = 'attract' | 'welcome' | 'transition' | 'capture' | 'review' | 'complete';

export const BoothExperience: React.FC = () => {
  // Settings
  const [totalPhotos, setTotalPhotos] = useState<number>(3);
  const [countdownDuration, setCountdownDuration] = useState<number>(3);
  const [selectedStyleId, setSelectedStyleId] = useState<string>('frame-1');

  // State Machine
  const [boothState, setBoothState] = useState<BoothState>('attract');
  const [customerNameInput, setCustomerNameInput] = useState<string>('');
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState<number>(1);
  const [capturedPhotos, setCapturedPhotos] = useState<Blob[]>([]);
  const [currentResultBlob, setCurrentResultBlob] = useState<Blob | null>(null);

  // Active Session
  const [session, setSession] = useState<CustomerSession | null>(null);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Camera State
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [mirrorPreview, setMirrorPreview] = useState<boolean>(true);

  // Countdown, flash, and processing
  const [isCountingDown, setIsCountingDown] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // References & Mutex Locks
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraRef = useRef<WebcamCamera | null>(null);
  const composerRef = useRef<PhotoComposer>(new PhotoComposer(1600, 1200));
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isCapturingRef = useRef<boolean>(false); // Strict double-capture mutex

  // Fullscreen toggle handler
  const toggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    } catch {}
  }, []);

  // Sync fullscreen state
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Remote Reset Handler (from Admin over WebSocket)
  const handleRemoteReset = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    isCapturingRef.current = false;
    setIsCountingDown(false);
    setCountdown(null);
    setIsFlashing(false);
    setIsProcessing(false);
    setCapturedPhotos([]);
    setCurrentResultBlob(null);
    setCurrentPhotoIndex(1);
    setCustomerNameInput('');
    setSession(null);
    setBoothState('attract');
    logDiagnostic('WEBSOCKET', 'Booth remotely reset by operator');
  }, []);

  // Silent local WebSocket for operator communication
  const {
    updateBoothStatus,
    notifySessionCreated,
    notifyPhotoCaptured,
    notifySessionCompleted,
  } = useBoothSocket({
    onRemoteReset: handleRemoteReset,
  });

  // Initialize camera
  const initCamera = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (!cameraRef.current) {
        cameraRef.current = new WebcamCamera();
      }

      if (videoRef.current) {
        cameraRef.current.attachVideoElement(videoRef.current);
      }

      const prefs = loadPreferences();
      await cameraRef.current.start({
        deviceId: prefs.cameraDeviceId || undefined,
        aspectRatio: 4 / 3,
        idealWidth: 1280,
        idealHeight: 960,
      });

      setIsStreaming(true);
      setError(null);
      logDiagnostic('CAMERA', 'Webcam started successfully');
    } catch (err: unknown) {
      setIsStreaming(false);
      const msg = err instanceof Error ? err.message : 'CAMERA UNAVAILABLE. Please ask the booth operator for help.';
      setError(msg);
      logDiagnostic('ERROR', `Camera connection failure: ${msg}`);
      console.error('[BoothExperience] Camera start error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Mount setup & camera initialization
  useEffect(() => {
    const settings = loadBoothSettings();
    setTotalPhotos(settings.photosPerSession || 3);
    setCountdownDuration(settings.countdownDuration || 3);
    setSelectedStyleId(settings.defaultStyleId || 'frame-1');

    const prefs = loadPreferences();
    setMirrorPreview(prefs.mirrorPreview);

    initCamera();

    return () => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
      }
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
    };
  }, [initCamera]);

  // Session Recovery on browser reload
  useEffect(() => {
    let isMounted = true;
    const recoverSession = async () => {
      try {
        const active = await getActiveSession();
        if (active && active.status === 'taking_photos' && isMounted) {
          const storedPhotos = await getPhotosBySession(active.id);
          const blobs = storedPhotos.map((p) => p.blob);
          logDiagnostic('SESSION', `Recovered active session ${active.code} with ${blobs.length} photos`);
          setSession(active);
          setCustomerNameInput(active.customerName);
          setCapturedPhotos(blobs);
          setCurrentPhotoIndex(blobs.length + 1);
          if (blobs.length >= totalPhotos) {
            setBoothState('complete');
          } else {
            setBoothState('capture');
          }
        }
      } catch (err) {
        console.warn('[BoothExperience] Session recovery notice:', err);
      }
    };

    recoverSession();
    return () => {
      isMounted = false;
    };
  }, [totalPhotos]);

  // Hardware Device Change Listener (Camera Reconnect Recovery)
  useEffect(() => {
    const handleDeviceChange = () => {
      logDiagnostic('CAMERA', 'Hardware device change detected');
      if (!isStreaming) {
        initCamera();
      }
    };

    if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
      navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
      return () => {
        navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
      };
    }
  }, [isStreaming, initCamera]);

  // Sync state to local server / Admin
  useEffect(() => {
    const statusState = error
      ? 'error'
      : isLoading
      ? 'starting'
      : boothState === 'complete'
      ? 'completed'
      : boothState === 'attract' || boothState === 'welcome'
      ? 'ready'
      : 'busy';

    updateBoothStatus(
      statusState,
      isStreaming,
      session
        ? {
            id: session.id,
            code: session.code,
            customerName: session.customerName,
            photoCount: capturedPhotos.length,
            status: session.status,
            photos: [],
          }
        : null
    );
  }, [isStreaming, isLoading, error, session, capturedPhotos.length, boothState, updateBoothStatus]);

  // Re-attach video element when switching to capture state
  useEffect(() => {
    if (boothState === 'capture' && cameraRef.current && videoRef.current && isStreaming) {
      cameraRef.current.attachVideoElement(videoRef.current);
    }
  }, [boothState, isStreaming]);

  // Attract -> Welcome
  const handleStartFromAttract = useCallback(() => {
    setBoothState('welcome');
  }, []);

  // Welcome -> Transition
  const handleWelcomeContinue = useCallback(async (name: string) => {
    const newSession = await createSession(name || 'Guest');
    setSession(newSession);
    logDiagnostic('SESSION', `Started new session: ${newSession.code} (${newSession.customerName})`);

    // Notify local server of new session
    notifySessionCreated({
      id: newSession.id,
      code: newSession.code,
      customerName: newSession.customerName,
      photoCount: 0,
      status: 'taking_photos',
      photos: [],
    });

    setCurrentPhotoIndex(1);
    setCapturedPhotos([]);
    setCurrentResultBlob(null);
    setBoothState('transition');
  }, [notifySessionCreated]);

  // Transition -> Capture
  const handleTransitionComplete = useCallback(() => {
    setBoothState('capture');
    isCapturingRef.current = false;
  }, []);

  // Capture Trigger with Mutex Double-Capture Lock
  const handleStartCapture = useCallback(async () => {
    if (
      isCapturingRef.current ||
      isCountingDown ||
      isProcessing ||
      !isStreaming ||
      !cameraRef.current ||
      boothState !== 'capture'
    ) {
      return;
    }

    isCapturingRef.current = true;
    setIsCountingDown(true);
    let count = countdownDuration;
    setCountdown(count);
    soundEffects.playCountdownTick(false);

    countdownTimerRef.current = setInterval(async () => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
        soundEffects.playCountdownTick(false);
      } else if (count === 0) {
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdown(0);
        soundEffects.playCountdownTick(true);

        setIsFlashing(true);
        soundEffects.playShutterSound();
        setIsProcessing(true);

        try {
          const rawBlob = await cameraRef.current!.capture(mirrorPreview);
          
          // Match selected style preset and frame
          const selectedStyle = photoStyles.find((s) => s.id === selectedStyleId) || photoStyles[0];
          const activeFrame = frames.find((f) => f.id === selectedStyle.frameId) || frames[0];
          const defaultBg = backgrounds[0];
          const settings = loadBoothSettings();

          const finalResult = await composerRef.current.compose(rawBlob, {
            canvasWidth: 1600,
            canvasHeight: 1200,
            backgroundImageUrl: defaultBg?.src,
            frameImageUrl: activeFrame?.src || undefined,
            filter: selectedStyle.filter,
            eventTitle: settings.eventTitle || undefined,
            mirrorCamera: false,
          });

          setCurrentResultBlob(finalResult);
          setBoothState('review');
        } catch (captureErr) {
          console.error('[BoothExperience] Capture composition failed:', captureErr);
          setError('Failed to process photo. Please ask operator.');
          logDiagnostic('ERROR', 'Photo composition failed');
        } finally {
          setIsProcessing(false);
          isCapturingRef.current = false;
          setTimeout(() => {
            setIsFlashing(false);
            setCountdown(null);
            setIsCountingDown(false);
          }, 350);
        }
      }
    }, 1000);
  }, [isCountingDown, isProcessing, isStreaming, boothState, countdownDuration, mirrorPreview, selectedStyleId]);

  // Handle Review: Keep Photo
  const handleKeepPhoto = async () => {
    if (!currentResultBlob || !session || isProcessing) return;

    setIsProcessing(true);
    try {
      // 1. Save original 1600x1200 PNG to laptop IndexedDB
      const saved = await savePhoto(session.id, currentResultBlob);
      logDiagnostic('PHOTO', `Photo #${currentPhotoIndex} saved to local storage (${saved.filename})`);

      // 2. Generate ~320px lightweight thumbnail for admin preview
      const thumbBlob = await createThumbnailBlob(currentResultBlob, 320, 0.8);

      // 3. Upload original + thumbnail to local laptop server for LAN delivery
      const metadata = await uploadPhotoToServer(
        saved.id,
        session.id,
        session.code,
        currentPhotoIndex,
        currentResultBlob,
        thumbBlob,
        saved.filename
      );

      // 4. Notify WebSocket server of new photo
      if (metadata) {
        notifyPhotoCaptured(metadata);
      }
    } catch (err) {
      console.error('[BoothExperience] Save & sync photo failed:', err);
      logDiagnostic('ERROR', `Photo sync failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsProcessing(false);
    }

    const updated = [...capturedPhotos, currentResultBlob];
    setCapturedPhotos(updated);
    setCurrentResultBlob(null);

    if (currentPhotoIndex < totalPhotos) {
      setCurrentPhotoIndex((prev) => prev + 1);
      setBoothState('transition');
    } else {
      // Complete Session
      await updateSession(session.id, { status: 'completed' });
      notifySessionCompleted(session.id, session.code);
      logDiagnostic('SESSION', `Session ${session.code} completed successfully`);
      setBoothState('complete');
    }
  };

  // Handle Review: Retake Photo
  const handleRetakePhoto = () => {
    if (isProcessing) return;
    setCurrentResultBlob(null);
    setBoothState('capture');
  };

  // Handle Return to Attract / Auto Reset
  const handleReturnToAttract = () => {
    isCapturingRef.current = false;
    setCapturedPhotos([]);
    setCurrentResultBlob(null);
    setCurrentPhotoIndex(1);
    setCustomerNameInput('');
    setSession(null);
    setBoothState('attract');
  };

  // Keyboard Navigation: Space (Shoot or Start), Escape (Retake/Cancel), F (Fullscreen)
  // Protected against keyboard repeat
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent key repeat triggering duplicate captures
      if (e.repeat) return;

      // Don't intercept typing if user has focused an input
      const isInputActive = document.activeElement?.tagName === 'INPUT';

      if (e.code === 'Space' && !isInputActive) {
        e.preventDefault(); // Prevent browser scrolling
        if (boothState === 'attract') {
          handleStartFromAttract();
        } else if (boothState === 'capture' && isStreaming && !isCountingDown && !isProcessing) {
          handleStartCapture();
        }
      } else if (e.code === 'Enter' && !isInputActive && boothState === 'attract') {
        e.preventDefault();
        handleStartFromAttract();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        if (isCountingDown) {
          if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          isCapturingRef.current = false;
          setIsCountingDown(false);
          setCountdown(null);
        } else if (boothState === 'review' && !isProcessing) {
          handleRetakePhoto();
        }
      } else if ((e.key === 'f' || e.key === 'F') && !isInputActive) {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [boothState, isStreaming, isCountingDown, isProcessing, handleStartFromAttract, handleStartCapture, toggleFullscreen]);

  const selectedStyle = photoStyles.find((s) => s.id === selectedStyleId) || photoStyles[0];
  const activeFrame = frames.find((f) => f.id === selectedStyle.frameId) || frames[0];

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col items-center select-none">
      {/* 0. ATTRACT SCREEN */}
      {boothState === 'attract' && (
        <AttractScreen
          onStart={handleStartFromAttract}
          onToggleFullscreen={toggleFullscreen}
          isFullscreen={isFullscreen}
        />
      )}

      {/* 1. WELCOME SCREEN */}
      {boothState === 'welcome' && (
        <BoothWelcomeScreen
          onContinue={handleWelcomeContinue}
          onCancel={handleReturnToAttract}
        />
      )}

      {/* 2. TRANSITION SCREEN ("READY? PHOTO X OF Y") */}
      {boothState === 'transition' && (
        <BoothTransitionScreen
          photoIndex={currentPhotoIndex}
          totalPhotos={totalPhotos}
          onComplete={handleTransitionComplete}
        />
      )}

      {/* 3. CAPTURE MODE (Large TV/Desktop Two-Column Layout) */}
      {boothState === 'capture' && (
        <div className="w-full flex flex-col animate-fade-in">
          <BoothHeader
            currentPhoto={currentPhotoIndex}
            totalPhotos={totalPhotos}
            onToggleFullscreen={toggleFullscreen}
            isFullscreen={isFullscreen}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start w-full">
            {/* LEFT COLUMN: Dominant Camera Viewport */}
            <div className="lg:col-span-8 flex flex-col items-center w-full">
              <BoothCamera
                videoRef={videoRef}
                isStreaming={isStreaming}
                isLoading={isLoading}
                error={error}
                countdown={countdown}
                isFlashing={isFlashing}
                mirrorPreview={mirrorPreview}
                selectedFrame={activeFrame}
                onRetry={initCamera}
              />
            </div>

            {/* RIGHT COLUMN: Style Selector & High-Contrast Take Photo Button */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-5 bg-booth-surface/90 border border-booth-border/80 p-5 md:p-6 rounded-3xl shadow-xl backdrop-blur-md min-h-[460px] w-full">
              <StyleSelector
                selectedStyleId={selectedStyleId}
                onSelectStyle={setSelectedStyleId}
                disabled={isCountingDown || isProcessing}
              />

              <div className="pt-2">
                <TakePhotoButton
                  onClick={handleStartCapture}
                  disabled={!isStreaming || isLoading}
                  isCountingDown={isCountingDown}
                  isProcessing={isProcessing}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. REVIEW RESULT MODE ("LOOKS GOOD? KEEP / RETAKE") */}
      {boothState === 'review' && currentResultBlob && (
        <BoothResult
          photoBlob={currentResultBlob}
          onRetake={handleRetakePhoto}
          onKeep={handleKeepPhoto}
          photoIndex={currentPhotoIndex}
          totalPhotos={totalPhotos}
        />
      )}

      {/* 5. COMPLETION MODE (WhatsApp QR, Session Code, Auto-Reset Countdown, 2x6 Strip) */}
      {boothState === 'complete' && (
        <BoothCompletion
          photos={capturedPhotos}
          sessionCode={session?.code}
          onRestartSession={handleReturnToAttract}
        />
      )}
    </div>
  );
};


