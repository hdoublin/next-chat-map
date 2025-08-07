import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import moment from 'moment';
import { transformMessage } from '@/lib/message-service';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const zipcodes = searchParams.get('zipcodes')?.split(',') || [];

  try {
    // Get channels for the zipcodes
    const channelList = await db.channel.findMany({
      where: { zipcode: { in: zipcodes } },
    });

    const channelIds = channelList.map(channel => channel.id);
    if (channelIds.length === 0) {
      return NextResponse.json({
        allMessages: [],
        latestMessagesByUser: [],
      });
    }

    // Get all messages for these channels
    const messages = await db.message.findMany({
      where: {
        channel_id: {
          in: channelIds
        },
      },
      orderBy: {
        created_date: 'desc',
      },
      include: {
        user: true,
      },
    });

    // Group messages by user and get the latest message per user
    const latestMessagesByUser = new Map<number, any>();
    messages.forEach((message) => {
      if (!latestMessagesByUser.has(message.user_id) || 
          moment(message.created_date).isAfter(moment(latestMessagesByUser.get(message.user_id).created_date))) {
        latestMessagesByUser.set(message.user_id, message);
      }
    });

    const allTransformedMessages = messages.map(transformMessage);
    const transformedMessages = Array.from(latestMessagesByUser.values())
      .sort((a, b) => new Date(b.created_date).getTime() - new Date(a.created_date).getTime())
      .map(transformMessage);

    const responsePayload = {
      allMessages: allTransformedMessages,
      latestMessagesByUser: transformedMessages,
    };

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error('Error fetching channels:', error);
    return NextResponse.json(
      { error: 'Failed to fetch channels' },
      { status: 500 }
    );
  }
}