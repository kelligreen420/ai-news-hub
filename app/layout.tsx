// app/layout.tsx

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Providers } from './providers';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'AI News Hub - Your Daily AI Intelligence',
  description: 'Stay updated with the latest AI news, research papers, and industry developments. Powered by RAG and automated daily podcasts.',
  keywords: ['AI', 'artificial intelligence', 'machine learning', 'news', 'research', 'technology'],
  openGraph: {
    title: 'AI News Hub',
    description: 'Your daily source for AI news and insights',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
