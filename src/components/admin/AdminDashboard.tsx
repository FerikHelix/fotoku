import React, { useState, useEffect, useCallback } from 'react';
import {
  getAllSessions,
  getActiveSession,
  setActiveSessionId,
  createSession,
  type CustomerSession,
} from '../../lib/storage/sessions';
import { useAdminSocket } from '../../lib/network/useAdminSocket';
import { SessionCard } from './SessionCard';
import { NewCustomerModal } from '../session/NewCustomerModal';
import { AdminPairingScreen } from './AdminPairingScreen';
import { EventDashboard } from './EventDashboard';
import {
  User,
  ArrowRight,
  Camera,
  RefreshCw,
  KeyRound,
  RotateCcw,
  Settings,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { status, systemState, error, pair, unpair, retry, resetBooth } = useAdminSocket();

  const [activeSession, setActiveSession] = useState<CustomerSession | null>(null);
  const [todaySessions, setTodaySessions] = useState<CustomerSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [isNewCustomerOpen, setIsNewCustomerOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const active = await getActiveSession();
      setActiveSession(active);

      const all = await getAllSessions();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayEpoch = today.getTime();

      const todayList = all.filter((s) => s.createdAt >= todayEpoch);
      setTodaySessions(todayList);
    } catch (err) {
      console.error('[AdminDashboard] Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sync active session if server broadcasts an update
  useEffect(() => {
    if (systemState?.activeSession) {
      getActiveSession().then(setActiveSession);
    } else if (systemState && systemState.activeSession === null) {
      setActiveSession(null);
    }
  }, [systemState?.activeSession]);

  // If not paired yet or currently connecting without active system state, show pairing screen
  if (status === 'unpaired' || (status === 'connecting' && !systemState)) {
    return (
      <div className="w-full py-8">
        <AdminPairingScreen
          onPair={pair}
          isConnecting={status === 'connecting'}
          error={error}
        />
      </div>
    );
  }

  const handleConfirmResetBooth = () => {
    resetBooth();
    setIsResetModalOpen(false);
    setResetFeedback('Reset signal sent to booth.');
    setTimeout(() => setResetFeedback(null), 4000);
    // Refresh local active session reference
    setTimeout(() => {
      loadData();
    }, 500);
  };

  const handleCreateCustomer = async (name: string, phone?: string) => {
    try {
      const created = await createSession(name, phone);
      setActiveSession(created);
      await loadData();
    } catch (err) {
      console.error('[AdminDashboard] Create session error:', err);
    }
  };

  const isConnected = status === 'connected';
  const boothConnected = systemState?.devices.boothConnected ?? false;
  const boothStatus = systemState?.boothStatus || 'ready';
  const cameraReady = systemState?.cameraReady ?? true;

  // Determine Camera State
  const isCameraError = boothStatus === 'error' || !cameraReady;
  const isCameraStarting = boothStatus === 'starting';

  return (
    <div className="w-full max-w-md mx-auto pb-24 space-y-4 px-4 pt-2 animate-scale-in">
      {/* 1. TOP HEADER */}
      <div className="flex items-center justify-between pt-1 pb-2 border-b border-booth-border/40">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-display font-extrabold text-white tracking-tight leading-none">
              FOTOKU ADMIN
            </h1>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-bold border border-zinc-700">
              v1.0.0
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
            Operator Console by FerikHelix
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isConnected ? (
            <button
              type="button"
              onClick={unpair}
              title="Unpair Device"
              className="px-2.5 py-1 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white text-[11px] font-mono border border-zinc-700/60 flex items-center gap-1 transition-all cursor-pointer"
            >
              <KeyRound className="w-3 h-3" />
              <span>Unpair</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={retry}
              className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-[11px] font-bold border border-rose-500/40 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Reconnect</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. ADMIN HEALTH DASHBOARD (Requirement 15) */}
      <div className="grid grid-cols-4 gap-2 text-center select-none">
        {/* Server */}
        <div className="p-2.5 bg-booth-surface/90 border border-booth-border rounded-2xl">
          <span className="text-[10px] text-zinc-400 block font-mono">SERVER</span>
          <span
            className={`text-xs font-bold block mt-0.5 ${
              isConnected ? 'text-emerald-400' : 'text-rose-500'
            }`}
          >
            {isConnected ? '🟢 OK' : '🔴 OFF'}
          </span>
        </div>

        {/* Booth TV */}
        <div className="p-2.5 bg-booth-surface/90 border border-booth-border rounded-2xl">
          <span className="text-[10px] text-zinc-400 block font-mono">BOOTH</span>
          <span
            className={`text-xs font-bold block mt-0.5 ${
              boothConnected ? 'text-emerald-400' : 'text-zinc-500'
            }`}
          >
            {boothConnected ? '🟢 OK' : '⚪ IDLE'}
          </span>
        </div>

        {/* Camera */}
        <div className="p-2.5 bg-booth-surface/90 border border-booth-border rounded-2xl">
          <span className="text-[10px] text-zinc-400 block font-mono">CAMERA</span>
          <span
            className={`text-xs font-bold block mt-0.5 ${
              isCameraError
                ? 'text-rose-500'
                : isCameraStarting
                ? 'text-amber-400 animate-pulse'
                : 'text-emerald-400'
            }`}
          >
            {isCameraError ? '🔴 ERR' : isCameraStarting ? '🟡 INIT' : '🟢 OK'}
          </span>
        </div>

        {/* Storage */}
        <div className="p-2.5 bg-booth-surface/90 border border-booth-border rounded-2xl">
          <span className="text-[10px] text-zinc-400 block font-mono">STORAGE</span>
          <span className="text-xs font-bold text-emerald-400 block mt-0.5">
            🟢 OK
          </span>
        </div>
      </div>

      {/* Camera Error Alert if any */}
      {isCameraError && (
        <div className="p-3 rounded-2xl bg-rose-950/40 border border-rose-500/50 text-rose-300 text-xs font-mono flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Camera disconnected. Check webcam USB.</span>
          </div>
          <button
            type="button"
            onClick={retry}
            className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold shrink-0 cursor-pointer"
          >
            RETRY
          </button>
        </div>
      )}

      {/* 3. EVENT DASHBOARD (Requirements 7, 8, 9, 10) */}
      <EventDashboard
        boothReady={boothConnected && !isCameraError && boothStatus !== 'busy'}
        onResetBooth={resetBooth}
      />

      {/* 2. ADMIN CAMERA STATUS */}
      <div
        className={`p-3 rounded-2xl border flex items-center justify-between text-xs font-mono ${
          isCameraError
            ? 'bg-rose-950/40 border-rose-500/50 text-rose-300'
            : isCameraStarting
            ? 'bg-amber-950/40 border-amber-500/50 text-amber-300'
            : 'bg-zinc-900/60 border-zinc-800 text-zinc-300'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <Camera
            className={`w-4 h-4 ${
              isCameraError ? 'text-rose-400' : isCameraStarting ? 'text-amber-400 animate-spin' : 'text-emerald-400'
            }`}
          />
          <div>
            <div className="font-bold flex items-center gap-1.5">
              <span>
                {isCameraError
                  ? '🔴 Camera Error'
                  : isCameraStarting
                  ? '🟡 Starting Camera...'
                  : '🟢 Camera Ready'}
              </span>
            </div>
            {isCameraError && (
              <p className="text-[10px] text-rose-400 font-sans mt-0.5">
                Camera unavailable. Check the webcam connection.
              </p>
            )}
          </div>
        </div>

        {isCameraError && (
          <button
            type="button"
            onClick={retry}
            className="px-2.5 py-1 rounded-xl bg-rose-500/30 hover:bg-rose-500/50 text-white text-[10px] font-bold transition-all shrink-0"
          >
            RETRY CAMERA
          </button>
        )}
      </div>

      {/* Feedback Toast */}
      {resetFeedback && (
        <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-semibold text-center animate-fade-in flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-amber-400" />
          <span>{resetFeedback}</span>
        </div>
      )}

      {/* 3. ACTIVE SESSION CARD */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-pink-950/30 via-booth-surface to-purple-950/20 border border-pink-500/40 shadow-xl relative overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-pink-300">
            <span className="w-2 h-2 rounded-full bg-pink-500 animate-ping" />
            <span>ACTIVE SESSION</span>
          </div>

          <span
            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
              activeSession?.status === 'completed' || systemState?.activeSession?.status === 'completed'
                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                : activeSession?.status === 'sent'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
            }`}
          >
            {(systemState?.activeSession?.status || activeSession?.status || 'IDLE').toUpperCase()}
          </span>
        </div>

        {activeSession ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white font-bold shadow-lg shadow-pink-500/30">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xl font-mono font-black text-emerald-400 leading-tight">
                    {systemState?.activeSession?.code || (activeSession as any).code || 'FK-LIVE'}
                  </div>
                  <h3 className="text-lg font-bold text-white tracking-tight">
                    {activeSession.customerName}
                  </h3>
                </div>
              </div>

              <div className="text-right">
                <div className="text-sm font-mono font-bold text-pink-300">
                  {systemState?.activeSession?.photoCount ?? activeSession.photoCount ?? 0} / 3 Photos
                </div>
                <div className="text-[10px] text-zinc-500 font-mono">
                  {new Date(activeSession.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>

            {/* LIVE PHOTOS FEED */}
            {systemState?.activeSession?.photos && systemState.activeSession.photos.length > 0 ? (
              <div className="my-3 pt-3 border-t border-pink-500/20">
                <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>LIVE PHOTOS</span>
                  <span>{systemState.activeSession.photos.length} Captured</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {systemState.activeSession.photos.map((photo, idx) => (
                    <a
                      key={photo.photoId || idx}
                      href={`/admin/sessions/view?id=${activeSession.id}`}
                      className="aspect-[4/3] rounded-xl overflow-hidden bg-black border border-pink-500/30 hover:border-pink-400 relative group animate-scale-in shadow"
                    >
                      <img
                        src={photo.thumbnailUrl || `/api/photos/${photo.photoId}/thumb`}
                        alt={`Captured photo ${idx + 1}`}
                        className="w-full h-full object-cover select-none group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-mono font-bold text-white backdrop-blur-xs">
                        #{photo.index || idx + 1}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="py-6 text-center">
            <p className="text-xs text-zinc-400 mb-3">No customer in booth right now.</p>
            <button
              type="button"
              onClick={() => setIsNewCustomerOpen(true)}
              className="px-4 py-2 rounded-xl bg-pink-500/20 text-pink-300 hover:bg-pink-500/30 border border-pink-500/40 text-xs font-bold transition-all"
            >
              Start Session Now
            </button>
          </div>
        )}
      </div>

      {/* 4. ADMIN QUICK ACTIONS */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider px-1">
          QUICK ACTIONS
        </div>
        <div className="grid grid-cols-3 gap-2">
          {/* RESET BOOTH */}
          <button
            type="button"
            onClick={() => setIsResetModalOpen(true)}
            className="p-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-display font-bold text-xs flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm"
          >
            <RotateCcw className="w-4 h-4 text-rose-400" />
            <span>RESET BOOTH</span>
          </button>

          {/* VIEW SESSION */}
          <a
            href={activeSession ? `/admin/sessions/view?id=${activeSession.id}` : '/admin/sessions'}
            className="p-3 rounded-2xl bg-booth-surface hover:bg-zinc-800 border border-booth-border text-zinc-200 font-display font-bold text-xs flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm text-center"
          >
            <Eye className="w-4 h-4 text-pink-400" />
            <span>VIEW SESSION</span>
          </a>

          {/* SETTINGS */}
          <a
            href="/admin/settings"
            className="p-3 rounded-2xl bg-booth-surface hover:bg-zinc-800 border border-booth-border text-zinc-200 font-display font-bold text-xs flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm text-center"
          >
            <Settings className="w-4 h-4 text-purple-400" />
            <span>SETTINGS</span>
          </a>
        </div>
      </div>

      {/* 5. TODAY'S SESSIONS */}
      <div className="pt-2">
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-300">
            TODAY'S SESSIONS ({todaySessions.length})
          </h3>
          <a
            href="/admin/sessions"
            className="text-xs font-semibold text-pink-400 hover:text-pink-300 flex items-center gap-1 transition-colors"
          >
            <span>All History</span>
            <ArrowRight className="w-3 h-3" />
          </a>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-zinc-500 animate-pulse">
            Loading sessions...
          </div>
        ) : todaySessions.length === 0 ? (
          <div className="p-6 rounded-2xl bg-booth-surface/60 border border-booth-border/60 text-center text-xs text-zinc-500">
            No customer sessions recorded today yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {todaySessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                isActive={session.id === activeSession?.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* RESET BOOTH CONFIRMATION MODAL */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-rose-500/50 p-6 shadow-2xl animate-scale-in text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-display font-bold text-white mb-2">
              Reset the current booth session?
            </h3>
            <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
              This will stop the countdown, cancel review, and return the booth TV to the attract screen. Completed sessions in history will NOT be deleted.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold transition-all active:scale-98"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleConfirmResetBooth}
                className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-lg shadow-rose-600/30 transition-all active:scale-98"
              >
                RESET
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Customer Modal */}
      <NewCustomerModal
        isOpen={isNewCustomerOpen}
        onClose={() => setIsNewCustomerOpen(false)}
        onSubmit={handleCreateCustomer}
      />
    </div>
  );
};

