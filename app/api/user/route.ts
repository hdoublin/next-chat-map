import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type { user } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idsParam = searchParams.get('ids');

    if (!idsParam) {
      return NextResponse.json(
        { error: 'User ID array is required' },
        { status: 400 }
      );
    }

    // Convert the 'ids' query parameter into an array
    const userIds = JSON.parse(idsParam);

    if (!Array.isArray(userIds)) {
      return NextResponse.json(
        { error: 'Invalid User ID array format' },
        { status: 400 }
      );
    }

    // Fetch users from the database
    const users = await db.user.findMany({
      where: {
        id: {
          in: userIds,
        },
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users', details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const data = await req.json();

    // Ensure `id` is provided in the request body for specifying which user to update
    if (!data.id) {
      return NextResponse.json(
        { error: 'User ID is required for update' },
        { status: 400 }
      );
    }

    const userId = data.id;
    const userData: Partial<user> = data;

    // Check if user exists
    const existingUser = await db.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Update user with the provided data, matching your updateUser function
    const updatedUser = await db.user.update({
      where: { id: userId },
      data: {
        username: userData.username,
        email: userData.email,
        firstname: userData.firstname,
        lastname: userData.lastname,
        status: userData.status,
        role: userData.role,
        avatar: userData.avatar,
        zip: userData.zip,
        description: userData.description,
        position: userData.position as any,
        address: userData.address,
        availability: userData.availability,
        archived: userData.archived,
        connected: userData.connected,
      },
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Update failed', details: (error as Error).message },
      { status: 500 }
    );
  }
}