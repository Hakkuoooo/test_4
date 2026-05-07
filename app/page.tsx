import Link from 'next/link';
import { listTenants } from '@/lib/tenant/context';

export default function Home() {
  const tenants = listTenants();
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Collab SaaS</h1>
      <p className="mt-2 text-slate-600">Multi-tenant project collaboration platform.</p>
      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Demo workspaces
      </h2>
      <ul className="mt-3 space-y-2">
        {tenants.map((t) => (
          <li key={t.id}>
            <Link
              href={`/${t.slug}/dashboard`}
              className="inline-flex items-center gap-2 text-brand-700 hover:underline"
            >
              {t.name} <span className="text-xs text-slate-500">({t.plan})</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
