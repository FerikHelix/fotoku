import React, { useState, useEffect, useCallback } from 'react';
import { TabBar, type ActiveTab } from './navigation/TabBar';
import { PhotoBooth } from './PhotoBooth';
import { SessionsView } from './views/SessionsView';
import { SettingsView } from './views/SettingsView';
import { NewCustomerModal } from './session/NewCustomerModal';
import { WhatsAppQRModal } from './session/WhatsAppQRModal';
import { CustomerPhotoGallery } from './gallery/CustomerPhotoGallery';
import {
  getActiveSession,
  createSession,
  type CustomerSession,
} from '../lib/storage/sessions';

export const OperatorConsole: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('booth');
  const [activeSession, setActiveSession] = useState<CustomerSession | null>(null);

  // Global modal states
  const [isNewCustomerOpen, setIsNewCustomerOpen] = useState<boolean>(false);
  const [isQROpen, setIsQROpen] = useState<boolean>(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);

  // Refresh active session from IndexedDB
  const refreshActiveSession = useCallback(async () => {
    try {
      const current = await getActiveSession();
      setActiveSession(current);
    } catch (err) {
      console.error('[OperatorConsole] Failed to load active session:', err);
    }
  }, []);

  useEffect(() => {
    refreshActiveSession();
  }, [refreshActiveSession]);

  const handleCreateCustomer = async (name: string, phone?: string) => {
    try {
      const session = await createSession(name, phone);
      setActiveSession(session);
      setActiveTab('booth'); // Switch immediately to booth to shoot
    } catch (err) {
      console.error('[OperatorConsole] Failed to create session:', err);
    }
  };

  const handleSelectActiveFromSessions = (session: CustomerSession) => {
    setActiveSession(session);
    setActiveTab('booth');
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* 1. Main Navigation Tab Bar */}
      <TabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeSession={activeSession}
        onOpenNewCustomerModal={() => setIsNewCustomerOpen(true)}
      />

      {/* 2. Active Tab View */}
      <div className="w-full">
        {activeTab === 'booth' && (
          <PhotoBooth
            activeSession={activeSession}
            onActiveSessionUpdated={setActiveSession}
            onOpenNewCustomerModal={() => setIsNewCustomerOpen(true)}
            onOpenQRModal={() => setIsQROpen(true)}
            onOpenGallery={() => setIsGalleryOpen(true)}
          />
        )}

        {activeTab === 'sessions' && (
          <SessionsView
            onSelectActiveSession={handleSelectActiveFromSessions}
            onOpenNewCustomerModal={() => setIsNewCustomerOpen(true)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView onDataChanged={refreshActiveSession} />
        )}
      </div>

      {/* -------------------------------------------------- */}
      {/* 3. Global Modals */}
      {/* -------------------------------------------------- */}
      {/* New Customer Modal */}
      <NewCustomerModal
        isOpen={isNewCustomerOpen}
        onClose={() => setIsNewCustomerOpen(false)}
        onSubmit={handleCreateCustomer}
      />

      {/* WhatsApp QR Modal */}
      {isQROpen && activeSession && (
        <WhatsAppQRModal
          session={activeSession}
          isOpen={true}
          onClose={() => setIsQROpen(false)}
        />
      )}

      {/* Photo Gallery Modal */}
      {isGalleryOpen && activeSession && (
        <CustomerPhotoGallery
          sessionId={activeSession.id}
          customerName={activeSession.customerName}
          isOpen={true}
          onClose={() => setIsGalleryOpen(false)}
          onPhotoDeleted={refreshActiveSession}
        />
      )}
    </div>
  );
};
