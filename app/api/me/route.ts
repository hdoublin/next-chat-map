import { NextRequest, NextResponse } from 'next/server';
import { getCurrentDbUser } from '@/lib/auth-integration';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  console.log('----- test get add');
  try {
    const user = await getCurrentDbUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    return NextResponse.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getCurrentDbUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const data = await req.json();
    const updatedUser = await db.user.update({
      where: { id: user.id },
      data,
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}