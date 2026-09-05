import React from 'react';

export type BoothStatus = 'ready' | 'busy' | 'offline';

interface AdminStatusProps {
  status: BoothStatus;
}

export const AdminStatus: React.FC<AdminStatusProps> = ({ status }) => {
  const configs = {
    ready: {
      color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      dot: 'bg-emerald-400 animate-pulse',
      label: 'BOOTH READY',
    },
    busy: {
      color: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      dot: 'bg-amber-400 animate-ping',
      label: 'BOOTH BUSY',
    },
    offline: {
      color: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      dot: 'bg-rose-500',
      label: 'OFFLINE',
    },
  };

  const current = configs[status];

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border shadow-sm ${current.color}`}
    >
      <span className={`w-2 h-2 rounded-full ${current.dot}`} />
      <span>{current.label}</span>
    </div>
  );
};
