/**
 * Append-only audit log.
 *
 * Every mutation that touches tenant data flows through here so we have a
 * tamper-evident record for compliance (SOC 2 CC7.2, GDPR Art. 30). The
 * in-memory implementation is for the demo — production swaps `sink` for
 * Kinesis/CloudWatch/etc.
 */

export interface AuditEvent {
  id: string;
  timestamp: number;
  tenantId: string;
  actorId: string;
  action: string;
  resource: { type: string; id: string };
  before?: unknown;
  after?: unknown;
  ip?: string;
  userAgent?: string;
}

export type AuditSink = (event: AuditEvent) => void | Promise<void>;

const memorySink: AuditEvent[] = [];

let activeSink: AuditSink = (event) => {
  memorySink.push(event);
};

export function setAuditSink(sink: AuditSink): void {
  activeSink = sink;
}

export function getInMemoryEvents(): readonly AuditEvent[] {
  return memorySink;
}

export async function audit(event: Omit<AuditEvent, 'id' | 'timestamp'>): Promise<void> {
  const full: AuditEvent = {
    ...event,
    id: cryptoId(),
    timestamp: Date.now(),
  };
  await activeSink(full);
}

function cryptoId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
