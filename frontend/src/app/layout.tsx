import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'OpsDesk — Complaint & Operations Management',
  description: 'Enterprise-grade realtime complaint and operations management platform with role-based access, SLA monitoring, and live analytics.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-950 text-slate-100 min-h-screen`}>
        <AuthProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#1e293b',
                color: '#f1f5f9',
                border: '1px solid #334155',
                borderRadius: '12px',
              },
              success: { iconTheme: { primary: '#22d3ee', secondary: '#0f172a' } },
              error: { iconTheme: { primary: '#f43f5e', secondary: '#0f172a' } },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
