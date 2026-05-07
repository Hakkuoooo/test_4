import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { allPermissions } from '@/lib/auth/permissions';
import { ROLES, expandRolePermissions } from '@/lib/auth/rbac';

export default function SettingsPage() {
  const tabs = [
    {
      id: 'general',
      label: 'General',
      content: (
        <Card>
          <CardHeader>
            <CardTitle>Workspace</CardTitle>
          </CardHeader>
          <CardBody className="grid gap-3">
            <Input label="Workspace name" defaultValue="Acme Co" />
            <Input label="Slug" defaultValue="acme" disabled hint="Cannot be changed" />
            <Button className="w-fit">Save</Button>
          </CardBody>
        </Card>
      ),
    },
    {
      id: 'permissions',
      label: 'Permissions',
      content: <PermissionMatrix />,
    },
    {
      id: 'security',
      label: 'Security',
      content: (
        <Card>
          <CardHeader>
            <CardTitle>Security</CardTitle>
          </CardHeader>
          <CardBody className="grid gap-3 text-sm text-slate-600">
            <p>SSO: managed by your IdP.</p>
            <p>Session timeout: 24h sliding.</p>
            <p>Audit log retention: 90 days.</p>
          </CardBody>
        </Card>
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      <Tabs tabs={tabs} />
    </div>
  );
}

function PermissionMatrix() {
  const roles = Object.keys(ROLES);
  const permissions = allPermissions();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Permission matrix</CardTitle>
      </CardHeader>
      <CardBody className="overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left">
              <th className="py-2 pr-4 font-semibold">Permission</th>
              {roles.map((r) => (
                <th key={r} className="px-2 py-2 font-semibold capitalize">
                  {r}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((p) => (
              <tr key={p} className="border-b border-slate-50">
                <td className="py-1.5 pr-4 font-mono text-xs text-slate-700">{p}</td>
                {roles.map((r) => {
                  const granted = expandRolePermissions(r).has(p) ||
                    expandRolePermissions(r).has(`${p}:own`);
                  return (
                    <td key={r} className="px-2 py-1.5 text-center text-xs">
                      {granted ? <span className="text-emerald-600">✓</span> : <span className="text-slate-300">·</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}
