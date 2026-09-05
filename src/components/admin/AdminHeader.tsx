import React from 'react';
import { AdminStatus, type BoothStatus } from './AdminStatus';
import { ArrowLeft, Monitor } from 'lucide-react';

interface AdminHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  backHref?: string;
  status?: BoothStatus;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  title = 'FOTOKU ADMIN',
  subtitle = 'Operator Console',
  showBack = false,
  backHref = '/admin',
  status = 'ready',
}) => {
  return (
    <header className="w-full flex items-center justify-between py-4 px-4 sm:px-6 bg-booth-surface/90 border-b border-booth-border/80 sticky top-0 z-30 backdrop-blur-md">
      <div className="flex items-center gap-3">
        {showBack && (
          <a
            href={backHref}
            className="p-2 -ml-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </a>
        )}

        <div>
          <h1 className="text-base sm:text-lg font-display font-bold text-white tracking-tight leading-none">
            {title}
          </h1>
          <p className="text-[11px] text-zinc-400 mt-0.5">{subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <AdminStatus status={status} />

        <a
          href="/booth"
          title="Switch to customer booth view"
          className="p-2 rounded-xl bg-pink-500/10 text-pink-400 hover:bg-pink-500/20 border border-pink-500/30 transition-all text-xs flex items-center gap-1.5 font-semibold"
        >
          <Monitor className="w-4 h-4" />
          <span className="hidden sm:inline">Booth View</span>
        </a>
      </div>
    </header>
  );
};
