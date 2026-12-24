import { Prompt } from 'next/font/google';
import './globals.css';
import type { ReactNode } from 'react';

const prompt = Prompt({
  subsets: ['latin', 'thai'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-prompt',
});

export const metadata = {
  title: 'BINGO LIVE | Admin',
  description: 'Manage BINGO LIVE events.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className={prompt.variable}>{children}</body>
    </html>
  );
}
