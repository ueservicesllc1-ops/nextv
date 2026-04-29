import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NextTV',
  description: 'Catalogo privado estilo streaming familiar'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='es'>
      <body className='min-h-screen bg-zinc-950 text-zinc-100'>{children}</body>
    </html>
  );
}

