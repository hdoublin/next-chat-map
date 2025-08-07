import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/context/auth-context';
import { AmplifyProvider } from '@/components/auth/amplify-provider';
import { GoogleTagManager, GoogleTagManagerNoScript } from '@/components/analytics/gtm';
import '@aws-amplify/ui-react/styles.css';
import '@/lib/aws-config';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Co-App - Nearby Chat Platform',
  description: 'Connect with people nearby and share experiences',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;

  return (
    <html lang="en">
      <head>
        {gtmId && <GoogleTagManager gtmId={gtmId} />}
      </head>
      <body className={inter.className}>
        {gtmId && <GoogleTagManagerNoScript gtmId={gtmId} />}
        <AmplifyProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </AmplifyProvider>
      </body>
    </html>
  );
}