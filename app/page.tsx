'use client';

import { useAuth } from '@/context/auth-context';
import { LoginForm } from '@/components/auth/login-form';
import { ChatApp } from '@/components/chat/chat-app';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Users, MapPin, Camera, Shield, Zap } from 'lucide-react';

export default function Home({ initialZipcodes }: { initialZipcodes?: string[] } = {}) {
  const { user, isGuest, signOutUser } = useAuth();

  if (!user && !isGuest) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Welcome to Co-App
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Connect with people nearby and share your experiences
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 items-center max-w-6xl mx-auto">
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Card className="text-center p-4">
                  <MessageCircle className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                  <h3 className="font-semibold">Real-time Chat</h3>
                  <p className="text-sm text-gray-600">Instant messaging</p>
                </Card>
                <Card className="text-center p-4">
                  <MapPin className="h-8 w-8 text-green-500 mx-auto mb-2" />
                  <h3 className="font-semibold">Location-based</h3>
                  <p className="text-sm text-gray-600">Find nearby users</p>
                </Card>
                <Card className="text-center p-4">
                  <Camera className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                  <h3 className="font-semibold">Photo Sharing</h3>
                  <p className="text-sm text-gray-600">Share moments</p>
                </Card>
                <Card className="text-center p-4">
                  <Shield className="h-8 w-8 text-red-500 mx-auto mb-2" />
                  <h3 className="font-semibold">Secure</h3>
                  <p className="text-sm text-gray-600">AWS-secured</p>
                </Card>
              </div>

              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Zap className="h-5 w-5 text-yellow-500" />
                  <h3 className="font-semibold">Guest Mode Available</h3>
                </div>
                <p className="text-gray-600 mb-4">
                  Try Co-App without creating an account! Guest mode gives you access to basic features.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">Browse public chats</Badge>
                  <Badge variant="secondary">View nearby activity</Badge>
                  <Badge variant="outline">Limited features</Badge>
                </div>
              </Card>
            </div>

            <div>
              <LoginForm />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <ChatApp initialZipcodes={initialZipcodes} />;
}