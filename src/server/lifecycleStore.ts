import fs from 'node:fs/promises';
import path from 'node:path';
import type { LifecycleRecord } from '../lifecycle/types';

const DATA_DIR = path.join(process.cwd(), '.data', 'lifecycle');
const memoryCache = new Map<string, LifecycleRecord>();

function sanitizeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (!cleaned) {
    throw new Error('Invalid lifecycle record ID');
  }
  return cleaned;
}

function getRecordPath(id: string): string {
  return path.join(DATA_DIR, `${sanitizeId(id)}.json`);
}

export async function getLifecycleRecord(
  id: string
): Promise<LifecycleRecord | null> {
  const safeId = sanitizeId(id);
  const cached = memoryCache.get(safeId);
  if (cached) {
    return cached;
  }

  try {
    const raw = await fs.readFile(getRecordPath(safeId), 'utf-8');
    const parsed = JSON.parse(raw) as LifecycleRecord;
    memoryCache.set(safeId, parsed);
    return parsed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

export async function saveLifecycleRecord(
  id: string,
  record: LifecycleRecord
): Promise<LifecycleRecord> {
  const safeId = sanitizeId(id);
  const nowUtc = new Date().toISOString();
  const normalized: LifecycleRecord = {
    ...record,
    id: record.id || safeId,
    updatedAtUtc: nowUtc,
    createdAtUtc: record.createdAtUtc || nowUtc,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    getRecordPath(safeId),
    JSON.stringify(normalized, null, 2),
    'utf-8'
  );
  memoryCache.set(safeId, normalized);
  return normalized;
}
