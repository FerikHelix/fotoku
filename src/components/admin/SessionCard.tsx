import React from 'react';
import type { CustomerSession } from '../../lib/storage/sessions';
import { ChevronRight, Phone, Clock, Image as ImageIcon } from 'lucide-react';

interface SessionCardProps {
  session: CustomerSession;
  isActive?: boolean;
}

export const SessionCard: React.FC<SessionCardProps> = ({ session, isActive = false }) => {
  const timeStr = new Date(session.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const statusConfig: Record<string, { badge: string; text: string }> = {
    taking_photos: { badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40', text: 'Photos' },
    waiting: { badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40', text: 'Waiting' },
    sent: { badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', text: 'Sent' },
    completed: { badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40', text: 'Completed' },
  };

  const status = statusConfig[session.status] || statusConfig.waiting;

  return (
    <a
      href={`/admin/sessions/view?id=${session.id}`}
      className={`block p-4 rounded-2xl border transition-all duration-150 active:scale-[0.99] ${
        isActive
          ? 'bg-booth-surface/95 border-pink-500/50 shadow-md shadow-pink-500/10'
          : 'bg-booth-surface/80 border-booth-border/80 hover:border-zinc-700 hover:bg-booth-surface'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-black text-emerald-400">
              {session.code || 'FK-LIVE'}
            </span>
            <span className="text-zinc-600">•</span>
            <h4 className="text-sm font-bold text-white truncate">
              {session.customerName}
            </h4>
            {isActive && (
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-md bg-pink-500/20 text-pink-300 font-bold border border-pink-500/30">
                ACTIVE
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span className="flex items-center gap-1 font-mono text-zinc-300">
              <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
              <span>{session.photoCount || 0} photos</span>
            </span>

            <span>•</span>

            <span className="flex items-center gap-1 font-mono text-zinc-500">
              <Clock className="w-3 h-3" />
              <span>{timeStr}</span>
            </span>

            {session.whatsappNumber && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1 text-emerald-400 truncate max-w-[110px]">
                  <Phone className="w-3 h-3 shrink-0" />
                  <span className="truncate">{session.whatsappNumber}</span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right Status Pill & Arrow */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${status.badge}`}
          >
            {status.text}
          </span>
          <ChevronRight className="w-4 h-4 text-zinc-500" />
        </div>
      </div>
    </a>
  );
};
