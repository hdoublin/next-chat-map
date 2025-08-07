'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { getCurrentUser, signOut, AuthUser, fetchAuthSession } from 'aws-amplify/auth';
import { AuthContextType } from '@/types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState('');

  useEffect(() => {
    checkAuthState();
  }, []);

  const getAccessToken = async () => {
    let session = await fetchAuthSession();

    const expiredIdToken = new Date().getTime() / 1000 > (session.tokens?.accessToken.payload.exp || 0);
    if (expiredIdToken) {
      session = await fetchAuthSession({ forceRefresh: true });
    }
    if (session?.tokens) {
      setToken(session.tokens.accessToken.toString());
      return session.tokens.accessToken.toString();
    }
    return "";
  };

  const checkAuthState = async () => {
    try {
      const currentUser = await getCurrentUser();
      await getAccessToken();
      setUser(currentUser);
      setIsGuest(false);
    } catch (error) {
      setUser(null);
      // Check if user prefers guest mode
      const guestMode = localStorage.getItem('guestMode') === 'true';
      setIsGuest(guestMode);
    } finally {
      setIsLoading(false);
    }
  };

  const signOutUser = async () => {
    try {
      await signOut();
      setUser(null);
      setIsGuest(false);
      localStorage.removeItem('guestMode');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const setGuestMode = (guest: boolean) => {
    setIsGuest(guest);
    if (guest) {
      localStorage.setItem('guestMode', 'true');
    } else {
      localStorage.removeItem('guestMode');
    }
  };

  return (
    <AuthContext.Provider value={{ user, isGuest, token, isLoading, signOutUser, setGuestMode, getAccessToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};