import { db, getAll, setMeta } from './db';
import type { Meta } from './domain/types';

const DATA = ['persons', 'products', 'templates', 'trips'] as const;
const DAY = 86_400_000;

export async function exportBackup(): Promise<Blob> {
  const data: Record<string, unknown> = { app: 'packliste', formatVersion: 1, exportedAt: Date.now() };
  for (const s of DATA) data[s] = await getAll(s);
  await setMeta({ lastBackup: Date.now() });
  return new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
}

export type ImportResult = { ok: true } | { ok: false; reason: string };

export async function importBackup(file: Blob): Promise<ImportResult> {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return { ok: false, reason: 'Die Datei ist keine gültige Sicherung' };
  }
  if (data?.app !== 'packliste') return { ok: false, reason: 'Die Datei stammt nicht aus der Packliste' };
  if (data.formatVersion !== 1) return { ok: false, reason: 'Diese Sicherung stammt aus einer neueren Version' };
  for (const s of DATA) {
    const list = data[s];
    if (!Array.isArray(list) || list.some((x) => typeof x?.id !== 'string'))
      return { ok: false, reason: 'Die Sicherung ist unvollständig' };
  }
  // Erst alles geprüft, dann in einer Transaktion ersetzen: bricht etwas ab, bleibt der alte Stand
  const d = await db();
  const tx = d.transaction([...DATA], 'readwrite');
  for (const s of DATA) {
    const store = tx.objectStore(s);
    await store.clear();
    for (const item of data[s] as unknown[]) await store.put(item);
  }
  await tx.done;
  return { ok: true };
}

export const backupOverdue = (meta: Meta, now: number): boolean =>
  !meta.lastBackup || now - meta.lastBackup > 30 * DAY;
