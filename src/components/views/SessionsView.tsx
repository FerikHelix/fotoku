import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  getAllSessions,
  updateSession,
  deleteSession,
  setActiveSessionId,
  getActiveSessionId,
  type CustomerSession,
  type SessionStatus,
} from '../../lib/storage/sessions';
import { CustomerPhotoGallery } from '../gallery/CustomerPhotoGallery';
import { WhatsAppQRModal } from '../session/WhatsAppQRModal';
import {
  Search,
  Users,
  Image as ImageIcon,
  QrCode,
  Edit2,
  Trash2,
  Play,
  Phone,
  Clock,
  CheckCircle2,
  Calendar,
  X,
  Check,
} from 'lucide-react';

interface SessionsViewProps {
  onSelectActiveSession: (session: CustomerSession) => void;
  onOpenNewCustomerModal: () => void;
}

export const SessionsView: React.FC<SessionsViewProps> = ({
  onSelectActiveSession,
  onOpenNewCustomerModal,
}) => {
  const [sessions, setSessions] = useState<CustomerSession[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  // Modals state
  const [gallerySession, setGallerySession] = useState<CustomerSession | null>(null);
  const [qrSession, setQrSession] = useState<CustomerSession | null>(null);
  const [editingSession, setEditingSession] = useState<CustomerSession | null>(null);

  // Edit form state
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const activeId = getActiveSessionId();

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getAllSessions();
      setSessions(all);
    } catch (err) {
      console.error('[SessionsView] Failed to load sessions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleStatusChange = async (session: CustomerSession, status: SessionStatus) => {
    const updated = await updateSession(session.id, { status });
    if (updated) {
      setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    }
  };

  const handleDeleteSession = async (session: CustomerSession) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete session for "${session.customerName}"?\n\nWARNING: All ${session.photoCount || 0} photo(s) in this session will be permanently deleted!`
    );
    if (!confirmed) return;

    await deleteSession(session.id);
    await loadSessions();
  };

  const handleStartEdit = (session: CustomerSession) => {
    setEditingSession(session);
    setEditName(session.customerName);
    setEditPhone(session.whatsappNumber || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession || !editName.trim()) return;

    const updated = await updateSession(editingSession.id, {
      customerName: editName.trim(),
      whatsappNumber: editPhone.trim() || undefined,
    });

    if (updated) {
      setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditingSession(null);
    }
  };

  const handleMakeActive = (session: CustomerSession) => {
    setActiveSessionId(session.id);
    onSelectActiveSession(session);
  };

  // Filter and search
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchesSearch =
        s.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.whatsappNumber && s.whatsappNumber.includes(searchQuery));

      const matchesStatus =
        statusFilter === 'all' || s.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [sessions, searchQuery, statusFilter]);

  // Group into Today and Older
  const { todaySessions, olderSessions } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEpoch = today.getTime();

    const todayList: CustomerSession[] = [];
    const olderList: CustomerSession[] = [];

    filteredSessions.forEach((s) => {
      if (s.createdAt >= todayEpoch) {
        todayList.push(s);
      } else {
        olderList.push(s);
      }
    });

    return { todaySessions: todayList, olderSessions: olderList };
  }, [filteredSessions]);

  return (
    <div className="w-full max-w-5xl mx-auto animate-scale-in">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-display font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-pink-400" />
            <span>Customer Sessions</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Manage customer history, photo deliverables, and WhatsApp workflow.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewCustomerModal}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
        >
          <span>+ NEW CUSTOMER</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 p-3 bg-booth-surface/90 border border-booth-border/80 rounded-2xl backdrop-blur-md">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by customer name or WhatsApp number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-booth-bg/90 border border-booth-border rounded-xl text-xs text-white placeholder-zinc-500 outline-none focus:border-pink-500 transition-colors"
          />
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1 p-1 bg-booth-bg/90 rounded-xl border border-booth-border">
          {['all', 'waiting', 'sent', 'completed'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`flex-1 py-1 rounded-lg text-[11px] font-semibold capitalize transition-all ${
                statusFilter === status
                  ? 'bg-pink-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Sessions Content */}
      {loading ? (
        <div className="py-20 text-center text-xs text-zinc-400 animate-pulse">
          Loading sessions...
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center text-center bg-booth-surface/40 border border-booth-border/50 rounded-3xl p-8">
          <div className="w-14 h-14 rounded-2xl bg-zinc-800 text-zinc-500 flex items-center justify-center mb-3">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-base font-semibold text-zinc-200 mb-1">No sessions found</h3>
          <p className="text-xs text-zinc-500 max-w-xs mb-4">
            {searchQuery || statusFilter !== 'all'
              ? 'Try changing your search query or status filter.'
              : 'Create your first customer session to start taking photos.'}
          </p>
          <button
            type="button"
            onClick={onOpenNewCustomerModal}
            className="px-5 py-2.5 rounded-xl bg-pink-500/20 text-pink-300 border border-pink-500/40 text-xs font-semibold hover:bg-pink-500/30 transition-all"
          >
            Start New Customer
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Today Group */}
          {todaySessions.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3 px-1">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-300">
                  Today's Sessions ({todaySessions.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {todaySessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    isActive={session.id === activeId}
                    onStatusChange={(status) => handleStatusChange(session, status)}
                    onViewGallery={() => setGallerySession(session)}
                    onOpenQR={() => setQrSession(session)}
                    onMakeActive={() => handleMakeActive(session)}
                    onEdit={() => handleStartEdit(session)}
                    onDelete={() => handleDeleteSession(session)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Older Sessions Group */}
          {olderSessions.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3 px-1">
                <Clock className="w-4 h-4 text-zinc-400" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                  Older Sessions ({olderSessions.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {olderSessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    isActive={session.id === activeId}
                    onStatusChange={(status) => handleStatusChange(session, status)}
                    onViewGallery={() => setGallerySession(session)}
                    onOpenQR={() => setQrSession(session)}
                    onMakeActive={() => handleMakeActive(session)}
                    onEdit={() => handleStartEdit(session)}
                    onDelete={() => handleDeleteSession(session)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------- */}
      {/* Gallery Modal */}
      {/* -------------------------------------------------- */}
      {gallerySession && (
        <CustomerPhotoGallery
          sessionId={gallerySession.id}
          customerName={gallerySession.customerName}
          isOpen={true}
          onClose={() => setGallerySession(null)}
          onPhotoDeleted={loadSessions}
        />
      )}

      {/* -------------------------------------------------- */}
      {/* WhatsApp QR Modal */}
      {/* -------------------------------------------------- */}
      {qrSession && (
        <WhatsAppQRModal
          session={qrSession}
          isOpen={true}
          onClose={() => setQrSession(null)}
        />
      )}

      {/* -------------------------------------------------- */}
      {/* Edit Session Modal */}
      {/* -------------------------------------------------- */}
      {editingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-scale-in">
          <div className="relative w-full max-w-sm bg-booth-surface border border-booth-border rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-booth-border/80 mb-4">
              <h3 className="text-sm font-bold text-white">Edit Customer Details</h3>
              <button
                type="button"
                onClick={() => setEditingSession(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="e.g. 08123456789"
                  className="w-full px-3 py-2 bg-booth-bg border border-booth-border rounded-xl text-xs text-white outline-none focus:border-pink-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSession(null)}
                  className="px-3 py-2 rounded-xl text-xs text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow transition-all"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// --------------------------------------------------------
// Session Card Sub-Component
// --------------------------------------------------------
interface SessionCardProps {
  session: CustomerSession;
  isActive: boolean;
  onStatusChange: (status: SessionStatus) => void;
  onViewGallery: () => void;
  onOpenQR: () => void;
  onMakeActive: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const SessionCard: React.FC<SessionCardProps> = ({
  session,
  isActive,
  onStatusChange,
  onViewGallery,
  onOpenQR,
  onMakeActive,
  onEdit,
  onDelete,
}) => {
  const timeStr = new Date(session.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`relative p-4 rounded-2xl border backdrop-blur-md transition-all ${
        isActive
          ? 'bg-booth-surface/95 border-pink-500/60 shadow-xl shadow-pink-500/10'
          : 'bg-booth-surface/80 border-booth-border/80 hover:border-zinc-700'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-base font-bold text-white tracking-tight">
              {session.customerName}
            </h4>
            {isActive && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 font-bold border border-pink-500/40">
                ACTIVE
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 mt-1 text-xs text-zinc-400">
            {session.whatsappNumber ? (
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-400" />
                <span>{session.whatsappNumber}</span>
              </span>
            ) : (
              <span className="italic text-zinc-500">No phone</span>
            )}
            <span>•</span>
            <span className="font-mono text-zinc-500">{timeStr}</span>
          </div>
        </div>

        {/* Status Dropdown */}
        <select
          value={session.status}
          onChange={(e) => onStatusChange(e.target.value as SessionStatus)}
          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border outline-none cursor-pointer transition-all ${
            session.status === 'completed'
              ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
              : session.status === 'sent'
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
          }`}
        >
          <option value="waiting" className="bg-zinc-900 text-amber-300">🟡 Waiting</option>
          <option value="sent" className="bg-zinc-900 text-emerald-300">🟢 Sent</option>
          <option value="completed" className="bg-zinc-900 text-blue-300">🔵 Completed</option>
        </select>
      </div>

      {/* Card Action Controls */}
      <div className="flex items-center justify-between pt-3 border-t border-booth-border/60">
        <div className="flex items-center gap-1.5">
          {/* Photos Button */}
          <button
            type="button"
            onClick={onViewGallery}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-booth-bg border border-booth-border text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors"
          >
            <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
            <span>{session.photoCount || 0} Photos</span>
          </button>

          {/* QR Button */}
          <button
            type="button"
            onClick={onOpenQR}
            title="Open WhatsApp QR Code"
            className="p-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" />
          </button>

          {/* Resume in Booth Button */}
          {!isActive && (
            <button
              type="button"
              onClick={onMakeActive}
              title="Resume session in Photo Booth"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/30 text-[11px] font-semibold text-pink-300 transition-colors"
            >
              <Play className="w-3 h-3" />
              <span>Resume</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            title="Edit customer name / phone"
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onDelete}
            title="Delete session and its photos"
            className="p-1.5 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
