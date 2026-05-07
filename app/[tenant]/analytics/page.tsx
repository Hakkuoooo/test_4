import { AnalyticsView } from '@/components/dashboard/AnalyticsView';

export default function AnalyticsPage({ params }: { params: { tenant: string } }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-sm text-slate-500">
          Aggregations are computed server-side. Filters update via React Query.
        </p>
      </div>
      <AnalyticsView tenantSlug={params.tenant} />
    </div>
  );
}
