export interface AuthContextType {
    user: any;
    isGuest: boolean;
    isLoading: boolean;
    token: string;
    signOutUser: () => Promise<void>;
    setGuestMode: (isGuest: boolean) => void;
    getAccessToken: () => Promise<string>;
}

export interface CognitoUser {
    username: string;
    email: string;
    // Add other Cognito user properties
}

export type AuthMode = 'signin' | 'signup' | 'verify' | 'reset' | 'confirm-reset';