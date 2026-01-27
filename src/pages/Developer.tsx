import React from 'react';
import DeveloperPortal from '@/components/developer/DeveloperPortal';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import NotificationSystem from '@/components/notifications/NotificationSystem';

const DeveloperPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header notificationCenter={<NotificationSystem />} />
      <main className="flex-grow">
        <DeveloperPortal />
      </main>
      <Footer />
    </div>
  );
};

export default DeveloperPage;
