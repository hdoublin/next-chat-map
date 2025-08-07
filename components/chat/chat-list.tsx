'use client';

import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageCircle, Users, MapPin, ChevronDown, Cross, ChevronRight, Search, Plus, Lock, Globe, Image as ImageIcon, X, ArchiveIcon } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Image from 'next/image';

interface ChatListProps {
  privateChats?: any[];
  allMessages?: any[]; // Add this prop
  onChatSelect: (user: any) => void;
  onArchive: (user: any) => void;
  isGuest: boolean;
  userZipcode: string;
  onCreateChat?: (type: 'public' | 'private') => void;
}

export const ChatList: React.FC<ChatListProps> = ({
  privateChats = [],
  allMessages = [], // Add this with default value
  onChatSelect,
  onArchive,
  isGuest,
  userZipcode,
  onCreateChat,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('public');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedChat, setSelectedChat] = useState<any>(null);

  // console.log('---- private caht ---', privateChats);
  // Filter public messages/channels based on search term
  const filteredPublicMessages = allMessages.filter(message =>
    message.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.author?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.author?.firstname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.zipcode?.includes(searchTerm)
  );

  const filteredPrivateChats = privateChats.filter(chat => {
    return chat?.firstname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chat?.lastname?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const getLastMessageTime = (item: any) => {
    // For messages, use created_date directly
    if (item.createdAt) {
      return formatDistanceToNow(new Date(item.createdAt), { addSuffix: true });
    }
    // For channels, check if they have messages
    if (item.messages && item.messages.length > 0) {
      return formatDistanceToNow(new Date(item.messages[0].created_date), { addSuffix: true });
    }
    return 'No messages';
  };

  const getChannelDistance = (channelZip: string) => {
    // Mock distance calculation - in production, use proper geolocation
    if (!userZipcode) return null;
    const distance = Math.abs(parseInt(channelZip) - parseInt(userZipcode)) / 1000;
    return distance < 10 ? `${distance.toFixed(1)} km` : `${Math.floor(distance)} km`;
  };

  const getPrivateChatName = (chat: any, currentUserId: number) => {
    return chat ? `${chat.firstname} ${chat.lastname}`.trim() : 'Unknown User';
  };

  const getUserAvatar = (user: any) => {
    return user?.avatar || `/assets/avatar-${(user?.id % 11) + 1}.png`;
  };

  const getUserInitials = (user: any) => {
    const firstName = user?.firstname || user?.username || 'A';
    const lastName = user?.lastname || '';
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const isImageUrl = (url: string) => {
    if (!url) return false;
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
    const lowerUrl = url.toLowerCase();
    return imageExtensions.some(ext => lowerUrl.includes(ext)) || lowerUrl.includes('image');
  };

  const handleImageClick = (e: React.MouseEvent, imageUrl: string) => {
    e.stopPropagation(); // Prevent card click
    setImagePreview(imageUrl);
  };

  const renderMessageContent = (message: any) => {
    const content = message.content || '';
    const imageUrl = message.image;

    if (imageUrl && isImageUrl(imageUrl)) {
      return (
        <div className="space-y-1">
          {content && (
            <p className="text-sm text-gray-600 line-clamp-2">
              {content}
            </p>
          )}
          <div
            className="relative cursor-pointer group h-[200px] w-full overflow-hidden rounded-lg"
            onClick={(e) => handleImageClick(e, imageUrl)}
          >
            <Image
              src={message.image}
              alt="Message Image"
              fill
              style={{ objectFit: 'cover' }}
              className="rounded-lg"
            />
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 rounded-md flex items-center justify-center transition-all">
              <ImageIcon className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div>
        {message?.zip && <div className="row"><p>{message?.zip}</p></div>}
        <p className="text-sm text-gray-600 line-clamp-2">
          {content}
        </p>
      </div>
    );
  };

  // Render message item for public messages
  const renderMessageItem = (message: any) => (
    <Card
      key={message.id}
      className={`cursor-pointer transition-all hover:shadow-md min-w-[320px] hover:bg-gray-50`}
      onClick={() => onChatSelect(message)}
    >
      <CardContent className="p-1">
        <div className="flex items-start gap-3">
          <Avatar className="h-10 w-10 flex-shrink-0">
            <AvatarImage
              src={getUserAvatar(message.author)}
              alt={message.author?.firstname || message.author?.name || 'User'}
            />
            <AvatarFallback className="bg-blue-100 text-blue-600">
              {getUserInitials(message.author)}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-gray-900 truncate">
                  {message.author?.name || 'Anonymous'}
                </h3>
              </div>
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <span className="text-xs text-gray-500">
                  {getLastMessageTime(message)}
                </span>
              </div>
            </div>

            <div className="mb-2">
              {renderMessageContent(message)}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  // Render chat item for private chats (keep existing logic but add avatar)
  const renderChatItem = (user: any, isPrivate = false) => {
    return (
      <Card
        key={user.id}
        className={`cursor-pointer transition-all hover:shadow-md min-w-[320px] 'hover:bg-gray-50'`}
        onClick={() => onChatSelect(user)}
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-3 mb-3">
            {isPrivate && user && (
              <Avatar className="h-10 w-10 flex-shrink-0">
                <AvatarImage
                  src={getUserAvatar(user)}
                  alt={user.firstname || user.username || 'User'}
                />
                <AvatarFallback className="bg-purple-100 text-purple-600">
                  {getUserInitials(user)}
                </AvatarFallback>
              </Avatar>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-gray-900 truncate">
                    {isPrivate ? getPrivateChatName(user, user.currentUserId || 0) : user.name}
                  </h3>
                  <Badge variant="outline" className="text-xs">
                    {user.zip}
                  </Badge>
                </div>
                <div onClick={onArchive} className="flex flex-col items-end gap-1 flex-shrink-0">
                  <ArchiveIcon className="h-4 w-4 text-gray-500" />
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <Globe className="h-3 w-3" />
                <span className="truncate">{user.address || "N/A"}</span>
              </div>
            </div>
          </div>

          {isGuest && (
            <div className="mt-2 p-2 bg-orange-50 rounded text-xs text-orange-700 border border-orange-200">
              <div className="flex items-center gap-1">
                <MessageCircle className="h-3 w-3" />
                Sign up to join this chat
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="h-screen bg-white border-r flex flex-col">
      {/* STICKY HEADER - Always visible */}
      <div className="sticky top-0 z-10 bg-white">
        {/* Chat Type Tabs */}
        <div className="p-4 border-b">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="public" className="text-sm">
                <Globe className="h-4 w-4 mr-2" />
                Public
              </TabsTrigger>
              <TabsTrigger
                value="private"
                className={`text-sm ${isGuest ? 'opacity-50 cursor-not-allowed' : ''}`}
                disabled={isGuest}
              >
                <Lock className="h-4 w-4 mr-2" />
                Private
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Search */}
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder={activeTab === 'public' ? "Search public messages..." : "Search private chats..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Current Location */}
        {userZipcode && activeTab === 'public' && (
          <div className="p-4 border-b bg-blue-50">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-blue-500" />
              <span className="text-gray-600">Your area:</span>
              <Badge variant="outline">{userZipcode}</Badge>
            </div>
          </div>
        )}
      </div>

      {/* SCROLLABLE CONTENT - Chat List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {activeTab === 'public' ? (
          <>
            {filteredPublicMessages.map((message) => renderMessageItem(message))}
            {filteredPublicMessages.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Globe className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p className="text-sm">No public messages found</p>
                {searchTerm && (
                  <p className="text-xs mt-1">Try a different search term</p>
                )}
                {!userZipcode && (
                  <p className="text-xs mt-1">Enter a zipcode to find local messages</p>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            {filteredPrivateChats.map((chat) => renderChatItem(chat, true))}
            {filteredPrivateChats.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Lock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p className="text-sm">No private chats found</p>
                {searchTerm && (
                  <p className="text-xs mt-1">Try a different search term</p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* STICKY FOOTER - Always visible */}
      {/* {!isGuest && (
        <div className="sticky bottom-0 z-10 bg-white border-t shadow-sm p-4">
          {activeTab === 'public' ? (
            <Button
              className="w-full"
              variant="outline"
              size="sm"
              onClick={() => onCreateChat?.('public')}
            >
              <Plus className="h-4 w-4 mr-2" />
              Post Public Message
            </Button>
          ) : (
            <Button
              className="w-full"
              variant="outline"
              size="sm"
              onClick={() => onCreateChat?.('private')}
            >
              <Plus className="h-4 w-4 mr-2" />
              Start Private Chat
            </Button>
          )}
        </div>
      )} */}

      {isGuest && (
        <div className="m-2 p-2 bg-orange-50 rounded text-xs text-orange-700 border border-orange-200">
          <div className="flex items-center gap-1">
            <MessageCircle className="h-3 w-3" />
            Log In to join this chat
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      <Dialog open={!!imagePreview} onOpenChange={() => setImagePreview(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="flex items-center justify-between">
              {/* <span>Image Preview</span> */}
            </DialogTitle>
          </DialogHeader>
          <div className="p-6 pt-4">
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full h-auto max-h-[70vh] object-contain rounded-md"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};