import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { receive, transformMessage } from '@/lib/message-service';
import { getCurrentDbUser } from '@/lib/auth-integration';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const channelId = parseInt(searchParams.get('channelId') || '0');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!channelId) {
      return NextResponse.json(
        { error: 'Channel ID is required' },
        { status: 400 }
      );
    }

    const messages = await db.message.findMany({
      where: { channel_id: channelId },
      include: {
        user: true,
      },
      orderBy: { created_date: 'desc' },
      take: limit,
      skip: offset,
    });
    
    return NextResponse.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentDbUser();
    
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { channelId, message, image, position } = await request.json();

    if (!channelId || !message) {
      return NextResponse.json(
        { error: 'Channel ID and message are required' },
        { status: 400 }
      );
    }

    // Use the message service to handle message creation
    const newMessage = await receive({
      channel: channelId.toString(),
      sender: currentUser.username,
      message,
      position,
      image,
    });
    
    // Transform the message to match expected format
    const transformedMessage = transformMessage(newMessage);
    
    return NextResponse.json(transformedMessage);
  } catch (error) {
    console.error('Error creating message:', error);
    return NextResponse.json(
      { error: 'Failed to create message' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const currentUser = await getCurrentDbUser();
    
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const messageId = parseInt(searchParams.get('messageId') || '0');

    if (!messageId) {
      return NextResponse.json(
        { error: 'Message ID is required' },
        { status: 400 }
      );
    }

    // Check if the message belongs to the current user
    const message = await db.message.findUnique({
      where: { id: messageId },
    });

    if (!message || message.user_id !== currentUser.id) {
      return NextResponse.json(
        { error: 'Message not found or unauthorized' },
        { status: 404 }
      );
    }

    await db.message.delete({
      where: { id: messageId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting message:', error);
    return NextResponse.json(
      { error: 'Failed to delete message' },
      { status: 500 }
    );
  }
}