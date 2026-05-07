import Link from 'next/link';
import { notFound } from 'next/navigation';
import { resolveTenantBySlug } from '@/lib/tenant/context';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { TenantBootstrap } from './TenantBootstrap';

export default function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { tenant: string };
}) {
  const tenant = resolveTenantBySlug(params.tenant);
  if (!tenant) notFound();

  return (
    <div className="grid min-h-screen grid-cols-[240px_1fr]">
      <TenantBootstrap tenant={tenant} />
      <aside className="border-r border-slate-200 bg-white px-4 py-6">
        <Link href={`/${tenant.slug}/dashboard`} className="flex items-center gap-2">
          <Avatar name={tenant.name} size="sm" />
          <div>
            <p className="text-sm font-semibold">{tenant.name}</p>
            <Badge tone="info" className="mt-1">
              {tenant.plan}
            </Badge>
          </div>
        </Link>
        <nav className="mt-8 flex flex-col gap-1 text-sm">
          <Link href={`/${tenant.slug}/dashboard`} className="rounded px-3 py-2 hover:bg-surface-subtle">
            Dashboard
          </Link>
          <Link href={`/${tenant.slug}/projects`} className="rounded px-3 py-2 hover:bg-surface-subtle">
            Projects
          </Link>
          <Link href={`/${tenant.slug}/analytics`} className="rounded px-3 py-2 hover:bg-surface-subtle">
            Analytics
          </Link>
          <Link href={`/${tenant.slug}/team`} className="rounded px-3 py-2 hover:bg-surface-subtle">
            Team
          </Link>
          <Link href={`/${tenant.slug}/settings`} className="rounded px-3 py-2 hover:bg-surface-subtle">
            Settings
          </Link>
        </nav>
      </aside>
      <main className="px-8 py-6">{children}</main>
    </div>
  );
}
