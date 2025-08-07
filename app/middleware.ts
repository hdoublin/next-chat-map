import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const path = url.pathname;
  
  // Check if the path contains multiple zipcodes
  if (path.includes('+')) {
    const zipcodes = path.substring(1).split('+'); // Remove leading slash and split
    const firstZipcode = zipcodes[0];
    
    // If there are multiple zipcodes, redirect to the canonical URL with just the first zipcode
    if (zipcodes.length > 1) {
      url.pathname = `/${firstZipcode}`;
      return NextResponse.redirect(url);
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: '/:zipcode*',
};