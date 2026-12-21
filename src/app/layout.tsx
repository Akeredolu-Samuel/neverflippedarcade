import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { HolderProvider } from '@/components/HolderProvider';
import { HolderHeader } from '@/components/HolderHeader';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'NEVERFLIPPED — Holder Arcade',
  description:
    'Exclusive arcade experience for holders of the 1,500 NeverFlipped NFT collection. Hold longer. Play harder. Never flip.',
  icons: {
    icon: '/neverflipped.avif',
    shortcut: '/neverflipped.avif',
    apple: '/neverflipped.avif',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#04070f] font-sans text-slate-100 antialiased">
        <HolderProvider>
          <HolderHeader />
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            {children}
          </main>
          <footer className="mt-16 border-t border-white/[0.06] py-8 text-center text-xs tracking-[0.2em] text-slate-500 uppercase">
            Hold longer. Play harder. Never flip.
          </footer>
        </HolderProvider>
      </body>
    </html>
  );
}
