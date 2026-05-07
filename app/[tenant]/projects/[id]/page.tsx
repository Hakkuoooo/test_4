import { CollabEditor } from '@/components/collab/CollabEditor';
import { PresenceBar } from '@/components/collab/PresenceBar';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';

export default function ProjectDetailPage({
  params,
}: {
  params: { tenant: string; id: string };
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Project {params.id}</h1>
          <p className="text-sm text-slate-500">Collaborative document with OT.</p>
        </div>
        <PresenceBar resourceId={`project:${params.id}`} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardBody>
          <CollabEditor resourceId={`project:${params.id}`} />
        </CardBody>
      </Card>
    </div>
  );
}
