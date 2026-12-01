import type { Metadata } from 'next';
import '@fontsource/geist/400.css';
import '@fontsource/geist/500.css';
import '@fontsource/geist/600.css';
import '@fontsource/geist/700.css';
import '@fontsource/geist-mono/400.css';
import '@fontsource/geist-mono/500.css';
import '@/styles/tokens.css';
import '@/styles/global.css';

export const metadata: Metadata = {
  title: 'Reposcope — Understand Any Codebase',
  description:
    'An open-source AI-powered platform to explore, visualize, and understand any GitHub repository.',
  applicationName: 'Reposcope',
  keywords: ['GitHub', 'Codebase Explorer', 'Architecture Graph', 'AI Developer Tools', 'Next.js'],
  openGraph: {
    title: 'Reposcope — Understand Any Codebase',
    description:
      'Explore file trees, visualize module dependency graphs, and query any GitHub repository with AI.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Reposcope — Understand Any Codebase',
    description:
      'An open-source AI-powered platform to explore, visualize, and understand any GitHub repository.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="https://media.base44.com/files/public/marketing-site-assets/fonts/dazzed/dazzed-semibold.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="https://media.base44.com/files/public/marketing-site-assets/fonts/dazzed/dazzed-medium.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
