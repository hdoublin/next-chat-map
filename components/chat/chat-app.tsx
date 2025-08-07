'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { GoogleMap } from '@/components/map/google-map';
import { ChatList } from '@/components/chat/chat-list';
import { ChatWindow } from '@/components/chat/chat-window';
import { ProfileModal } from '@/components/profile/profile-modal';
import { ProfilePage } from '@/components/profile/profile-page';
import { LocationInput } from '@/components/location/location-input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { User, LogOut, MessageSquare, Users, Plus } from 'lucide-react';
import { getCoordinatesFromZipcode, getFallbackCoordinates, getZipcodeFromCoordinates } from '@/lib/geocoding';
import { getCurrentDbUser, getCurrentUserData } from '@/lib/auth-integration';
import type { user, channel } from '@prisma/client';
import { MapMarker } from '@/components/map/google-map';
import { apiClient } from '@/lib/api-client';

interface ChatAppState {
  currentUser: user | null;
  selectedChat: any | null; // for private chat, userObject
  userZipcode: string; // This will only be updated from user profile or getMe API
  activeZipcode: string; // This will be used for the current active zipcode for chat/map
  lastEnteredZipcode: string; // Add this to track the last entered zipcode
  nearbyChannels: any[];
  privateChats: any[]; // user list
  publicMessages: any[]; // Messages for current zipcode to display on map
  showProfile: boolean;
  mapCenter: { lat: number; lng: number };
  chatMarkers: MapMarker[];
}

