'use client';

import React, { Suspense } from 'react';
import { SettingsTemplate } from '@/components/templates/settings';

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div
          data-testid="settings-loading"
          className="min-h-screen bg-background text-foreground flex items-center justify-center p-6"
        >
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <SettingsTemplate />
    </Suspense>
  );
}
