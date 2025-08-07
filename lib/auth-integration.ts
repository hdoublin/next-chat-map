import { getCurrentUser } from 'aws-amplify/auth';
import type { user } from '@prisma/client';

export interface CognitoUser {
  username: string;
  attributes: {
    email?: string;
    given_name?: string;
    family_name?: string;
    [key: string]: any;
  };
}

// Helper function to make API calls
const apiCall = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API call failed: ${response.statusText}`);
  }

  return response.json();
};

export const syncUserWithDatabase = async (): Promise<user | null> => {
  try {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') {
      console.warn('syncUserWithDatabase called on server side, skipping');
      return null;
    }

    // Check if required environment variables are present
    if (!process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || !process.env.NEXT_PUBLIC_COGNITO_USER_POOL_CLIENT_ID) {
      console.warn('AWS Cognito environment variables not configured');
      return null;
    }

    const cognitoUser = await getCurrentUser();
    if (!cognitoUser) {
      return null;
    }

    // Check if user exists in database
    let dbUser: user | null = null;
    try {
      dbUser = await apiCall(`/api/user/${cognitoUser.username}`);
    } catch (error) {
      // User doesn't exist, we'll create them
      console.log('User not found in database, will create new user');
    }

    if (!dbUser) {
      // Create new user in database
      dbUser = await apiCall('/api/user/create', {
        method: 'POST',
        body: JSON.stringify({
          username: cognitoUser.username,
          email: cognitoUser.signInDetails?.loginId || undefined,
          firstname: cognitoUser.signInDetails?.loginId?.split('@')[0] || cognitoUser.username,
          // You can add more fields based on Cognito attributes
        }),
      });
    } else {
      // Update existing user if needed
      const updateData: Partial<user> = {};

      if (cognitoUser.signInDetails?.loginId && dbUser.email !== cognitoUser.signInDetails.loginId) {
        updateData.email = cognitoUser.signInDetails.loginId;
      }

      if (Object.keys(updateData).length > 0) {
        dbUser = await apiCall('/api/me', {
          method: 'PUT',
          body: JSON.stringify(updateData),
        });
      }
    }

    return dbUser;
  } catch (error) {
    console.error('Error syncing user with database:', error);

    // If it's an Amplify configuration error, provide helpful guidance
    if (error instanceof Error && error.message.includes('Amplify has not been configured')) {
      console.error('AWS Amplify is not properly configured. Please check your environment variables:');
      console.error('- NEXT_PUBLIC_COGNITO_USER_POOL_ID');
      console.error('- NEXT_PUBLIC_COGNITO_USER_POOL_CLIENT_ID');
      console.error('- NEXT_PUBLIC_AWS_REGION');
    }

    return null;
  }
};

export const getCurrentDbUser = async (): Promise<user | null> => {
  return await syncUserWithDatabase();
};

export const getCurrentUserData = async (userId: string): Promise<user | null> => {
  try {
    let dbUser: user | null = null;
    try {
      dbUser = await apiCall(`/api/user/${userId}`);
    } catch (error) {
      console.log('User not found:', error);
      return null;
    }
    return dbUser;
  } catch (error) {
    console.error('Error getting user with database:', error);
    return null;
  }
};