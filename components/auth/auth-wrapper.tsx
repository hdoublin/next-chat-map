'use client';

import React from 'react';
import { useAuth } from '@/context/auth-context';
import { Authenticator } from '@aws-amplify/ui-react';
import { Loader2 } from 'lucide-react';

interface AuthWrapperProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export const AuthWrapper: React.FC<AuthWrapperProps> = ({ children, requireAuth = false }) => {
  const { user, isGuest, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (requireAuth && !user && !isGuest) {
    return (
      <Authenticator>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">Authentication Required</h2>
            <p className="text-gray-600">Please sign in to access this feature.</p>
          </div>
        </div>
      </Authenticator>
    );
  }

  return <>{children}</>;
};