import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface Params {
  params: {
    zipcode: string;
  };
}

export async function GET(req: NextRequest, { params }: Params) {
  if (params.zipcode === null) {
    return NextResponse.json([]);
  }

  try {
    const { searchParams } = new URL(req.url);
    const archivedParam = searchParams.get('archived');
    
    // Parse the "archived" parameter into an array
    let archivedIds: number[] = [];
    if (archivedParam) {
      try {
        archivedIds = JSON.parse(archivedParam);
        if (!Array.isArray(archivedIds)) {
          throw new Error('Invalid archived parameter');
        }
      } catch (error) {
        return NextResponse.json(
          { error: 'Invalid "archived" parameter format' },
          { status: 400 }
        );
      }
    }

    const users = await db.user.findMany({
      where: {
        zip: params.zipcode,
        id: {
          notIn: archivedIds,
        },
      },
      orderBy: {
        id: 'asc',
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}