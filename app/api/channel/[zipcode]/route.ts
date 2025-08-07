import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentDbUser } from '@/lib/auth-integration';

export async function GET(
    request: NextRequest,
    { params }: { params: { zipcode: string } }
) {
    try {
        const { zipcode } = params;

        const channel = await db.channel.findFirst({
            where: { zipcode },
        });

        if (!channel) {
            return NextResponse.json(
                { error: 'Channel not found' },
                { status: 404 }
            );
        }

        return NextResponse.json(channel);
    } catch (error) {
        console.error('Error fetching channel:', error);
        return NextResponse.json(
            { error: 'Failed to fetch channel' },
            { status: 500 }
        );
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: { zipcode: string } }
) {
    try {
        // const currentUser = await getCurrentDbUser();

        // if (!currentUser) {
        //     return NextResponse.json(
        //         { error: 'Authentication required' },
        //         { status: 401 }
        //     );
        // }

        const { zipcode } = params;
        const { name } = await request.json();

        // Check if channel already exists
        let channel = await db.channel.findFirst({
            where: { zipcode },
        });

        if (!channel) {
            // Create new channel
            channel = await db.channel.create({
                data: {
                    name: name || `Channel ${zipcode}`,
                    zipcode,
                    //   created_by: currentUser.id,
                },
            });
        }

        return NextResponse.json(channel);
    } catch (error) {
        console.error('Error creating/getting channel:', error);
        return NextResponse.json(
            { error: 'Failed to create/get channel' },
            { status: 500 }
        );
    }
}