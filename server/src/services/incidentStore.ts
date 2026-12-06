import crypto from 'node:crypto';
import type { IncidentRecord } from '@sanket/shared';

const MAX_STORED_INCIDENTS = 100;

export class IncidentStore {
  private readonly records = new Map<string, IncidentRecord>();
  private readonly insertionOrder: string[] = [];

  create(record: Omit<IncidentRecord, 'id' | 'created_at' | 'updated_at'>): IncidentRecord {
    const now = new Date().toISOString();
    const id = `inc_${crypto.randomUUID().slice(0, 8)}`;
    const fullRecord: IncidentRecord = {
      ...record,
      id,
      created_at: now,
      updated_at: now,
    };

    this.records.set(id, fullRecord);
    this.insertionOrder.push(id);

    while (this.insertionOrder.length > MAX_STORED_INCIDENTS) {
      const oldestId = this.insertionOrder.shift();
      if (oldestId) {
        this.records.delete(oldestId);
      }
    }

    return fullRecord;
  }

  list(): IncidentRecord[] {
    return Array.from(this.records.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }

  getById(id: string): IncidentRecord | undefined {
    return this.records.get(id);
  }

  update(id: string, updated: IncidentRecord): IncidentRecord {
    const recordWithTimestamp: IncidentRecord = {
      ...updated,
      updated_at: new Date().toISOString(),
    };
    this.records.set(id, recordWithTimestamp);
    return recordWithTimestamp;
  }

  clear(): void {
    this.records.clear();
    this.insertionOrder.length = 0;
  }
}

export const incidentStore = new IncidentStore();
