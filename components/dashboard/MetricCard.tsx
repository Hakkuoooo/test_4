import { Card, CardBody } from '@/components/ui/Card';
import { cn } from '@/lib/utils/cn';

export interface MetricCardProps {
  label: string;
  value: string;
  delta?: string;
  tone?: 'success' | 'warning' | 'neutral';
}

export function MetricCard({ label, value, delta, tone = 'neutral' }: MetricCardProps) {
  return (
    <Card>
      <CardBody>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
        {delta ? (
          <p
            className={cn(
              'mt-1 text-xs font-medium',
              tone === 'success' && 'text-emerald-600',
              tone === 'warning' && 'text-amber-600',
              tone === 'neutral' && 'text-slate-500',
            )}
          >
            {delta}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
