import type { user, channel } from '@prisma/client';

export interface ChatUser extends Omit<user, 'archived' | 'connected'> {
    archived: number[];
    connected: number[];
}

export interface PrivateChat extends channel {
    otherUser?: user;
    lastMessage?: any;
    unreadCount?: number;
}