import { ProjectsTable } from '@/components/dashboard/ProjectsTable';
import { resolveTenantBySlug } from '@/lib/tenant/context';
import { notFound } from 'next/navigation';

export default function ProjectsPage({ params }: { params: { tenant: string } }) {
  const tenant = resolveTenantBySlug(params.tenant);
  if (!tenant) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Projects</h1>
        <p className="text-sm text-slate-500">Virtualized list with optimistic updates.</p>
      </div>
      <ProjectsTable tenantId={tenant.id} />
    </div>
  );
}