// Update the component definition to accept initialZipcodes
export const ChatApp: React.FC<{ initialZipcodes?: string[] }> = ({ initialZipcodes }) => {
  const { user, token, isGuest, signOutUser } = useAuth();

  const [state, setState] = useState<ChatAppState>({
    currentUser: null,
    selectedChat: null,
    userZipcode: '',
    activeZipcode: '',
    lastEnteredZipcode: '', // Initialize the last entered zipcode
    nearbyChannels: [], // latestMessagesByUser For Map
    privateChats: [],
    publicMessages: [],
    showProfile: false,
    mapCenter: { lat: 40.7128, lng: -74.006 },
    chatMarkers: [],
  });

  useEffect(() => {
    initializeApp();
  }, [user, isGuest]);

  const initializeApp = async () => {
    // If initialZipcodes are provided, use them
    if (initialZipcodes && initialZipcodes.length > 0) {
      const firstZipcode = initialZipcodes[0];
      setState(prev => ({
        ...prev,
        activeZipcode: initialZipcodes.join('+'),
        lastEnteredZipcode: firstZipcode, // Set the first zipcode as the last entered one
      }));

      const coordinates = await getCoordinatesFromZipcode(firstZipcode);
      if (coordinates) {
        setState(prev => ({ ...prev, mapCenter: coordinates }));
      }

      await loadNearbyChannels(initialZipcodes);

      return;
    }

    // Original initialization logic
    if (isGuest) {
      await initializeLocation();
    } else if (user) {
      const dbUser = await getCurrentUserData(user.userId);
      if (dbUser) {
        let userList = [];
        if (dbUser.connected) {
          userList = await apiClient.get(`api/user?ids=${dbUser.connected}`);
          console.log('----- user loist ====', userList);
        }
        setState(prev => ({
          ...prev,
          currentUser: dbUser,
          privateChats: userList,
        }));

        // Use user's saved location if available, otherwise get current location
        if (dbUser.zip) {
          setState(prev => ({ ...prev, userZipcode: dbUser.zip! }));
          const coordinates = await getCoordinatesFromZipcode(dbUser.zip);
          if (coordinates) {
            setState(prev => ({ ...prev, mapCenter: coordinates }));
          }
          await loadNearbyChannels([dbUser.zip]);
        } else {
          // Check localStorage for saved zipcode similar to old project
          const savedZipcode = localStorage.getItem('zipcode');
          if (savedZipcode) {
            setState(prev => ({ ...prev, userZipcode: savedZipcode }));
            const coordinates = await getCoordinatesFromZipcode(savedZipcode);
            if (coordinates) {
              setState(prev => ({ ...prev, mapCenter: coordinates }));
            }
            await loadNearbyChannels([savedZipcode]);
          } else {
            await initializeLocation();
          }
        }
      }
    }
  };

  const initializeLocation = async () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setState(prev => ({
            ...prev,
            activeZipcode: '', // Clear activeZipcode
            mapCenter: { lat: latitude, lng: longitude },
          }));

          // Get real zipcode from coordinates
          const zipcode = await getZipcodeFromCoordinates(latitude, longitude);
          if (zipcode) {
            setState(prev => ({ ...prev, activeZipcode: zipcode })); // Only update activeZipcode
            await loadNearbyChannels([zipcode]);

            // Update user's location in database if logged in
            if (!isGuest && state.currentUser && !state.currentUser.zip) {
              try {
                await updateUserLocation(zipcode, { lat: latitude, lng: longitude });
              } catch (error) {
                console.error('Error updating user location:', error);
              }
            }
          } else {
            // Fallback to default location
            const defaultZip = '10001';
            setState(prev => ({ ...prev, activeZipcode: defaultZip }));
            await loadNearbyChannels([defaultZip]);

            // Before
            setState(prev => ({
              ...prev,
              activeZipcode: '10001',
              mapCenter: { lat: 40.7128, lng: -74.0060 },
            }));

            // After
            setState(prev => ({
              ...prev,
              activeZipcode: '',
              mapCenter: getFallbackCoordinates('10001')
            }));
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          // Fallback to default location when permission denied
          setState(prev => ({
            ...prev,
            activeZipcode: '10001', // Only update activeZipcode
            mapCenter: { lat: 40.7128, lng: -74.0060 }, // NYC
          }));
          loadNearbyChannels(['10001']);
        }
      );
    }
  };

  const updateUserLocation = async (zipcode: string, coordinates: { lat: number; lng: number }) => {
    if (!state.currentUser) return;

    try {

      const updatedUser = await apiClient.put(`/api/user/${state.currentUser.id}`, {
        zip: zipcode,
        position: coordinates,
      });
      setState(prev => ({ ...prev, currentUser: updatedUser }));
    } catch (error) {
      console.error('Error updating user location:', error);
    }
  };

  const loadNearbyChannels = async (zipcodes: string[]) => {
    try {
      const zipcodesParam = zipcodes.join(',');
      const data = await apiClient.get(`/api/channel?zipcodes=${zipcodesParam}`);

      setState(prev => ({
        ...prev,
        nearbyChannels: data.latestMessagesByUser || [],
        publicMessages: data.allMessages || [],
      }));

      // Generate markers for the map
      const markers = (data.latestMessagesByUser || []).map((msg: any) => ({
        id: msg.id.toString(),
        author: msg.author,
        position: {
          lat: msg.position?.lat || 40.7128,
          lng: msg.position?.lng || -74.006,
        },
        title: msg.author?.name || 'Unknown User',
        image: msg.image,
        avatar: msg.author?.avatar || null,
        lastMessage: msg.content || 'No messages',
        createdAt: msg.createdAt,
        // memberCount: channel._count?.channel_member || 0,
      }));
      setState(prev => ({ ...prev, chatMarkers: markers }));
    } catch (error) {
      console.error('Error loading nearby channels:', error);
    }
  };

  const handleZipcodeChange = async (newZipcode: string) => {
    if (!newZipcode.trim()) return;

    // Update the last entered zipcode
    setState(prev => ({ ...prev, lastEnteredZipcode: newZipcode }));

    // Get coordinates for the zipcode
    let coordinates = await getCoordinatesFromZipcode(newZipcode);

    // Fallback to approximate coordinates if API fails
    if (!coordinates) {
      coordinates = getFallbackCoordinates(newZipcode);
    }

    // Always update map position to the entered zipcode
    if (coordinates) {
      setState(prev => ({
        ...prev,
        mapCenter: coordinates,
      }));
    }

    // Store zipcode in localStorage
    localStorage.setItem('zipcode', newZipcode);

    // Check if this zipcode is already in the list
    const currentZipcodes = state.activeZipcode ? state.activeZipcode.split('+') : [];

    if (!currentZipcodes.includes(newZipcode)) {
      // Only add to URL if it's not already included
      const updatedZipcodes = [...currentZipcodes, newZipcode];
      const updatedZipcodesString = updatedZipcodes.join('+');

      setState(prev => ({
        ...prev,
        activeZipcode: updatedZipcodesString,
      }));

      // Update URL to reflect the concatenated zipcodes without page reload
      window.history.pushState({}, '', `/${updatedZipcodesString}`);

      // Update document title
      document.title = `Chat with your neighbors in ${updatedZipcodes.join('+')} | co-app`;

      // Load channels for all zipcodes
      await loadNearbyChannels(updatedZipcodes);
    } else {
      // If zipcode is already in the list, just reload the channels
      // This ensures we get fresh data when focusing on an existing zipcode
      await loadNearbyChannels(currentZipcodes);
    }
  };

  const handleChatSelect = (user: any) => {
    if (isGuest) {
      showGuestRestrictionToast();
      return;
    }
    setState(prev => ({ ...prev, selectedChat: user }));
  };

  const handleArchiveChat = (user: any) => {

  }

  const showGuestRestrictionToast = () => {
    // This would use a toast library in production
    if (window.confirm('You need to sign up to join chats. Would you like to sign up now?')) {
      signOutUser(); // This will reset guest mode and show login
    }
  };

  const handleMarkerClick = (markerId: string) => {
    const message = state.publicMessages.find(m => m.id.toString() === markerId);
    if (message) {
      // Show profile or handle message click
      console.log('Message clicked:', message);
      // You can implement profile modal or other actions here
    }
  };

  const handleCreateChat = (type: 'public' | 'private') => {
    // This would open a modal to create new chat
    console.log('Create new chat:', type);
    // Implementation would depend on UI requirements
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* STICKY HEADER - Always visible */}
      <header className="sticky top-0 z-20 bg-white shadow-sm border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold text-gray-900">Co-App</h1>
          {isGuest && (
            <Badge variant="outline" className="text-orange-600 border-orange-200">
              Guest Mode
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-4">
          <LocationInput
            value={state.lastEnteredZipcode || state.activeZipcode.split('+')[0]} // Show last entered zipcode or first active zipcode
            onChange={handleZipcodeChange}
            placeholder="Enter zipcode"
            disabled={false}
          />

          <div className="flex items-center gap-2">
            {!isGuest && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setState(prev => ({ ...prev, showProfile: true }))}
              >
                <User className="h-4 w-4" />
              </Button>
            )}

            <Button variant="ghost" size="sm" onClick={signOutUser}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT - Responsive layout */}
      <div className="flex-1 relative">
        {/* Mobile Layout */}
        <div className="md:hidden h-full">
          <ChatList
            privateChats={state.privateChats}
            allMessages={state.publicMessages}
            onChatSelect={handleChatSelect}
            onArchive={handleArchiveChat}
            isGuest={isGuest}
            userZipcode={state.activeZipcode}
            onCreateChat={handleCreateChat}
          />
        </div>

        {/* Desktop Layout */}
        <div className="hidden md:block h-full">
          <ResizablePanelGroup direction="horizontal" className="h-full">
            {/* Chat List Panel */}
            <ResizablePanel defaultSize={25} minSize={20} maxSize={40}>
              <ChatList
                privateChats={state.privateChats}
                allMessages={state.publicMessages}
                onChatSelect={handleChatSelect}
                onArchive={handleArchiveChat}
                isGuest={isGuest}
                userZipcode={state.activeZipcode}
                onCreateChat={handleCreateChat}
              />
            </ResizablePanel>

            <ResizableHandle withHandle />

            {/* Map Panel */}
            <ResizablePanel defaultSize={75}>
              <GoogleMap
                center={state.mapCenter}
                markers={state.chatMarkers}
                onMarkerClick={handleMarkerClick}
                zoom={12}
              />
            </ResizablePanel>

            {/* Chat Window Panel - Always at bottom when selected */}
            {state.selectedChat && (
              <>
                <ResizableHandle withHandle />
                <ResizablePanel defaultSize={25} minSize={20} maxSize={40}>
                  <ChatWindow
                    chat={state.selectedChat}
                    currentUser={state.currentUser}
                    isGuest={isGuest}
                    onClose={() => setState(prev => ({ ...prev, selectedChat: null }))}
                  />
                </ResizablePanel>
              </>
            )}
          </ResizablePanelGroup>
        </div>
      </div>

      {/* Profile Modal */}
      {/* {state.showProfile && (
        <ProfilePage
          user={state.currentUser}
          isOpen={state.showProfile}
          onClose={() => setState(prev => ({ ...prev, showProfile: false }))}
          enableEdit={true}
          onUpdate={(updatedUser) => {
            setState(prev => ({ ...prev, currentUser: updatedUser }));
            if (updatedUser.zip && updatedUser.zip !== state.userZipcode) {
              handleZipcodeChange(updatedUser.zip);
            }
          }}
        />
      )} */}
    </div>
  );
};