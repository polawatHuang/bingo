import { Prompt } from 'next/font/google';
import './globals.css';
import type { ReactNode } from 'react';
import { ToastProvider } from './toast-provider';

const prompt = Prompt({
  subsets: ['latin', 'thai'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-prompt',
});

export const metadata = {
  title: 'BINGODEE | Bingo for every event',
  description: 'Create and play live Bingo games with BINGODEE.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className={prompt.variable}>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
