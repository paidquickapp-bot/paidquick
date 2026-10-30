// @polsia:user-owned — serve the existing PaidQuick icon at the legacy favicon URL.
import { NextResponse } from 'next/server';

export function GET() {
  return new NextResponse(null, {
    status: 307,
    headers: {
      Location: '/icon.svg',
    },
  });
}
