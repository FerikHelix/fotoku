import type { CustomerSession, SessionStatus } from '../../lib/storage/sessions';
import { User, Phone, Image as ImageIcon, QrCode, LogOut } from 'lucide-react';

interface ActiveSessionBannerProps {
  session: CustomerSession;
  onStatusChange: (status: SessionStatus) => void;
  onOpenQRModal: () => void;
  onOpenGallery: () => void;
  onEndSession: () => void;
}

export const ActiveSessionBanner: React.FC<ActiveSessionBannerProps> = ({
  session,
  onStatusChange,
  onOpenQRModal,
  onOpenGallery,
  onEndSession,
}) => {
  return (
    <div className="w-full bg-gradient-to-r from-pink-950/40 via-booth-surface to-purple-950/40 border border-pink-500/40 rounded-3xl p-4 md:p-5 shadow-2xl backdrop-blur-md mb-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Left: Customer Info */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/30">
            <User className="w-6 h-6" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 font-bold border border-pink-500/30 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ACTIVE SESSION
              </span>

              {/* Status Selector Dropdown */}
              <select
                value={session.status}
                onChange={(e) => onStatusChange(e.target.value as SessionStatus)}
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border outline-none cursor-pointer transition-all ${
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

            <h2 className="text-xl font-display font-bold text-white tracking-tight mt-0.5">
              {session.customerName}
            </h2>

            {session.whatsappNumber ? (
              <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3 text-emerald-400" />
                <span>{session.whatsappNumber}</span>
              </p>
            ) : (
              <p className="text-xs text-zinc-500 italic mt-0.5">No WhatsApp number provided</p>
            )}
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-start md:justify-end">
          {/* Gallery Button */}
          <button
            type="button"
            onClick={onOpenGallery}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-booth-bg/90 hover:bg-zinc-800 border border-booth-border text-xs font-semibold text-zinc-200 transition-all shadow"
          >
            <ImageIcon className="w-4 h-4 text-pink-400" />
            <span>Photos</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-md bg-pink-500/20 text-pink-300 font-mono text-[11px]">
              {session.photoCount || 0}
            </span>
          </button>

          {/* WhatsApp QR Modal Button */}
          <button
            type="button"
            onClick={onOpenQRModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs font-semibold text-emerald-300 transition-all shadow"
          >
            <QrCode className="w-4 h-4 text-emerald-400" />
            <span>WhatsApp QR</span>
          </button>

          {/* End Session Button */}
          <button
            type="button"
            onClick={onEndSession}
            title="End current customer session"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 transition-all active:scale-95 shadow"
          >
            <LogOut className="w-4 h-4" />
            <span>END SESSION</span>
          </button>
        </div>
      </div>
    </div>
  );
};
