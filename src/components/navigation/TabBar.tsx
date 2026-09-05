import React from 'react';
import { Camera, Users, Settings, UserPlus, Sparkles } from 'lucide-react';
import type { CustomerSession } from '../../lib/storage/sessions';

export type ActiveTab = 'booth' | 'sessions' | 'settings';

interface TabBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  activeSession: CustomerSession | null;
  onOpenNewCustomerModal: () => void;
}

export const TabBar: React.FC<TabBarProps> = ({
  activeTab,
  onTabChange,
  activeSession,
  onOpenNewCustomerModal,
}) => {
  return (
    <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 mb-6 bg-booth-surface/90 border border-booth-border/80 p-2 rounded-2xl backdrop-blur-md shadow-xl">
      {/* Tab Buttons */}
      <div className="flex items-center gap-1.5 w-full sm:w-auto p-1 bg-booth-bg/70 rounded-xl border border-booth-border/50">
        <button
          type="button"
          onClick={() => onTabChange('booth')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'booth'
              ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>PHOTO BOOTH</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('sessions')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'sessions'
              ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>SESSIONS</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('settings')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'settings'
              ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>SETTINGS</span>
        </button>
      </div>

      {/* Active Customer Indicator & New Customer Trigger */}
      <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
        {activeSession ? (
          <div
            onClick={() => onTabChange('booth')}
            className="cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-xl bg-pink-500/10 border border-pink-500/30 text-xs text-pink-300 hover:bg-pink-500/20 transition-all"
            title="Click to switch to active Photo Booth session"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-white truncate max-w-[120px]">
              {activeSession.customerName}
            </span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-pink-500/30 text-pink-200 font-mono">
              {activeSession.photoCount || 0} 📸
            </span>
          </div>
        ) : (
          <span className="text-xs text-zinc-500 hidden md:inline-block">
            No active session
          </span>
        )}

        {/* Prominent [ + NEW CUSTOMER ] button */}
        <button
          type="button"
          onClick={onOpenNewCustomerModal}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs font-bold shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ NEW CUSTOMER</span>
        </button>
      </div>
    </div>
  );
};
