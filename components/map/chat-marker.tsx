'use client';

import React from 'react';
import { dayjs } from '@/lib/dayjs';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageCircle, MapPin } from 'lucide-react';
import { MapMarker } from './google-map';

interface ChatMarkerProps {
    message: MapMarker;
    showProfile?: (userId: number) => void;
    onJoinChat?: () => void;
    className?: string;
}

// Alternative compact version for map markers
export function CompactChatMarker({
    message,
    onClick,
    className = ""
}: {
    message: MapMarker;
    onClick?: () => void;
    className?: string;
}) {
    const { id, position, title, avatar, image, lastMessage } = message;

    const getAuthorName = () => {
        return title || 'Anonymous';
    };

    return (
        <Button
            variant="ghost"
            className={`p-2 h-auto bg-white shadow-lg border hover:bg-gray-50 ${className}`}
            onClick={onClick}
        >
            <div className="flex gap-3 max-w-xs">
                <Avatar className="h-8 w-8">
                    <AvatarImage
                        src={message.avatar}
                        alt={getAuthorName()}
                    />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                        {getAuthorName().charAt(0)}
                    </AvatarFallback>
                </Avatar>

                <div className="text-left min-w-0 flex-1">
                    <p className="font-medium text-xs text-gray-900 truncate">
                        {getAuthorName()}
                    </p>
                    {message.lastMessage && (<p className="text-sm text-gray-500 truncate">
                        {message.lastMessage}
                    </p>)}
                    {message.image && (
                        <div className="mt-2">
                            <Image
                                src={message.image}
                                alt="Message attachment"
                                width={280}
                                height={160}
                                className="rounded-lg object-cover w-full max-h-40"
                                style={{
                                    objectFit: 'cover',
                                }}
                            />
                        </div>
                    )}
                    <div className="flex items-center gap-1 text-xs text-gray-700">
                        {/* <MapPin className="h-3 w-3" /> */}
                        {/* <span>{message.author.address || message.author.zip || 'Unknown location'}</span>
                            <span>•</span> */}
                        <span>{dayjs(message.createdAt).fromNow()}</span>
                    </div>
                </div>
                {/* {onClick && <MessageCircle className="ml-4 h-4 w-4" />} */}
            </div>
        </Button>
    );
}
