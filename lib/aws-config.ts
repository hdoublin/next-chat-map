'use client';
import { Amplify } from 'aws-amplify';

// Check if we're in the browser and have the required environment variables
const isClient = typeof window !== 'undefined';
const hasRequiredEnvVars =
  process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID &&
  process.env.NEXT_PUBLIC_COGNITO_USER_POOL_CLIENT_ID;

if (isClient && hasRequiredEnvVars) {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID!,
        userPoolClientId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_CLIENT_ID!,
        signUpVerificationMethod: 'code' as const,
        loginWith: {
          email: true,
          username: false,
        },
        passwordFormat: {
          minLength: 8,
          requireLowercase: true,
          requireUppercase: true,
          requireNumbers: true,
          requireSpecialCharacters: true,
        },
      },
    },
    Storage: {
      S3: {
        bucket: process.env.NEXT_PUBLIC_S3_BUCKET_NAME!,
        region: process.env.NEXT_PUBLIC_AWS_REGION || 'us-east-1',
      },
    },
  });
} else if (isClient) {
  console.warn('AWS Amplify configuration skipped: Missing required environment variables');
  console.warn('Required: NEXT_PUBLIC_COGNITO_USER_POOL_ID, NEXT_PUBLIC_COGNITO_USER_POOL_CLIENT_ID');
}

export { Amplify };