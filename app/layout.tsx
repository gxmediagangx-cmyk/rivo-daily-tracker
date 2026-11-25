import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#090D16',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Ruvo — Daily Study, Prayers & Progress Tracker',
  description:
    'Offline-first daily tracker for study goals, the five Muslim prayers, physical activity, daily review videos, and long-term progress graphs with cloud sync.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Ruvo',
  },
  icons: {
    icon: [
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/pwa-192x192.png',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Ruvo — Daily Study, Prayers & Progress Tracker',
    description:
      'Offline-first daily tracker for study goals, the five Muslim prayers, physical activity, daily review videos, and long-term progress graphs with cloud sync.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ruvo — Daily Study, Prayers & Progress Tracker',
    description:
      'Offline-first daily tracker for study goals, the five Muslim prayers, physical activity, daily review videos, and long-term progress graphs with cloud sync.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
        />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){window.__pwa_prompt=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__pwa_prompt=e;window.dispatchEvent(new CustomEvent('pwa-prompt-available'));});window.addEventListener('appinstalled',function(){window.__pwa_prompt=null;window.dispatchEvent(new Event('pwa-installed'));});})();`,
          }}
        />
      </head>
      <body
        className="min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#090D16] dark:text-slate-100 selection:bg-emerald-100 selection:text-emerald-950 dark:selection:bg-emerald-900 dark:selection:text-emerald-100"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
