import { NextResponse, type NextRequest } from 'next/server';

export function GET(req: NextRequest) {
  const tenantId = req.headers.get('x-tenant-id');
  if (!tenantId) return NextResponse.json({ error: 'No tenant scope' }, { status: 400 });

  const url = new URL(req.url);
  const range = url.searchParams.get('range') ?? '30d';
  const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;

  const points = Array.from({ length: days }).map((_, i) => {
    const date = new Date(Date.now() - (days - 1 - i) * 86_400_000);
    return {
      date: date.toISOString().slice(0, 10),
      throughput: Math.floor(20 + 10 * Math.sin(i / 4) + Math.random() * 5),
      cycleTime: Number((3 + Math.cos(i / 5) * 0.6 + Math.random() * 0.3).toFixed(2)),
      activeUsers: Math.floor(60 + 20 * Math.sin(i / 3) + Math.random() * 8),
    };
  });

  return NextResponse.json({ points });
}
