import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';

const TEAM = [
  { name: 'Ada Lovelace', email: 'ada@acme.test', role: 'owner' },
  { name: 'Grace Hopper', email: 'grace@acme.test', role: 'admin' },
  { name: 'Margaret Hamilton', email: 'maggie@acme.test', role: 'manager' },
  { name: 'Linus Torvalds', email: 'linus@acme.test', role: 'member' },
];

export default function TeamPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-sm text-slate-500">Members and their roles.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardBody className="divide-y divide-slate-100">
          {TEAM.map((m) => (
            <div key={m.email} className="flex items-center gap-3 py-3">
              <Avatar name={m.name} />
              <div className="flex-1">
                <p className="text-sm font-medium">{m.name}</p>
                <p className="text-xs text-slate-500">{m.email}</p>
              </div>
              <Badge tone="info">{m.role}</Badge>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
