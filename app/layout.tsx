import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Calvary Run',
  description: 'Punch card attendance for weekly runs',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <div className="max-w-4xl mx-auto p-6">{children}</div>
      </body>
    </html>
  );
}
