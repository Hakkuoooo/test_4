import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { can } from '@/lib/auth/rbac';
import { audit } from '@/lib/audit/logger';

/**
 * Tenant-scoped projects API.
 *
 * Responses are filtered by `x-tenant-id` injected by edge middleware. The
 * mock store below would be a Postgres query in production — `tenantId` would
 * be the first WHERE clause and Postgres RLS would enforce it as a backstop.
 */

interface StoredProject {
  id: string;
  tenantId: string;
  ownerId: string;
  title: string;
  status: 'draft' | 'active' | 'done' | 'archived';
  updatedAt: number;
}

const STORE: StoredProject[] = Array.from({ length: 250 }).map((_, i) => ({
  id: `p_${i}`,
  tenantId: i % 3 === 0 ? 't_acme' : i % 3 === 1 ? 't_globex' : 't_initech',
  ownerId: 'demo-user',
  title: `Project ${i + 1}`,
  status: (['draft', 'active', 'done', 'archived'] as const)[i % 4],
  updatedAt: Date.now() - i * 60_000,
}));

export function GET(req: NextRequest) {
  const tenantId = req.headers.get('x-tenant-id');
  if (!tenantId) return NextResponse.json({ error: 'No tenant scope' }, { status: 400 });
  const filtered = STORE.filter((p) => p.tenantId === tenantId);
  return NextResponse.json({ projects: filtered });
}

const CreateSchema = z.object({
  title: z.string().min(1).max(200),
  status: z.enum(['draft', 'active', 'done', 'archived']).default('draft'),
});

export async function POST(req: NextRequest) {
  const tenantId = req.headers.get('x-tenant-id');
  const userId = req.headers.get('x-user-id');
  if (!tenantId || !userId) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }
  if (!can(['member'], 'project:create', { userId, tenantId })) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: 'Invalid input', issues: body.error.issues }, { status: 400 });
  }

  const project: StoredProject = {
    id: `p_${Date.now()}`,
    tenantId,
    ownerId: userId,
    title: body.data.title,
    status: body.data.status,
    updatedAt: Date.now(),
  };
  STORE.push(project);

  await audit({
    tenantId,
    actorId: userId,
    action: 'project.create',
    resource: { type: 'project', id: project.id },
    after: project,
  });

  return NextResponse.json({ project }, { status: 201 });
}
