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
          <footer className="mt-16 border-t border-white/[0.06] py-8 text-center">
            <p className="text-xs tracking-[0.2em] text-slate-500 uppercase">
              Hold longer. Play harder. Never flip.
            </p>
            <a
              href="https://opensea.io/assets/robinhood/0x9477487181c2cb91aaf120ad2e332cd75a99a5e4"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-sky-400/30 bg-sky-400/10 px-4 py-2 text-xs font-medium tracking-wider text-sky-300 transition hover:border-sky-400/60 hover:bg-sky-400/20 hover:text-white"
            >
              Buy on OpenSea
            </a>
          </footer>
        </HolderProvider>
      </body>
    </html>
  );
}
