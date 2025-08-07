'use client';

import { useEffect, useState } from 'react';
import '@/lib/aws-config'; // Ensure Amplify is configured

interface AmplifyProviderProps {
  children: React.ReactNode;
}

export function AmplifyProvider({ children }: AmplifyProviderProps) {
  const [isConfigured, setIsConfigured] = useState(false);

  useEffect(() => {
    // Check if Amplify is properly configured
    const hasRequiredEnvVars = 
      process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID && 
      process.env.NEXT_PUBLIC_COGNITO_USER_POOL_CLIENT_ID;

    if (hasRequiredEnvVars) {
      setIsConfigured(true);
    } else {
      console.warn('AWS Amplify environment variables not found. Authentication features will be limited.');
      setIsConfigured(true); // Still render children, but with limited functionality
    }
  }, []);

  if (!isConfigured) {
    return <div>Loading...</div>;
  }

  return <>{children}</>;
}