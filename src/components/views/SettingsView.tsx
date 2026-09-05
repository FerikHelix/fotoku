import React, { useState, useEffect, useRef } from 'react';
import { getStorageStats } from '../../lib/storage/photos';
import {
  exportBackupZip,
  importBackupZip,
  clearOldSessions,
  clearAllData,
} from '../../lib/storage/backup';
import {
  getWhatsAppTemplate,
  saveWhatsAppTemplate,
  DEFAULT_WA_TEMPLATE,
  formatWhatsAppMessage,
} from '../../lib/whatsapp/whatsapp';
import {
  Database,
  HardDrive,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  MessageSquare,
  ShieldCheck,
  Check,
  RefreshCw,
} from 'lucide-react';

interface SettingsViewProps {
  onDataChanged: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onDataChanged }) => {
  const [stats, setStats] = useState<{
    totalBytes: number;
    formattedSize: string;
    totalPhotos: number;
  }>({ totalBytes: 0, formattedSize: '0 KB', totalPhotos: 0 });

  const [waTemplate, setWaTemplate] = useState<string>('');
  const [templateSaved, setTemplateSaved] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadStats = async () => {
    try {
      const data = await getStorageStats();
      setStats(data);
    } catch (err) {
      console.error('[Settings] Failed to calculate storage stats:', err);
    }
  };

  useEffect(() => {
    loadStats();
    setWaTemplate(getWhatsAppTemplate());
  }, []);

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    saveWhatsAppTemplate(waTemplate);
    setTemplateSaved(true);
    setTimeout(() => setTemplateSaved(false), 2000);
  };

  const handleResetTemplate = () => {
    setWaTemplate(DEFAULT_WA_TEMPLATE);
    saveWhatsAppTemplate(DEFAULT_WA_TEMPLATE);
    setTemplateSaved(true);
    setTimeout(() => setTemplateSaved(false), 2000);
  };

  const handleExportBackup = async () => {
    setIsExporting(true);
    setStatusMessage('Packaging customer photos into ZIP archive...');
    try {
      await exportBackupZip();
      setStatusMessage('Export complete! Downloaded backup ZIP.');
    } catch (err) {
      console.error('[Settings] Backup export failed:', err);
      setStatusMessage('Backup export failed. Please try again.');
    } finally {
      setIsExporting(false);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  const handleImportFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const confirmed = window.confirm(
      `Restore backup file "${file.name}"?\nExisting sessions with the same ID will be overwritten.`
    );
    if (!confirmed) {
      e.target.value = '';
      return;
    }

    setIsImporting(true);
    setStatusMessage('Restoring sessions and photos from ZIP...');
    try {
      const result = await importBackupZip(file);
      await loadStats();
      onDataChanged();
      setStatusMessage(
        `Successfully restored ${result.sessionCount} session(s) and ${result.photoCount} photo(s)!`
      );
    } catch (err) {
      console.error('[Settings] Import failed:', err);
      setStatusMessage('Failed to import backup file. Ensure it is a valid Fotoku backup ZIP.');
    } finally {
      setIsImporting(false);
      e.target.value = '';
      setTimeout(() => setStatusMessage(null), 5000);
    }
  };

  const handleClearOld = async () => {
    const confirmed = window.confirm(
      'Clean up sessions older than 7 days?\nTheir photos will be permanently deleted to free up local disk storage.'
    );
    if (!confirmed) return;

    const deleted = await clearOldSessions(7);
    await loadStats();
    onDataChanged();
    alert(`Cleaned up ${deleted} old session(s).`);
  };

  const handleClearAll = async () => {
    const confirmed = window.confirm(
      'DANGER: Are you sure you want to permanently delete ALL customer sessions and photos?\n\nThis cannot be undone! Please export a backup first if you need these photos.'
    );
    if (!confirmed) return;

    const doubleCheck = window.confirm(
      'FINAL CONFIRMATION: Type OK in your mind and press OK to erase all local data.'
    );
    if (!doubleCheck) return;

    await clearAllData();
    await loadStats();
    onDataChanged();
    alert('All customer data and photos have been cleared.');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 animate-scale-in">
      {/* Title */}
      <div>
        <h2 className="text-xl font-display font-bold text-white tracking-tight flex items-center gap-2">
          <Database className="w-5 h-5 text-pink-400" />
          <span>Operator Settings & Storage</span>
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Local data management, WhatsApp templates, and offline backup configuration.
        </p>
      </div>

      {/* Status Alert Banner */}
      {statusMessage && (
        <div className="p-3 bg-pink-500/10 border border-pink-500/30 rounded-2xl text-xs font-semibold text-pink-300 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-pink-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* 1. Storage Usage Card */}
      <div className="p-5 bg-booth-surface/90 border border-booth-border/80 rounded-3xl backdrop-blur-md shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Local Storage Usage</h3>
              <p className="text-xs text-zinc-400">
                All photos and metadata are stored in your browser's IndexedDB.
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-lg font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-rose-400">
              {stats.formattedSize}
            </div>
            <p className="text-[11px] text-zinc-500">{stats.totalPhotos} photos total</p>
          </div>
        </div>

        {/* Maintenance Controls */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-booth-border/60">
          <button
            type="button"
            onClick={handleClearOld}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Sessions &gt; 7 Days</span>
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors ml-auto"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Clear All Data</span>
          </button>
        </div>
      </div>

      {/* 2. Backup & Restore (ZIP Export / Import) */}
      <div className="p-5 bg-booth-surface/90 border border-booth-border/80 rounded-3xl backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Download className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Local Backup & Restore (ZIP)</h3>
            <p className="text-xs text-zinc-400">
              Export all customer records and full-resolution photos as a single offline ZIP file.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-booth-border/60">
          <button
            type="button"
            disabled={isExporting || stats.totalPhotos === 0}
            onClick={handleExportBackup}
            className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold shadow-lg shadow-pink-500/20 hover:scale-[1.01] active:scale-95 transition-all disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Packaging ZIP...' : 'EXPORT DATA (ZIP)'}</span>
          </button>

          {/* Hidden file input for ZIP restore */}
          <input
            type="file"
            ref={fileInputRef}
            accept=".zip"
            onChange={handleImportFileSelected}
            className="hidden"
          />

          <button
            type="button"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white border border-zinc-700 text-xs font-bold shadow transition-all disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            <span>{isImporting ? 'Restoring ZIP...' : 'IMPORT DATA (ZIP)'}</span>
          </button>
        </div>
      </div>

      {/* 3. WhatsApp Message Configuration */}
      <div className="p-5 bg-booth-surface/90 border border-booth-border/80 rounded-3xl backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">WhatsApp Message Template</h3>
            <p className="text-xs text-zinc-400">
              The default message included in WhatsApp click-to-chat links and QR codes.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveTemplate} className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1 text-xs text-zinc-400">
              <span>Message Format</span>
              <span className="text-[11px] font-mono text-pink-400">
                Tag: {'{name}'} = Customer Name
              </span>
            </div>
            <textarea
              rows={2}
              value={waTemplate}
              onChange={(e) => setWaTemplate(e.target.value)}
              className="w-full p-3 bg-booth-bg/90 border border-booth-border rounded-xl text-xs text-white placeholder-zinc-500 outline-none focus:border-pink-500 transition-colors"
            />
          </div>

          {/* Live Preview of formatted message */}
          <div className="p-3 bg-booth-bg/60 border border-booth-border/50 rounded-xl text-xs text-zinc-400">
            <span className="text-[11px] font-semibold text-zinc-500 block mb-0.5">
              Live Preview (Example Customer: Ferik):
            </span>
            <span className="text-zinc-200 italic font-medium">
              "{formatWhatsAppMessage(waTemplate, 'Ferik')}"
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleResetTemplate}
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Reset to default
            </button>

            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-500/20 transition-all"
            >
              {templateSaved ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Template</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* 4. Privacy Notice */}
      <div className="p-4 bg-booth-bg/80 border border-booth-border/60 rounded-2xl flex items-start gap-3 text-xs text-zinc-400">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-zinc-200 mb-0.5">100% Local-First Privacy</h4>
          <p className="leading-relaxed">
            Your customer data and photos are stored locally on this device. No data leaves your
            browser, no cloud storage is used, and no tracking or analytics exist in Fotoku.
          </p>
        </div>
      </div>
    </div>
  );
};
