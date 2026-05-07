import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { ChartCard } from '@/components/dashboard/ChartCard';
import { resolveTenantBySlug } from '@/lib/tenant/context';
import { notFound } from 'next/navigation';

export default function DashboardPage({ params }: { params: { tenant: string } }) {
  const tenant = resolveTenantBySlug(params.tenant);
  if (!tenant) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">{tenant.name} dashboard</h1>
        <p className="text-sm text-slate-500">
          Region: {tenant.region} &middot; Plan: {tenant.plan}
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard label="Active projects" value="42" delta="+12%" />
        <MetricCard label="Completed this week" value="18" delta="+5%" />
        <MetricCard label="Team members" value="24" delta="+2" />
        <MetricCard label="Avg. cycle time" value="3.2d" delta="-0.4d" tone="success" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Throughput (last 30 days)" />
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardBody className="text-sm text-slate-600">
            Live activity feed populated by the realtime channel.
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
