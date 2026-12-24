import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'BINGO LIVE | Admin',
  description: 'Manage BINGO LIVE events.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
