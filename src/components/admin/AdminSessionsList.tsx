import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  getAllSessions,
  getActiveSessionId,
  createSession,
  type CustomerSession,
} from '../../lib/storage/sessions';
import { SessionCard } from './SessionCard';
import { NewCustomerModal } from '../session/NewCustomerModal';
import { Search, UserPlus, Users } from 'lucide-react';

export const AdminSessionsList: React.FC = () => {
  const [sessions, setSessions] = useState<CustomerSession[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [isNewCustomerOpen, setIsNewCustomerOpen] = useState(false);

  const activeId = getActiveSessionId();

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      let data = await getAllSessions();
      if (data.length === 0) {
        try {
          const res = await fetch('/api/sessions');
          if (res.ok) {
            const json = await res.json();
            if (json.sessions && json.sessions.length > 0) {
              data = json.sessions;
            }
          }
        } catch {}
      }
      setSessions(data);
    } catch (err) {
      console.error('[AdminSessionsList] Failed to load sessions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleCreateCustomer = async (name: string, phone?: string) => {
    try {
      await createSession(name, phone);
      await loadSessions();
    } catch (err) {
      console.error('[AdminSessionsList] Create session error:', err);
    }
  };

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      const q = searchQuery.toLowerCase();
      const matchQuery =
        s.customerName.toLowerCase().includes(q) ||
        (s.code && s.code.toLowerCase().includes(q)) ||
        (s.whatsappNumber && s.whatsappNumber.includes(searchQuery));
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchQuery && matchStatus;
    });
  }, [sessions, searchQuery, statusFilter]);

  return (
    <div className="w-full max-w-md mx-auto pb-24 px-4 pt-4 space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-1.5">
            <Users className="w-4 h-4 text-pink-400" />
            <span>Customer History</span>
          </h2>
          <p className="text-[11px] text-zinc-400">{sessions.length} total sessions recorded</p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewCustomerOpen(true)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold shadow active:scale-95 transition-all"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>New</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search by name or WhatsApp..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-booth-surface border border-booth-border rounded-2xl text-xs text-white placeholder-zinc-500 outline-none focus:border-pink-500 transition-colors"
        />
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-1 p-1 bg-booth-surface rounded-xl border border-booth-border">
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

      {/* List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-zinc-500 animate-pulse">
          Loading sessions...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 rounded-3xl bg-booth-surface/60 border border-booth-border text-center text-xs text-zinc-500">
          No matching sessions found.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              isActive={session.id === activeId}
            />
          ))}
        </div>
      )}

      {/* New Customer Modal */}
      <NewCustomerModal
        isOpen={isNewCustomerOpen}
        onClose={() => setIsNewCustomerOpen(false)}
        onSubmit={handleCreateCustomer}
      />
    </div>
  );
};
