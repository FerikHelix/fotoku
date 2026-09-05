import React, { useState, useEffect, useRef } from 'react';
import {
  loadBoothSettings,
  saveBoothSettings,
  ALLOWED_PHOTOS_PER_SESSION,
  ALLOWED_COUNTDOWN_DURATIONS,
  ALLOWED_AUTO_RESET_DURATIONS,
  type BoothSettings,
} from '../../lib/settings/boothSettings';
import { loadPreferences, savePreferences, type UserPreferences } from '../../lib/storage/preferences';
import { WebcamCamera } from '../../lib/camera/WebcamCamera';
import type { CameraDeviceInfo } from '../../lib/camera/CameraSource';
import { getStorageStats } from '../../lib/storage/photos';
import { getAllSessions } from '../../lib/storage/sessions';
import {
  exportBackupZip,
  importBackupZip,
  clearAllData,
  clearOldSessions,
  previewOldSessions,
  getLastBackupTime,
} from '../../lib/storage/backup';
import {
  getOperatorWhatsAppNumber,
  saveOperatorWhatsAppNumber,
  getWhatsAppTemplate,
  saveWhatsAppTemplate,
} from '../../lib/whatsapp/whatsapp';
import { diagnosticLogger, type DiagnosticLogEntry } from '../../lib/diagnostics/logger';
import {
  Camera,
  Sliders,
  Image as ImageIcon,
  MessageSquare,
  HardDrive,
  Download,
  Upload,
  Trash2,
  Check,
  RefreshCw,
  AlertTriangle,
  Clock,
  Terminal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { NetworkPanel } from './NetworkPanel';

export const AdminSettingsView: React.FC = () => {
  // Camera Settings
  const [devices, setDevices] = useState<CameraDeviceInfo[]>([]);
  const [cameraPrefs, setCameraPrefs] = useState<UserPreferences>(loadPreferences());

  // Booth Settings
  const [boothConfig, setBoothConfig] = useState<BoothSettings>(loadBoothSettings());
  const [boothSaved, setBoothSaved] = useState<boolean>(false);

  // WhatsApp Settings
  const [operatorPhone, setOperatorPhone] = useState<string>('');
  const [waTemplate, setWaTemplate] = useState<string>('');
  const [waSaved, setWaSaved] = useState<boolean>(false);

  // Storage Stats & Dashboard
  const [storageStats, setStorageStats] = useState({ totalBytes: 0, formattedSize: '0 KB', totalPhotos: 0 });
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [lastBackup, setLastBackup] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Modals & Confirmation States
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);

  const [isDeleteOldModalOpen, setIsDeleteOldModalOpen] = useState<boolean>(false);
  const [deleteDays, setDeleteDays] = useState<number>(30);
  const [deleteOldPreview, setDeleteOldPreview] = useState<{
    sessionsCount: number;
    photosCount: number;
    formattedSize: string;
  } | null>(null);

  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState<boolean>(false);
  const [clearConfirmInput, setClearConfirmInput] = useState<string>('');

  // Diagnostic Logs
  const [isLogsExpanded, setIsLogsExpanded] = useState<boolean>(false);
  const [logs, setLogs] = useState<DiagnosticLogEntry[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshStorageData = async () => {
    try {
      const stats = await getStorageStats();
      setStorageStats(stats);
      const allSess = await getAllSessions();
      setSessionCount(allSess.length);
      setLastBackup(getLastBackupTime());
    } catch {}
  };

  useEffect(() => {
    WebcamCamera.getAvailableDevices().then(setDevices).catch(() => {});
    setCameraPrefs(loadPreferences());
    setBoothConfig(loadBoothSettings());
    setOperatorPhone(getOperatorWhatsAppNumber());
    setWaTemplate(getWhatsAppTemplate());
    refreshStorageData();
    setLogs(diagnosticLogger.getLogs());
  }, []);

  const handleDeviceChange = (deviceId: string) => {
    const updated = { ...cameraPrefs, cameraDeviceId: deviceId };
    setCameraPrefs(updated);
    savePreferences({ cameraDeviceId: deviceId });
  };

  const handleToggleMirror = () => {
    const next = !cameraPrefs.mirrorPreview;
    const updated = { ...cameraPrefs, mirrorPreview: next };
    setCameraPrefs(updated);
    savePreferences({ mirrorPreview: next });
  };

  const handleSaveBooth = (e: React.FormEvent) => {
    e.preventDefault();
    saveBoothSettings(boothConfig);
    setBoothSaved(true);
    setTimeout(() => setBoothSaved(false), 2000);
  };

  const handleSaveWA = (e: React.FormEvent) => {
    e.preventDefault();
    saveOperatorWhatsAppNumber(operatorPhone);
    saveWhatsAppTemplate(waTemplate);
    setWaSaved(true);
    setTimeout(() => setWaSaved(false), 2000);
  };

  const handleExportZip = async () => {
    setStatusMsg('Exporting backup ZIP...');
    try {
      await exportBackupZip();
      setLastBackup(Date.now());
      setStatusMsg('Backup downloaded successfully.');
    } catch {
      setStatusMsg('Export failed.');
    } finally {
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingImportFile(file);
    setIsImportModalOpen(true);
    e.target.value = '';
  };

  const handleConfirmImport = async () => {
    if (!pendingImportFile) return;
    setIsImportModalOpen(false);
    setStatusMsg('Restoring data...');
    try {
      const res = await importBackupZip(pendingImportFile);
      await refreshStorageData();
      setStatusMsg(`Restored ${res.sessionCount} sessions & ${res.photoCount} photos!`);
    } catch (err: any) {
      setStatusMsg(err.message || 'Import failed. Please ensure a valid backup zip.');
    } finally {
      setPendingImportFile(null);
      setTimeout(() => setStatusMsg(null), 5000);
    }
  };

  // Safe Deletion: Preview Old Sessions
  const handleOpenDeleteOldModal = async (days = 30) => {
    setDeleteDays(days);
    const prev = await previewOldSessions(days);
    setDeleteOldPreview(prev);
    setIsDeleteOldModalOpen(true);
  };

  const handleConfirmDeleteOld = async () => {
    setIsDeleteOldModalOpen(false);
    setStatusMsg(`Deleting sessions older than ${deleteDays} days...`);
    try {
      const count = await clearOldSessions(deleteDays);
      await refreshStorageData();
      setStatusMsg(`Deleted ${count} old customer sessions.`);
    } catch {
      setStatusMsg('Failed to delete old sessions.');
    } finally {
      setTimeout(() => setStatusMsg(null), 4000);
    }
  };

  // Safe Deletion: Clear All
  const handleConfirmClearAll = async () => {
    if (clearConfirmInput.trim() !== 'DELETE') return;
    setIsClearAllModalOpen(false);
    setClearConfirmInput('');
    setStatusMsg('Wiping all local data...');
    try {
      await clearAllData();
      await refreshStorageData();
      setStatusMsg('All customer sessions and photos have been cleared.');
    } catch {
      setStatusMsg('Failed to clear data.');
    } finally {
      setTimeout(() => setStatusMsg(null), 4000);
    }
  };

  // Format last backup text
  let lastBackupText = 'No backup yet';
  let isBackupOld = true;
  if (lastBackup) {
    const diffHours = (Date.now() - lastBackup) / (1000 * 60 * 60);
    isBackupOld = diffHours > 24 * 7;
    const d = new Date(lastBackup);
    const pad = (n: number) => String(n).padStart(2, '0');
    lastBackupText = `${d.toLocaleDateString()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  return (
    <div className="w-full max-w-md mx-auto pb-28 px-4 pt-4 space-y-5">
      {statusMsg && (
        <div className="p-3 bg-pink-500/15 border border-pink-500/30 rounded-2xl text-xs font-semibold text-pink-300 flex items-center gap-2 animate-fade-in">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-pink-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* 1. CAMERA SETTINGS */}
      <div className="p-5 rounded-3xl bg-booth-surface border border-booth-border shadow-xl space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-booth-border/60">
          <Camera className="w-4 h-4 text-pink-400" />
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            CAMERA
          </h3>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            Camera Device
          </label>
          <select
            value={cameraPrefs.cameraDeviceId || ''}
            onChange={(e) => handleDeviceChange(e.target.value)}
            className="w-full p-2.5 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
          >
            {devices.length === 0 ? (
              <option value="">Default Web Camera</option>
            ) : (
              devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div>
            <span className="text-xs font-semibold text-zinc-300 block">
              Mirror Preview
            </span>
            <span className="text-[11px] text-zinc-500">
              Flip horizontal display like a mirror
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleMirror}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              cameraPrefs.mirrorPreview
                ? 'bg-pink-500 text-white border-pink-400'
                : 'bg-zinc-800 text-zinc-400 border-zinc-700'
            }`}
          >
            {cameraPrefs.mirrorPreview ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* 2. BOOTH PARAMETERS */}
      <form
        onSubmit={handleSaveBooth}
        className="p-5 rounded-3xl bg-booth-surface border border-booth-border shadow-xl space-y-3.5"
      >
        <div className="flex items-center justify-between pb-2 border-b border-booth-border/60">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              BOOTH
            </h3>
          </div>
          {boothSaved && (
            <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 font-bold">
              <Check className="w-3 h-3" /> Saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Photos Per Session
            </label>
            <select
              value={boothConfig.photosPerSession}
              onChange={(e) =>
                setBoothConfig({
                  ...boothConfig,
                  photosPerSession: parseInt(e.target.value) || 3,
                })
              }
              className="w-full p-2.5 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
            >
              {ALLOWED_PHOTOS_PER_SESSION.map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? 'Photo' : 'Photos'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Countdown Duration
            </label>
            <select
              value={boothConfig.countdownDuration}
              onChange={(e) =>
                setBoothConfig({
                  ...boothConfig,
                  countdownDuration: parseInt(e.target.value) || 3,
                })
              }
              className="w-full p-2.5 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
            >
              {ALLOWED_COUNTDOWN_DURATIONS.map((dur) => (
                <option key={dur} value={dur}>
                  {dur} seconds
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Auto-Reset Delay
          </label>
          <select
            value={boothConfig.autoResetDuration ?? 15}
            onChange={(e) =>
              setBoothConfig({
                ...boothConfig,
                autoResetDuration: parseInt(e.target.value),
              })
            }
            className="w-full p-2.5 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
          >
            {ALLOWED_AUTO_RESET_DURATIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <p className="text-[10px] text-zinc-500 mt-1">
            Time before the completion screen automatically returns to attract mode.
          </p>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow transition-all cursor-pointer"
        >
          Save Booth Settings
        </button>
      </form>

      {/* 3. PHOTO & OUTPUT SETTINGS (Requirements 20, 21, 23) */}
      <div className="p-5 rounded-3xl bg-booth-surface border border-booth-border shadow-xl space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-booth-border/60">
          <ImageIcon className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            PHOTO & OUTPUT
          </h3>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Output Layout Mode
          </label>
          <select
            value={boothConfig.outputMode || 'digital'}
            onChange={(e) => {
              const updated = { ...boothConfig, outputMode: e.target.value as any };
              setBoothConfig(updated);
              saveBoothSettings(updated);
            }}
            className="w-full p-2.5 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
          >
            <option value="digital">DIGITAL (1600x1200 High-Res Single)</option>
            <option value="strip">PHOTO STRIP (2x6 Classic Vertical Strip)</option>
          </select>
          <p className="text-[10px] text-zinc-500 mt-1">
            Determines the primary format generated during customer sessions.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Event Title Branding (Optional)
          </label>
          <input
            type="text"
            value={boothConfig.eventTitle || ''}
            onChange={(e) => setBoothConfig({ ...boothConfig, eventTitle: e.target.value })}
            onBlur={() => saveBoothSettings({ eventTitle: boothConfig.eventTitle })}
            placeholder="e.g. Wedding Sarah & Mike"
            className="w-full p-2.5 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
          />
          <p className="text-[10px] text-zinc-500 mt-1">
            Subtly stamped on the final composed photos and photo strips.
          </p>
        </div>
      </div>

      {/* 4. WHATSAPP */}
      <form
        onSubmit={handleSaveWA}
        className="p-5 rounded-3xl bg-booth-surface border border-booth-border shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between pb-2 border-b border-booth-border/60">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              WHATSAPP
            </h3>
          </div>
          {waSaved && (
            <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 font-bold">
              <Check className="w-3 h-3" /> Saved
            </span>
          )}
        </div>

        <div>
          <label className="block text-[11px] text-zinc-300 font-semibold mb-1">
            Operator Phone Number (e.g. 6281234567890):
          </label>
          <input
            type="text"
            value={operatorPhone}
            onChange={(e) => setOperatorPhone(e.target.value)}
            placeholder="6281234567890"
            className="w-full p-2.5 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500 font-mono"
          />
          <p className="text-[10px] text-zinc-500 mt-1">
            The customer completion QR code will open a WhatsApp chat with this phone number.
          </p>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">
            Message Template (Tag: {'{name}'} = customer name):
          </label>
          <textarea
            rows={2}
            value={waTemplate}
            onChange={(e) => setWaTemplate(e.target.value)}
            className="w-full p-2.5 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition-all cursor-pointer"
        >
          Save WhatsApp Settings
        </button>
      </form>

      {/* 5. STORAGE & BACKUP DASHBOARD (Requirements 4, 5) */}
      <div className="p-5 rounded-3xl bg-booth-surface border border-booth-border shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-booth-border/60">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-pink-400" />
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              STORAGE & BACKUP
            </h3>
          </div>
          <span className="text-xs font-mono text-pink-400 font-bold">
            {storageStats.formattedSize}
          </span>
        </div>

        {/* Dashboard Tiles (Requirement 4) */}
        <div className="grid grid-cols-3 gap-2 text-center select-none">
          <div className="p-2.5 bg-zinc-900/70 border border-zinc-800 rounded-2xl">
            <span className="text-[10px] font-mono text-zinc-400 block">SESSIONS</span>
            <span className="text-base font-bold text-white mt-0.5 block">{sessionCount}</span>
          </div>
          <div className="p-2.5 bg-zinc-900/70 border border-zinc-800 rounded-2xl">
            <span className="text-[10px] font-mono text-zinc-400 block">PHOTOS</span>
            <span className="text-base font-bold text-pink-400 mt-0.5 block">{storageStats.totalPhotos}</span>
          </div>
          <div className="p-2.5 bg-zinc-900/70 border border-zinc-800 rounded-2xl">
            <span className="text-[10px] font-mono text-zinc-400 block">EST. SIZE</span>
            <span className="text-base font-bold text-purple-400 mt-0.5 block">{storageStats.formattedSize}</span>
          </div>
        </div>

        {/* Backup Status & Subtle Warning */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-xs">
          <div className="flex items-center gap-2 text-zinc-300 font-mono">
            <Clock className="w-4 h-4 text-zinc-400" />
            <span>Last backup: {lastBackupText}</span>
          </div>
          {isBackupOld && (
            <span className="text-[10px] text-amber-400 font-mono font-bold flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Needs Backup
            </span>
          )}
        </div>

        {/* Backup Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportZip}
            className="flex items-center justify-center gap-1.5 p-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold border border-zinc-700 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-pink-400" />
            <span>EXPORT BACKUP</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            accept=".zip"
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 p-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold border border-zinc-700 transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>IMPORT BACKUP</span>
          </button>
        </div>

        {/* Safe Deletion Actions (Requirement 5) */}
        <div className="pt-2 border-t border-booth-border/60 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase text-zinc-400">
              SAFE DATA CLEANUP
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleOpenDeleteOldModal(30)}
              className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-amber-300 text-xs font-semibold text-center transition-all cursor-pointer"
            >
              Delete Old Sessions...
            </button>

            <button
              type="button"
              onClick={() => setIsClearAllModalOpen(true)}
              className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-semibold text-center transition-all cursor-pointer"
            >
              Clear All Data...
            </button>
          </div>
        </div>
      </div>

      {/* 6. LOCAL DIAGNOSTIC LOGS (Requirement 16) */}
      <div className="p-5 rounded-3xl bg-booth-surface border border-booth-border shadow-xl space-y-3">
        <button
          type="button"
          onClick={() => {
            setIsLogsExpanded(!isLogsExpanded);
            setLogs(diagnosticLogger.getLogs());
          }}
          className="w-full flex items-center justify-between pb-1 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-zinc-400" />
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              DIAGNOSTIC LOGS ({logs.length})
            </h3>
          </div>
          {isLogsExpanded ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
        </button>

        {isLogsExpanded && (
          <div className="space-y-3 pt-2">
            <div className="max-h-60 overflow-y-auto space-y-1.5 p-3 rounded-2xl bg-black/60 border border-zinc-800 font-mono text-[11px]">
              {logs.length === 0 ? (
                <div className="text-zinc-600 text-center py-4">No diagnostic events recorded.</div>
              ) : (
                logs.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-2 leading-tight">
                    <span className="text-zinc-500 shrink-0">
                      {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span
                      className={`px-1 rounded text-[9px] font-bold uppercase shrink-0 ${
                        entry.category === 'ERROR'
                          ? 'bg-rose-500/30 text-rose-300'
                          : entry.category === 'CAMERA'
                          ? 'bg-amber-500/30 text-amber-300'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {entry.category}
                    </span>
                    <span className="text-zinc-300 break-all">{entry.message}</span>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setLogs(diagnosticLogger.getLogs())}
                className="text-[11px] font-mono text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  diagnosticLogger.clear();
                  setLogs([]);
                }}
                className="text-[11px] font-mono text-rose-400 hover:text-rose-300 cursor-pointer"
              >
                Clear Log History
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 7. NETWORK PANEL */}
      <NetworkPanel />

      {/* MODAL: IMPORT BACKUP CONFIRMATION (Requirement 2) */}
      {isImportModalOpen && pendingImportFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-700 p-6 shadow-2xl text-center">
            <Upload className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-lg font-display font-bold text-white mb-2">
              IMPORT BACKUP
            </h3>
            <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
              This will add sessions and photos from <span className="text-white font-mono">{pendingImportFile.name}</span> to this Fotoku installation. Existing data will not be overwritten.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsImportModalOpen(false);
                  setPendingImportFile(null);
                }}
                className="py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow cursor-pointer"
              >
                IMPORT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DELETE OLD SESSIONS PREVIEW (Requirement 5) */}
      {isDeleteOldModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-amber-500/50 p-6 shadow-2xl text-center">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <h3 className="text-lg font-display font-bold text-white mb-1">
              DELETE OLD SESSIONS
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Select age threshold to prune older session history:
            </p>

            <div className="flex items-center justify-center gap-2 mb-4">
              {[30, 60, 90, 180].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={async () => {
                    setDeleteDays(d);
                    const prev = await previewOldSessions(d);
                    setDeleteOldPreview(prev);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold cursor-pointer transition-colors ${
                    deleteDays === d ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>

            {deleteOldPreview && (
              <div className="p-3 bg-zinc-800/60 rounded-2xl border border-zinc-700 text-center mb-6">
                <div className="text-sm font-bold text-amber-300">
                  {deleteOldPreview.sessionsCount} sessions • {deleteOldPreview.photosCount} photos
                </div>
                <div className="text-xs text-zinc-400 font-mono mt-0.5">
                  Est. Space Freed: {deleteOldPreview.formattedSize}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteOldModalOpen(false)}
                className="py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={!deleteOldPreview || deleteOldPreview.sessionsCount === 0}
                onClick={handleConfirmDeleteOld}
                className="py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-black text-xs font-black shadow cursor-pointer"
              >
                DELETE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CLEAR ALL DATA (TYPE DELETE) (Requirement 5) */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-rose-500/60 p-6 shadow-2xl text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-lg font-display font-bold text-white mb-1">
              PERMANENTLY CLEAR ALL DATA?
            </h3>
            <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
              This will permanently delete all {sessionCount} customer sessions and photos from this machine. This cannot be undone.
            </p>

            <div className="mb-5 text-left">
              <label className="block text-[11px] font-mono text-zinc-400 mb-1.5">
                Type <span className="text-rose-400 font-bold">DELETE</span> to continue:
              </label>
              <input
                type="text"
                autoFocus
                value={clearConfirmInput}
                onChange={(e) => setClearConfirmInput(e.target.value)}
                placeholder="DELETE"
                className="w-full p-2.5 bg-zinc-800 border border-rose-500/40 rounded-xl text-xs text-white text-center font-mono font-bold tracking-widest outline-none focus:border-rose-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsClearAllModalOpen(false);
                  setClearConfirmInput('');
                }}
                className="py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={clearConfirmInput.trim() !== 'DELETE'}
                onClick={handleConfirmClearAll}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs font-black shadow cursor-pointer"
              >
                WIPE ALL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
