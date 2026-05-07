import { audit, getInMemoryEvents, setAuditSink } from '@/lib/audit/logger';

describe('audit logger', () => {
  it('records events with id and timestamp', async () => {
    const captured: unknown[] = [];
    setAuditSink((e) => void captured.push(e));
    await audit({
      tenantId: 't_a',
      actorId: 'u1',
      action: 'project.create',
      resource: { type: 'project', id: 'p_1' },
    });
    expect(captured).toHaveLength(1);
    const e = captured[0] as { id: string; timestamp: number };
    expect(e.id).toBeTruthy();
    expect(typeof e.timestamp).toBe('number');
  });

  it('exposes in-memory events for the demo sink', () => {
    setAuditSink((e) => {
      // re-route to memory store
      (getInMemoryEvents() as unknown as unknown[]).push(e);
    });
    expect(Array.isArray(getInMemoryEvents())).toBe(true);
  });
});
