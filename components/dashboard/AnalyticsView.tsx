'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';

interface Point {
  date: string;
  throughput: number;
  cycleTime: number;
  activeUsers: number;
}

async function fetchAnalytics(range: string): Promise<Point[]> {
  const res = await fetch(`/api/analytics?range=${range}`);
  if (!res.ok) throw Object.assign(new Error('fetch failed'), { status: res.status });
  const json = (await res.json()) as { points: Point[] };
  return json.points;
}

function toCsv(points: Point[]): string {
  const header = 'date,throughput,cycleTime,activeUsers';
  const rows = points.map((p) => `${p.date},${p.throughput},${p.cycleTime},${p.activeUsers}`);
  return [header, ...rows].join('\n');
}

export function AnalyticsView({ tenantSlug: _tenantSlug }: { tenantSlug: string }) {
  const [range, setRange] = useState('30d');
  const [metric, setMetric] = useState<keyof Pick<Point, 'throughput' | 'cycleTime' | 'activeUsers'>>(
    'throughput',
  );
  const canExportCsv = useFeatureFlag('export-csv');

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', range],
    queryFn: () => fetchAnalytics(range),
  });

  const aggregate = useMemo(() => {
    if (!data) return { sum: 0, avg: 0, peak: 0 };
    const values = data.map((p) => p[metric]);
    const sum = values.reduce((a, b) => a + b, 0);
    return { sum, avg: sum / values.length, peak: Math.max(...values) };
  }, [data, metric]);

  function handleExport() {
    if (!data) return;
    const blob = new Blob([toCsv(data)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Trend</CardTitle>
            <div className="flex items-end gap-2">
              <Select
                label="Range"
                value={range}
                onChange={(e) => setRange(e.target.value)}
                options={[
                  { value: '7d', label: 'Last 7 days' },
                  { value: '30d', label: 'Last 30 days' },
                  { value: '90d', label: 'Last 90 days' },
                ]}
              />
              <Select
                label="Metric"
                value={metric}
                onChange={(e) => setMetric(e.target.value as typeof metric)}
                options={[
                  { value: 'throughput', label: 'Throughput' },
                  { value: 'cycleTime', label: 'Cycle time' },
                  { value: 'activeUsers', label: 'Active users' },
                ]}
              />
              <Button
                variant="secondary"
                size="md"
                onClick={handleExport}
                disabled={!canExportCsv || !data}
                title={canExportCsv ? 'Download CSV' : 'CSV export requires Team plan'}
              >
                Export CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardBody className="h-72">
          {isLoading || !data ? (
            <div className="flex h-full items-center justify-center">
              <Spinner />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey={metric}
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        <SummaryCard label="Sum" value={aggregate.sum.toFixed(0)} />
        <SummaryCard label="Average" value={aggregate.avg.toFixed(2)} />
        <SummaryCard label="Peak" value={aggregate.peak.toFixed(0)} />
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardBody>
        <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-bold">{value}</p>
      </CardBody>
    </Card>
  );
}
