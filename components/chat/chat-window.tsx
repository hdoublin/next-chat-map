'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { X, Send, Image, Users, MapPin, Clock, MessageCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { apiClient } from '@/lib/api-client';
import type { user } from '@prisma/client';

interface ChatWindowProps {
  chat: any;
  currentUser: user | null;
  isGuest: boolean;
  onClose: () => void;
}

interface Message {
  id: number;
  message: string;
  created_date: string;
  user: {
    id: number;
    firstname?: string;
    lastname?: string;
    username: string;
    avatar?: string;
  };
  image?: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  chat,
  currentUser,
  isGuest,
  onClose,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chat) {
      loadMessages();
    }
  }, [chat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    if (!chat) return;

    setLoading(true);
    try {
      const chatMessages = await apiClient.get(`/api/messages?channelId=${chat.id}&limit=50`);
      setMessages(chatMessages.reverse()); // Reverse to show oldest first
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || !currentUser || isGuest) return;

    setSending(true);
    try {
      const message = await apiClient.post('/api/messages', {
        channelId: chat.id,
        message: newMessage.trim(),
      });

      setMessages(prev => [...prev, message as Message]);
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const getUserDisplayName = (user: Message['user']) => {
    return user.firstname || user.username;
  };

  const getUserInitials = (user: Message['user']) => {
    const name = getUserDisplayName(user);
    return name.substring(0, 2).toUpperCase();
  };

  if (!chat) return null;

  return (
    <div className="h-full bg-white flex flex-col">
      {/* Chat Header */}
      <CardHeader className="border-b p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <CardTitle className="text-lg">{chat.name}</CardTitle>
              <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {chat.zipcode}
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {chat._count?.channel_member || 0} members
                </div>
              </div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${currentUser && message.user.id === currentUser.id
                    ? 'flex-row-reverse'
                    : ''
                  }`}
              >
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={message.user.avatar} />
                  <AvatarFallback className="text-xs">
                    {getUserInitials(message.user)}
                  </AvatarFallback>
                </Avatar>

                <div
                  className={`flex-1 max-w-xs ${currentUser && message.user.id === currentUser.id
                      ? 'text-right'
                      : ''
                    }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-900">
                      {getUserDisplayName(message.user)}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(message.created_date), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>

                  <div
                    className={`rounded-lg p-3 ${currentUser && message.user.id === currentUser.id
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-900'
                      }`}
                  >
                    <p className="text-sm">{message.message}</p>
                    {message.image && (
                      <img
                        src={message.image}
                        alt="Shared image"
                        className="mt-2 rounded max-w-full h-auto"
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      {/* Message Input */}
      <div className="border-t p-4">
        {isGuest ? (
          <div className="text-center py-4 bg-orange-50 rounded-lg border border-orange-200">
            <div className="flex flex-col items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-full">
                <MessageCircle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 mb-1">
                  Viewing in Guest Mode
                </p>
                <p className="text-xs text-gray-600 mb-3">
                  Sign up to send messages and connect with people nearby
                </p>
                <Badge variant="outline" className="text-orange-600 border-orange-300 bg-white text-xs">
                  Read Only Access
                </Badge>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                disabled={sending}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={sending}
                title="Upload image"
              >
                <Image className="h-4 w-4" />
              </Button>
              <Button
                type="submit"
                disabled={!newMessage.trim() || sending}
                size="sm"
              >
                {sending ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};