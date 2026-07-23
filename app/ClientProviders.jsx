'use client';

import { LanguageProvider } from '@/i18n/LanguageContext';
import ResetSwCache from '@/components/dom/ResetSwCache';
import { FullscreenToggle } from '@/components/dom/FullscreenToggle';
import { Layout } from '@/components/dom/Layout';

export default function ClientProviders({ children }) {
  return (
    <LanguageProvider>
      <ResetSwCache />
      <Layout>{children}</Layout>
      <FullscreenToggle />
    </LanguageProvider>
  );
}
