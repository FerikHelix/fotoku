import React, { useState, useEffect, useCallback } from 'react';
import {
  getSession,
  updateSession,
  deleteSession,
  setActiveSessionId,
  getActiveSessionId,
  type CustomerSession,
  type SessionStatus,
} from '../../lib/storage/sessions';
import {
  getPhotosBySession,
  deletePhoto,
} from '../../lib/storage/photos';
import { PhotoComposer } from '../../lib/photo/PhotoComposer';
import { exportSessionZip } from '../../lib/storage/backup';
import { loadBoothSettings } from '../../lib/settings/boothSettings';
import {
  User,
  Phone,
  CheckCircle2,
  Download,
  Trash2,
  CheckSquare,
  Square,
  Play,
  X,
  Share2,
  ExternalLink,
  MessageSquare,
  Calendar,
  AlertTriangle,
  FileArchive,
  Layers,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../../lib/whatsapp/whatsapp';

export interface ViewPhoto {
  id: string;
  index?: number;
  filename: string;
  thumbUrl: string;
  fullUrl: string;
  blob?: Blob;
}

interface SessionDetailViewProps {
  sessionId: string;
}

export const SessionDetailView: React.FC<SessionDetailViewProps> = ({ sessionId: initialSessionId }) => {
  const [resolvedId, setResolvedId] = useState<string>(initialSessionId);
  const [session, setSession] = useState<CustomerSession | null>(null);
  const [photos, setPhotos] = useState<ViewPhoto[]>([]);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<Set<string>>(new Set());
  const [missingPhotoIds, setMissingPhotoIds] = useState<Set<string>>(new Set());
  const [previewPhoto, setPreviewPhoto] = useState<ViewPhoto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isGeneratingStrip, setIsGeneratingStrip] = useState<boolean>(false);

  const activeSessionId = getActiveSessionId();

  // Resolve true ID or short code from location
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchId = new URLSearchParams(window.location.search).get('id');
      const pathId = window.location.pathname.split('/').filter(Boolean).pop();
      if (searchId) {
        setResolvedId(searchId);
      } else if (pathId && pathId !== 'view' && pathId !== 'detail' && pathId !== 'current') {
        setResolvedId(pathId);
      } else if (initialSessionId) {
        setResolvedId(initialSessionId);
      }
    }
  }, [initialSessionId]);

  const loadData = useCallback(async () => {
    if (!resolvedId) return;
    setLoading(true);

    try {
      // 1. Try local IndexedDB
      let sess = await getSession(resolvedId);

      // 2. If not found in IndexedDB (e.g. on operator phone), fetch from local Node.js API
      if (!sess) {
        try {
          const res = await fetch(`/api/sessions/${resolvedId}`);
          if (res.ok) {
            const data = await res.json();
            sess = data.session;
          }
        } catch {
          // Ignore fetch error
        }
      }

      setSession(sess);

      if (sess) {
        // Load photos from local IndexedDB if available
        const localPhotos = await getPhotosBySession(sess.id);

        if (localPhotos.length > 0) {
          const mapped: ViewPhoto[] = localPhotos.map((p, idx) => ({
            id: p.id,
            index: idx + 1,
            filename: p.filename,
            thumbUrl: URL.createObjectURL(p.blob),
            fullUrl: URL.createObjectURL(p.blob),
            blob: p.blob,
          }));
          setPhotos(mapped);
        } else {
          // If no local IndexedDB blobs (phone client), fetch photo metadata from local API
          try {
            const res = await fetch(`/api/sessions/${sess.id}`);
            if (res.ok) {
              const data = await res.json();
              const serverPhotos = data.session?.photos || [];
              const mapped: ViewPhoto[] = serverPhotos.map((p: any, idx: number) => ({
                id: p.photoId || `photo_${idx}`,
                index: p.index || idx + 1,
                filename: p.filename || `photo-${idx + 1}.png`,
                thumbUrl: p.thumbnailUrl || `/api/photos/${p.photoId}/thumb`,
                fullUrl: p.fullUrl || `/api/photos/${p.photoId}`,
              }));
              setPhotos(mapped);
            }
          } catch {
            setPhotos([]);
          }
        }
      }
    } catch (err) {
      console.error('[SessionDetailView] Failed to load session data:', err);
    } finally {
      setLoading(false);
    }
  }, [resolvedId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  const getPhotoBlob = async (photo: ViewPhoto): Promise<Blob> => {
    if (photo.blob) return photo.blob;
    const res = await fetch(photo.fullUrl);
    return await res.blob();
  };

  const handleStatusChange = async (newStatus: SessionStatus) => {
    if (!session) return;
    try {
      const updated = await updateSession(session.id, { status: newStatus });
      if (updated) setSession(updated);
      else setSession({ ...session, status: newStatus });
    } catch {
      setSession({ ...session, status: newStatus });
    }
  };

  const handleToggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(selectedPhotoIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedPhotoIds(next);
  };

  const handleSelectAll = () => {
    if (selectedPhotoIds.size === photos.length) {
      setSelectedPhotoIds(new Set());
    } else {
      setSelectedPhotoIds(new Set(photos.map((p) => p.id)));
    }
  };

  const handleDownloadPhoto = async (photo: ViewPhoto) => {
    try {
      const blob = await getPhotoBlob(photo);
      PhotoComposer.downloadPhoto(blob, photo.filename);
      showNotice('Photo downloaded to device.');
    } catch (err) {
      console.error('[Download] Failed:', err);
      showNotice('Download failed.');
    }
  };

  const handleSharePhoto = async (photo: ViewPhoto) => {
    try {
      const blob = await getPhotoBlob(photo);
      const file = new File([blob], photo.filename, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Fotoku - ${session?.code || 'Photo'}`,
          text: `Foto Fotoku session ${session?.code || ''}`,
        });
        showNotice('Photo shared successfully!');
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return; // User cancelled share sheet
      console.warn('[Share] Web share failed, falling back to download:', err);
    }

    // Fallback: Download and notify user to manually attach
    await handleDownloadPhoto(photo);
    alert('Photo downloaded. You can now manually attach and send it in WhatsApp.');
  };

  const handleDownloadSelected = async () => {
    const targets = photos.filter((p) => selectedPhotoIds.has(p.id));
    for (let i = 0; i < targets.length; i++) {
      const photo = targets[i];
      setTimeout(async () => {
        const blob = await getPhotoBlob(photo);
        PhotoComposer.downloadPhoto(blob, photo.filename);
      }, i * 250);
    }
    showNotice(`Downloading ${targets.length} photo(s)...`);
  };

  const handleShareSelected = async () => {
    const targets = photos.filter((p) => selectedPhotoIds.has(p.id));
    if (targets.length === 0) return;

    try {
      const files = await Promise.all(
        targets.map(async (p) => {
          const blob = await getPhotoBlob(p);
          return new File([blob], p.filename, { type: 'image/png' });
        })
      );

      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          files,
          title: `Fotoku - Session ${session?.code || ''}`,
          text: `Foto untuk session ${session?.code || ''}`,
        });
        showNotice('Shared successfully!');
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.warn('[Share] Batch share failed, falling back to download:', err);
    }

    await handleDownloadSelected();
    alert('Photos downloaded. You can now manually attach and send them in WhatsApp.');
  };

  const handleDeleteSelected = async () => {
    if (!window.confirm(`Delete ${selectedPhotoIds.size} selected photo(s)?`)) return;
    for (const id of selectedPhotoIds) {
      await deletePhoto(id).catch(() => {});
    }
    setSelectedPhotoIds(new Set());
    await loadData();
    showNotice('Selected photos deleted.');
  };

  const handleDeleteSession = async () => {
    if (!session) return;
    if (!window.confirm(`Permanently delete this entire session and all ${photos.length} photos?`)) return;
    await deleteSession(session.id).catch(() => {});
    window.location.href = '/admin/sessions';
  };

  const handleMakeActive = () => {
    if (!session) return;
    setActiveSessionId(session.id);
    showNotice(`"${session.customerName}" is now active in Photo Booth.`);
  };

  const handleExportSession = async () => {
    if (!session) return;
    try {
      await exportSessionZip(session, photos);
      showNotice(`Exported session ${session.code} ZIP!`);
    } catch (err) {
      console.error('[ExportSession] Failed:', err);
      showNotice('Session export failed.');
    }
  };

  const handleGenerateStrip = async () => {
    if (!session || photos.length === 0) return;
    setIsGeneratingStrip(true);
    showNotice('Generating 2x6 photo strip...');

    try {
      const validPhotos = photos.filter((p) => !missingPhotoIds.has(p.id));
      const blobs = await Promise.all(validPhotos.slice(0, 4).map((p) => getPhotoBlob(p)));
      const settings = loadBoothSettings();

      const stripBlob = await PhotoComposer.composePhotoStrip(blobs, {
        sessionCode: session.code,
        eventTitle: settings.eventTitle,
      });

      const filename = `strip-${session.code}-${Date.now()}.png`;
      PhotoComposer.downloadPhoto(stripBlob, filename);
      showNotice('2x6 Photo strip downloaded!');
    } catch (err) {
      console.error('[GenerateStrip] Failed:', err);
      showNotice('Photo strip generation failed.');
    } finally {
      setIsGeneratingStrip(false);
    }
  };

  const handleOpenWhatsApp = () => {
    if (!session) return;
    const msg = `Foto untuk session ${session.code || ''}`;
    const url = session.whatsappNumber
      ? buildWhatsAppUrl(session.whatsappNumber, session.customerName, msg)
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const isActive = session ? session.id === activeSessionId : false;

  if (loading) {
    return (
      <div className="w-full max-w-md mx-auto py-20 text-center text-xs text-zinc-500 animate-pulse">
        Loading session details...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="w-full max-w-md mx-auto py-20 text-center px-4">
        <h3 className="text-base font-bold text-white mb-2">Session Not Found</h3>
        <p className="text-xs text-zinc-400 mb-4">This session may have been completed or deleted.</p>
        <a
          href="/admin/sessions"
          className="px-4 py-2 rounded-xl bg-pink-500 text-white text-xs font-bold"
        >
          Return to Sessions
        </a>
      </div>
    );
  }

  const formattedDate = new Date(session.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="w-full max-w-md mx-auto pb-28 px-4 pt-4 space-y-4 animate-scale-in">
      {/* Toast Notice */}
      {actionNotice && (
        <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 rounded-2xl text-xs font-semibold text-center animate-fade-in shadow-lg">
          {actionNotice}
        </div>
      )}

      {/* Customer Information Card */}
      <div className="p-5 rounded-3xl bg-booth-surface border border-booth-border shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white font-bold shadow-lg shadow-pink-500/25">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  {session.customerName}
                </h2>
                {isActive && (
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 font-bold border border-pink-500/30">
                    ACTIVE
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-mono font-black text-emerald-400">
                  {session.code || 'FK-SESSION'}
                </span>
                <span className="text-zinc-600">•</span>
                <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-zinc-500" />
                  <span>{formattedDate}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp & Operator Action */}
        <div className="mb-4 p-3 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold text-zinc-300">
              {session.whatsappNumber ? session.whatsappNumber : 'WhatsApp Chat'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleOpenWhatsApp}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm active:scale-95"
          >
            <span>Open WhatsApp</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>

        {/* Status Row & Active Toggle */}
        <div className="flex items-center justify-between pt-3 border-t border-booth-border/60">
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400 font-semibold">Status:</span>
            <select
              value={session.status}
              onChange={(e) => handleStatusChange(e.target.value as SessionStatus)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-xl bg-booth-bg border border-booth-border text-white outline-none cursor-pointer"
            >
              <option value="taking_photos">🟡 Taking Photos</option>
              <option value="waiting">🟡 Waiting</option>
              <option value="completed">🔵 Completed</option>
              <option value="sent">🟢 Sent</option>
            </select>
          </div>

          {!isActive && (
            <button
              type="button"
              onClick={handleMakeActive}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-pink-500/10 text-pink-300 hover:bg-pink-500/20 border border-pink-500/30 text-xs font-bold transition-all cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>Resume in Booth</span>
            </button>
          )}
        </div>
      </div>

      {/* Session Export & 2x6 Photo Strip Actions (Requirements 3 & 22) */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleExportSession}
          className="p-3 rounded-2xl bg-booth-surface hover:bg-zinc-800 border border-booth-border text-zinc-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm"
        >
          <FileArchive className="w-3.5 h-3.5 text-pink-400" />
          <span>EXPORT SESSION</span>
        </button>

        <button
          type="button"
          disabled={photos.length < 2 || isGeneratingStrip}
          onClick={handleGenerateStrip}
          className="p-3 rounded-2xl bg-booth-surface hover:bg-zinc-800 border border-booth-border text-zinc-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm"
        >
          <Layers className="w-3.5 h-3.5 text-purple-400" />
          <span>{isGeneratingStrip ? 'GENERATING...' : '2x6 STRIP'}</span>
        </button>
      </div>

      {/* Photos Section */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-300">
            PHOTO GALLERY ({photos.length})
          </h3>

          {photos.length > 0 && (
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
            >
              {selectedPhotoIds.size === photos.length ? (
                <CheckSquare className="w-3.5 h-3.5 text-pink-400" />
              ) : (
                <Square className="w-3.5 h-3.5" />
              )}
              <span>{selectedPhotoIds.size === photos.length ? 'Deselect All' : 'Select All'}</span>
            </button>
          )}
        </div>

        {/* Batch Actions Bar */}
        {selectedPhotoIds.size > 0 && (
          <div className="flex items-center justify-between p-3 rounded-2xl bg-booth-surface border border-pink-500/40 mb-3 shadow-md animate-scale-in">
            <span className="text-xs font-mono text-pink-300 font-semibold">
              {selectedPhotoIds.size} selected
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShareSelected}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow transition-all active:scale-95 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadSelected}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow transition-all active:scale-95 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>

              <button
                type="button"
                onClick={handleDeleteSelected}
                className="p-1.5 rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Photos Grid */}
        {photos.length === 0 ? (
          <div className="p-8 rounded-3xl bg-booth-surface/60 border border-booth-border text-center text-xs text-zinc-500">
            No photos taken yet for this session.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {photos.map((photo, idx) => {
              const isSelected = selectedPhotoIds.has(photo.id);
              const isMissing = missingPhotoIds.has(photo.id);

              if (isMissing) {
                return (
                  <div
                    key={photo.id}
                    className="aspect-[4/3] rounded-2xl bg-zinc-950 border border-rose-500/50 flex flex-col items-center justify-center p-3 text-center"
                  >
                    <AlertTriangle className="w-6 h-6 text-rose-400 mb-1" />
                    <span className="text-[10px] font-mono font-bold text-rose-300">PHOTO FILE MISSING</span>
                    <span className="text-[9px] text-zinc-500 mt-0.5 font-mono">#{photo.index || idx + 1}</span>
                  </div>
                );
              }

              return (
                <div
                  key={photo.id}
                  onClick={() => setPreviewPhoto(photo)}
                  className={`group relative aspect-[4/3] rounded-2xl overflow-hidden bg-black border cursor-pointer transition-all shadow-md ${
                    isSelected
                      ? 'ring-2 ring-pink-500 border-pink-400'
                      : 'border-booth-border hover:border-zinc-500'
                  }`}
                >
                  <img
                    src={photo.thumbUrl}
                    alt="Session photo"
                    onError={() => {
                      setMissingPhotoIds((prev) => new Set(prev).add(photo.id));
                    }}
                    className="w-full h-full object-cover select-none group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Photo Index Badge */}
                  <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-black/70 text-[9px] font-mono font-bold text-white backdrop-blur-xs">
                    #{photo.index}
                  </div>

                  {/* Select Checkbox Overlay */}
                  <div
                    onClick={(e) => handleToggleSelect(photo.id, e)}
                    className="absolute top-2 left-2 p-1.5 rounded-lg bg-black/60 text-white backdrop-blur-sm"
                  >
                    {isSelected ? (
                      <CheckCircle2 className="w-4 h-4 text-pink-400 fill-pink-500 text-black" />
                    ) : (
                      <Square className="w-4 h-4 text-zinc-400 group-hover:text-white" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Session Danger Button */}
      <div className="pt-6 border-t border-booth-border/50 text-center">
        <button
          type="button"
          onClick={handleDeleteSession}
          className="text-xs text-rose-400 hover:text-rose-300 flex items-center justify-center gap-1.5 mx-auto transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete Customer Session</span>
        </button>
      </div>

      {/* Full Photo Lightbox Modal */}
      {previewPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-md animate-scale-in">
          <div className="relative max-w-sm w-full flex flex-col items-center">
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="absolute -top-12 right-0 p-2 rounded-full bg-zinc-800 text-zinc-300 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-full aspect-[4/3] rounded-3xl overflow-hidden bg-black border border-booth-border shadow-2xl mb-4">
              <img
                src={previewPhoto.fullUrl}
                alt="Full preview"
                className="w-full h-full object-contain select-none"
              />
            </div>

            <div className="w-full flex items-center justify-between p-3 bg-booth-surface border border-booth-border rounded-2xl gap-2">
              <span className="text-xs text-zinc-400 font-mono truncate max-w-[120px]">
                {previewPhoto.filename}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSharePhoto(previewPhoto)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow active:scale-95 transition-all"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadPhoto(previewPhoto)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold shadow active:scale-95 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
