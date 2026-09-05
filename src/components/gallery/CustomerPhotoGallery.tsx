import React, { useState, useEffect, useCallback } from 'react';
import {
  getPhotosBySession,
  deletePhoto,
  type SavedPhoto,
} from '../../lib/storage/photos';
import { PhotoComposer } from '../../lib/photo/PhotoComposer';
import {
  X,
  Download,
  Trash2,
  CheckSquare,
  Square,
  Image as ImageIcon,
  CheckCircle2,
} from 'lucide-react';

interface CustomerPhotoGalleryProps {
  sessionId: string;
  customerName: string;
  isOpen: boolean;
  onClose: () => void;
  onPhotoDeleted?: () => void;
}

export const CustomerPhotoGallery: React.FC<CustomerPhotoGalleryProps> = ({
  sessionId,
  customerName,
  isOpen,
  onClose,
  onPhotoDeleted,
}) => {
  const [photos, setPhotos] = useState<SavedPhoto[]>([]);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<Set<string>>(new Set());
  const [previewPhoto, setPreviewPhoto] = useState<SavedPhoto | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Object URLs cache for thumbnails
  const [thumbnailUrls, setThumbnailUrls] = useState<Map<string, string>>(new Map());

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getPhotosBySession(sessionId);
      setPhotos(list);

      // Create object URLs for thumbnails
      const urlMap = new Map<string, string>();
      list.forEach((p) => {
        urlMap.set(p.id, URL.createObjectURL(p.blob));
      });
      setThumbnailUrls(urlMap);
    } catch (err) {
      console.error('[Gallery] Failed to load photos:', err);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (isOpen) {
      loadPhotos();
    }

    return () => {
      // Clean up object URLs on unmount/close
      thumbnailUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [isOpen, loadPhotos]);

  // Handle single photo preview URL
  useEffect(() => {
    if (previewPhoto) {
      const url = URL.createObjectURL(previewPhoto.blob);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl('');
    }
  }, [previewPhoto]);

  if (!isOpen) return null;

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(selectedPhotoIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedPhotoIds(next);
  };

  const handleSelectAll = () => {
    if (selectedPhotoIds.size === photos.length) {
      setSelectedPhotoIds(new Set());
    } else {
      setSelectedPhotoIds(new Set(photos.map((p) => p.id)));
    }
  };

  const handleDeleteSingle = async (photo: SavedPhoto) => {
    if (!window.confirm('Delete this photo permanently?')) return;

    await deletePhoto(photo.id);
    if (previewPhoto?.id === photo.id) {
      setPreviewPhoto(null);
    }
    await loadPhotos();
    onPhotoDeleted?.();
  };

  const handleDeleteSelected = async () => {
    if (selectedPhotoIds.size === 0) return;
    if (
      !window.confirm(
        `Delete ${selectedPhotoIds.size} selected photo(s) permanently?`
      )
    ) {
      return;
    }

    for (const id of selectedPhotoIds) {
      await deletePhoto(id);
    }
    setSelectedPhotoIds(new Set());
    await loadPhotos();
    onPhotoDeleted?.();
  };

  const handleDownloadSingle = (photo: SavedPhoto) => {
    PhotoComposer.downloadPhoto(photo.blob, photo.filename);
  };

  const handleDownloadSelected = () => {
    photos
      .filter((p) => selectedPhotoIds.has(p.id))
      .forEach((p, idx) => {
        // Slight delay to prevent browser download throttling
        setTimeout(() => {
          PhotoComposer.downloadPhoto(p.blob, p.filename);
        }, idx * 250);
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-scale-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-booth-surface border border-booth-border rounded-3xl p-5 md:p-6 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-booth-border/80 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-white">Photos for {customerName}</h3>
              <span className="px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 font-mono text-xs font-semibold">
                {photos.length} total
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Select, preview, or batch download customer photos.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        {photos.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 p-2.5 bg-booth-bg/90 rounded-2xl border border-booth-border/70">
            <button
              type="button"
              onClick={handleSelectAll}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              {selectedPhotoIds.size === photos.length ? (
                <CheckSquare className="w-4 h-4 text-pink-400" />
              ) : (
                <Square className="w-4 h-4 text-zinc-500" />
              )}
              <span>
                {selectedPhotoIds.size === photos.length ? 'Deselect All' : 'Select All'}
              </span>
            </button>

            {selectedPhotoIds.size > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-mono">
                  {selectedPhotoIds.size} selected
                </span>

                <button
                  type="button"
                  onClick={handleDownloadSelected}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-semibold shadow-md active:scale-95 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Selected</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold active:scale-95 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Selected</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Gallery Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {loading ? (
            <div className="py-20 text-center text-xs text-zinc-400 animate-pulse">
              Loading photos...
            </div>
          ) : photos.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-zinc-800 text-zinc-500 flex items-center justify-center mb-3">
                <ImageIcon className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-semibold text-zinc-300 mb-1">No photos yet</h4>
              <p className="text-xs text-zinc-500 max-w-xs">
                Take photos in the photo booth; they will automatically be saved into this session.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {photos.map((photo) => {
                const isSelected = selectedPhotoIds.has(photo.id);
                const thumbUrl = thumbnailUrls.get(photo.id);

                return (
                  <div
                    key={photo.id}
                    onClick={() => setPreviewPhoto(photo)}
                    className={`group relative aspect-[4/3] rounded-2xl overflow-hidden bg-black border cursor-pointer transition-all shadow-md ${
                      isSelected
                        ? 'ring-2 ring-pink-500 border-pink-400 scale-[0.98]'
                        : 'border-booth-border hover:border-pink-500/50 hover:scale-[1.02]'
                    }`}
                  >
                    {thumbUrl && (
                      <img
                        src={thumbUrl}
                        alt="Customer Photo"
                        className="w-full h-full object-cover select-none"
                      />
                    )}

                    {/* Selection Checkbox Overlay */}
                    <div
                      onClick={(e) => toggleSelect(photo.id, e)}
                      className="absolute top-2 left-2 z-10 p-1.5 rounded-lg bg-black/60 backdrop-blur-sm text-white transition-transform active:scale-90"
                    >
                      {isSelected ? (
                        <CheckCircle2 className="w-4 h-4 text-pink-400 fill-pink-500 text-black" />
                      ) : (
                        <Square className="w-4 h-4 text-zinc-400 group-hover:text-white" />
                      )}
                    </div>

                    {/* Hover Quick Actions */}
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadSingle(photo);
                        }}
                        title="Download photo"
                        className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSingle(photo);
                        }}
                        title="Delete photo"
                        className="p-1.5 rounded-lg bg-rose-500/30 hover:bg-rose-500/50 text-rose-200 backdrop-blur-sm transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ------------------------------------------------ */}
        {/* Full-Screen Photo Preview Modal */}
        {/* ------------------------------------------------ */}
        {previewPhoto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-scale-in">
            <div className="relative max-w-3xl w-full flex flex-col items-center">
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="absolute -top-12 right-0 p-2 rounded-full bg-zinc-800 text-zinc-300 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-full aspect-[4/3] rounded-3xl overflow-hidden bg-black border border-booth-border shadow-2xl mb-4">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>

              <div className="w-full flex items-center justify-between p-4 bg-booth-surface border border-booth-border rounded-2xl">
                <div>
                  <h4 className="text-xs font-semibold text-white font-mono">
                    {previewPhoto.filename}
                  </h4>
                  <p className="text-[11px] text-zinc-400">
                    Captured {new Date(previewPhoto.createdAt).toLocaleTimeString()} •{' '}
                    {(previewPhoto.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDeleteSingle(previewPhoto)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadSingle(previewPhoto)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold shadow-lg shadow-pink-500/25 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PNG</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
