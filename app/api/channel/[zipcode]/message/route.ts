import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import moment from 'moment';
import { transformMessage } from '@/lib/message-service';

interface Params {
  params: {
    zipcode: string;
  };
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    // Find channel by zipcode
    const channel = await db.channel.findFirst({
      where: { zipcode: params.zipcode },
    });

    if (channel === null) {
      return NextResponse.json([]);
    }

    // Get messages for this channel
    const messages = await db.message.findMany({
      where: {
        channel_id: channel.id,
      },
      orderBy: {
        created_date: 'asc',
      },
      include: {
        user: true,
      },
    });

    // Check if this is a private chat (zipcode contains '-')
    if (params.zipcode.includes('-')) {
      const transformedMessages = messages.map(transformMessage);
      return NextResponse.json(transformedMessages);
    }

    // For public chats, group messages by user and get the latest message per user
    const latestMessagesByUser = new Map<number, any>();
    messages.forEach((message) => {
      if (!latestMessagesByUser.has(message.user_id) || 
          moment(message.created_date).isAfter(moment(latestMessagesByUser.get(message.user_id).created_date))) {
        latestMessagesByUser.set(message.user_id, message);
      }
    });

    const transformedMessages = Array.from(latestMessagesByUser.values())
      .sort((a, b) => new Date(b.created_date).getTime() - new Date(a.created_date).getTime())
      .map(transformMessage);

    return NextResponse.json(transformedMessages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}