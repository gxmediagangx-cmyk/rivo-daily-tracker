'use client';

import React, { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        {isIOS ? (
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>Install App</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <h3
              id="pwa-install-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {isIOS ? 'Install Ruvo on iPhone or iPad' : 'Install Ruvo on Your Device'}
            </h3>
            {isIOS ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                1. Tap the <strong>Share</strong> button in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> for offline access.
              </p>
            ) : isAndroid ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                1. Tap the <strong>⋮ menu</strong> at the top-right of Chrome.
                <br />
                2. Tap <strong>Add to Home screen</strong> or <strong>Install app</strong> to add Ruvo with its icon.
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Click the <strong>Install</strong> icon in your browser&apos;s address bar, or open the browser menu and select <strong>Install Ruvo</strong> / <strong>Add to Home screen</strong>.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-lg bg-emerald-700 dark:bg-emerald-600 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-800 border border-slate-700 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Changes saved locally and queued to sync</span>
    </div>
  );
}
