'use client';

import { useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useQuery } from '@tanstack/react-query';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { useDebounce } from '@/hooks/useDebounce';

interface Project {
  id: string;
  tenantId: string;
  ownerId: string;
  title: string;
  status: 'draft' | 'active' | 'done' | 'archived';
  updatedAt: number;
}

const STATUS_TONE = {
  draft: 'neutral',
  active: 'info',
  done: 'success',
  archived: 'warning',
} as const;

async function fetchProjects(): Promise<Project[]> {
  const res = await fetch('/api/projects', { credentials: 'same-origin' });
  if (!res.ok) throw Object.assign(new Error('fetch failed'), { status: res.status });
  const json = (await res.json()) as { projects: Project[] };
  return json.projects;
}

/**
 * Virtualized projects table.
 *
 * Uses @tanstack/react-virtual to render only the rows in viewport — keeps
 * the DOM tree small (~20 rows) regardless of dataset size, which is what
 * gets us 60fps scrolling on lists with 10k+ rows.
 */
export function ProjectsTable({ tenantId }: { tenantId: string }) {
  const [filter, setFilter] = useState('');
  const debouncedFilter = useDebounce(filter, 200);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['projects', tenantId],
    queryFn: fetchProjects,
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    const f = debouncedFilter.toLowerCase();
    return f ? data.filter((p) => p.title.toLowerCase().includes(f)) : data;
  }, [data, debouncedFilter]);

  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 8,
  });

  return (
    <div className="flex flex-col gap-3">
      <Input
        label="Search projects"
        placeholder="Filter by title…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="max-w-sm"
      />
      <Card>
        <CardBody className="p-0">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Spinner />
            </div>
          ) : isError ? (
            <p className="p-4 text-sm text-red-600">Failed to load projects.</p>
          ) : (
            <div
              ref={parentRef}
              className="scrollbar-thin h-[480px] overflow-auto"
              role="grid"
              aria-rowcount={filtered.length}
            >
              <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative' }}>
                {rowVirtualizer.getVirtualItems().map((vRow) => {
                  const project = filtered[vRow.index];
                  return (
                    <div
                      key={project.id}
                      role="row"
                      aria-rowindex={vRow.index + 1}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: `${vRow.size}px`,
                        transform: `translateY(${vRow.start}px)`,
                      }}
                      className="flex items-center gap-4 border-b border-slate-50 px-4 hover:bg-surface-subtle"
                    >
                      <div className="w-24 font-mono text-xs text-slate-500">{project.id}</div>
                      <div className="flex-1 truncate text-sm">{project.title}</div>
                      <Badge tone={STATUS_TONE[project.status]}>{project.status}</Badge>
                      <div className="w-32 text-right text-xs text-slate-500">
                        {new Date(project.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
