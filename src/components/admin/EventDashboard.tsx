import React, { useState, useEffect, useCallback } from 'react';
import {
  getActiveEvent,
  startEvent,
  endEvent,
  getEventStats,
  type FotokuEvent,
} from '../../lib/storage/events';
import { exportEventBackupZip } from '../../lib/storage/backup';
import {
  Calendar,
  Sparkles,
  Download,
  Play,
  Square,
  AlertTriangle,
  Monitor,
  RotateCcw,
  CheckCircle2,
  HardDrive,
} from 'lucide-react';

interface EventDashboardProps {
  boothReady: boolean;
  onResetBooth: () => void;
}

export const EventDashboard: React.FC<EventDashboardProps> = ({
  boothReady,
  onResetBooth,
}) => {
  const [activeEvent, setActiveEvent] = useState<FotokuEvent | null>(null);
  const [stats, setStats] = useState({
    sessionsCount: 0,
    photosCount: 0,
    sizeBytes: 0,
    formattedSize: '0 KB',
    sessions: [] as any[],
  });

  // Modal States
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [eventNameInput, setEventNameInput] = useState('');
  const [eventDateInput, setEventDateInput] = useState('');
  const [eventNotesInput, setEventNotesInput] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadEventData = useCallback(async () => {
    const current = getActiveEvent();
    setActiveEvent(current);
    if (current) {
      const s = await getEventStats(current);
      setStats(s);
    }
  }, []);

  useEffect(() => {
    loadEventData();
  }, [loadEventData]);

  const handleStartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventNameInput.trim()) return;

    const ev = startEvent(eventNameInput, eventDateInput || undefined, eventNotesInput || undefined);
    setActiveEvent(ev);
    setIsStartModalOpen(false);
    setEventNameInput('');
    setEventNotesInput('');
    onResetBooth(); // Reset temporary booth state for clean start
    setNotice(`Event "${ev.name}" started!`);
    setTimeout(() => setNotice(null), 3500);
    loadEventData();
  };

  const handleEndConfirm = async () => {
    if (!activeEvent) return;
    const ended = endEvent();
    setIsEndModalOpen(false);
    setNotice(`Event "${ended?.name || activeEvent.name}" ended.`);
    setTimeout(() => setNotice(null), 4000);
    loadEventData();
  };

  const handleBackupEvent = async () => {
    if (!activeEvent) return;
    setIsExporting(true);
    try {
      await exportEventBackupZip(activeEvent, stats.sessions);
      setNotice(`Exported ${activeEvent.name} backup ZIP!`);
      setTimeout(() => setNotice(null), 3500);
    } catch (err) {
      console.error('[EventDashboard] Backup failed:', err);
      setNotice('Backup export failed.');
      setTimeout(() => setNotice(null), 3500);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="w-full rounded-3xl bg-booth-surface/90 border border-booth-border shadow-xl p-5 space-y-4">
      {notice && (
        <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-booth-border/50">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-pink-400" />
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            EVENT MODE
          </h2>
        </div>

        {activeEvent ? (
          <button
            type="button"
            onClick={() => setIsEndModalOpen(true)}
            className="text-[11px] font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Square className="w-3 h-3" />
            <span>END EVENT</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsStartModalOpen(true)}
            className="px-3 py-1 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-500/40 text-pink-300 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>START EVENT</span>
          </button>
        )}
      </div>

      {activeEvent ? (
        <div className="space-y-4">
          {/* Active Event Banner */}
          <div className="flex items-start justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[10px] uppercase border border-emerald-500/40 mb-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>LIVE EVENT</span>
              </div>
              <h3 className="text-xl font-display font-black text-white tracking-tight leading-tight">
                {activeEvent.name}
              </h3>
              <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                {activeEvent.date} • Started {activeEvent.startTime}
              </p>
            </div>

            <div className="text-right">
              <span className="text-[11px] font-mono text-zinc-400 block">BOOTH</span>
              <span
                className={`text-xs font-mono font-bold uppercase ${
                  boothReady ? 'text-emerald-400' : 'text-amber-400 animate-pulse'
                }`}
              >
                {boothReady ? '🟢 READY' : '🟡 BUSY'}
              </span>
            </div>
          </div>

          {/* Stat Tiles */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-2xl">
              <span className="text-[10px] text-zinc-400 block font-mono">SESSIONS</span>
              <span className="text-lg font-bold text-white">{stats.sessionsCount}</span>
            </div>

            <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-2xl">
              <span className="text-[10px] text-zinc-400 block font-mono">PHOTOS</span>
              <span className="text-lg font-bold text-pink-400">{stats.photosCount}</span>
            </div>

            <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-2xl">
              <span className="text-[10px] text-zinc-400 block font-mono">STORAGE</span>
              <span className="text-lg font-bold text-purple-400">{stats.formattedSize}</span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <a
              href="/booth"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold text-center border border-zinc-700 flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <Monitor className="w-3.5 h-3.5 text-pink-400" />
              <span>OPEN BOOTH</span>
            </a>

            <button
              type="button"
              onClick={onResetBooth}
              className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold text-center border border-zinc-700 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>RESET BOOTH</span>
            </button>

            <button
              type="button"
              disabled={isExporting || stats.sessionsCount === 0}
              onClick={handleBackupEvent}
              className="p-2.5 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 text-pink-300 text-xs font-bold text-center border border-pink-500/40 flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'EXPORTING...' : 'BACKUP EVENT'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="py-4 text-center">
          <p className="text-xs text-zinc-400 mb-3">
            No active event. Start an event to bundle customer sessions.
          </p>
          <button
            type="button"
            onClick={() => setIsStartModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs font-bold shadow transition-all cursor-pointer"
          >
            Start New Event
          </button>
        </div>
      )}

      {/* START EVENT MODAL */}
      {isStartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-700 p-6 shadow-2xl animate-scale-in">
            <h3 className="text-lg font-display font-bold text-white mb-3">
              Start New Event
            </h3>

            <form onSubmit={handleStartSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Event Name *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={eventNameInput}
                  onChange={(e) => setEventNameInput(e.target.value)}
                  placeholder="e.g. Wedding Sarah & Mike"
                  className="w-full p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-xs text-white outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Date (Optional)
                </label>
                <input
                  type="date"
                  value={eventDateInput}
                  onChange={(e) => setEventDateInput(e.target.value)}
                  className="w-full p-2.5 bg-zinc-800 border border-zinc-700 rounded-xl text-xs text-white outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={eventNotesInput}
                  onChange={(e) => setEventNotesInput(e.target.value)}
                  placeholder="e.g. Grand Ballroom, Table 1"
                  className="w-full p-2.5 bg-zinc-800 border border-zinc-700 rounded-xl text-xs text-white outline-none focus:border-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsStartModalOpen(false)}
                  className="py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-4 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow cursor-pointer"
                >
                  START EVENT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* END EVENT MODAL */}
      {isEndModalOpen && activeEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-rose-500/50 p-6 shadow-2xl animate-scale-in text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-display font-bold text-white mb-1">
              End Event: {activeEvent.name}?
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Recorded {stats.sessionsCount} sessions with {stats.photosCount} photos. Photos will NOT be deleted.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <button
                type="button"
                onClick={() => setIsEndModalOpen(false)}
                className="py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleEndConfirm}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow cursor-pointer"
              >
                END EVENT
              </button>
            </div>

            <button
              type="button"
              onClick={handleBackupEvent}
              className="w-full py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-pink-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>BACKUP EVENT NOW</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
