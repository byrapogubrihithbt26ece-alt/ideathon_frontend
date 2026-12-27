import Dexie, { type Table } from 'dexie';
import type { OfflineQueuedAction } from '../types/roles';

class CropCycleOfflineDB extends Dexie {
  queuedActions!: Table<OfflineQueuedAction, number>;

  constructor() {
    super('CropCycleOfflineDB');
    this.version(1).stores({
      queuedActions: '++id, actionType, offerId, lotId, synced, queuedAt',
    });
  }
}

export const offlineDb = new CropCycleOfflineDB();

export async function enqueueOfflineAction(
  action: Omit<OfflineQueuedAction, 'id' | 'queuedAt' | 'synced'>,
): Promise<number> {
  return offlineDb.queuedActions.add({
    ...action,
    queuedAt: new Date().toISOString(),
    synced: false,
  });
}

export async function getPendingOfflineActions(): Promise<OfflineQueuedAction[]> {
  return offlineDb.queuedActions
    .filter((item) => !item.synced)
    .toArray();
}

export async function markOfflineActionSynced(id: number): Promise<void> {
  await offlineDb.queuedActions.update(id, { synced: true });
}

export async function clearSyncedOfflineActions(): Promise<void> {
  await offlineDb.queuedActions.filter((item) => item.synced).delete();
}

export async function countPendingOfflineActions(): Promise<number> {
  return offlineDb.queuedActions.filter((item) => !item.synced).count();
}
