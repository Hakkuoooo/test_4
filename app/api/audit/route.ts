import { NextResponse, type NextRequest } from 'next/server';
import { getInMemoryEvents } from '@/lib/audit/logger';

export function GET(req: NextRequest) {
  const tenantId = req.headers.get('x-tenant-id');
  if (!tenantId) return NextResponse.json({ error: 'No tenant scope' }, { status: 400 });
  const events = getInMemoryEvents().filter((e) => e.tenantId === tenantId);
  return NextResponse.json({ events });
}
