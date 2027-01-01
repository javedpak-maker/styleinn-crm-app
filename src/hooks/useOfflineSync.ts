import { useCallback, useEffect, useState } from 'react';
import { offlineDb } from '../lib/offlineDb';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface OfflineSyncState {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
  flushQueue: () => Promise<void>;
}

export function useOfflineSync(isDemoMode: boolean): OfflineSyncState {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await offlineDb.sync_queue.count();
      setPendingCount(count);
    } catch {
      setPendingCount(0);
    }
  }, []);

  const flushQueue = useCallback(async () => {
    if (isDemoMode || !isSupabaseConfigured || !supabase || !navigator.onLine) {
      await refreshPendingCount();
      return;
    }

    const items = await offlineDb.sync_queue.orderBy('createdAt').toArray();
    if (items.length === 0) {
      setPendingCount(0);
      return;
    }

    setIsSyncing(true);
    try {
      for (const item of items) {
        if (item.action === 'upsert' && item.payload) {
          const { error } = await supabase.from(item.table).upsert(item.payload);
          if (error) {
            console.warn('Sync upsert deferred:', item.table, error.message);
            continue;
          }
        } else if (item.action === 'delete') {
          const { error } = await supabase.from(item.table).delete().eq('id', item.recordId);
          if (error) {
            console.warn('Sync delete deferred:', item.table, error.message);
            continue;
          }
        }
        if (item.id !== undefined) {
          await offlineDb.sync_queue.delete(item.id);
        }
      }
      setLastSyncedAt(new Date().toISOString());
    } finally {
      setIsSyncing(false);
      await refreshPendingCount();
    }
  }, [isDemoMode, refreshPendingCount]);

  useEffect(() => {
    refreshPendingCount();

    const handleOnline = () => {
      setIsOnline(true);
      void flushQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const interval = window.setInterval(() => {
      void refreshPendingCount();
      if (navigator.onLine && !isDemoMode) {
        void flushQueue();
      }
    }, 15000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearInterval(interval);
    };
  }, [flushQueue, isDemoMode, refreshPendingCount]);

  return {
    isOnline,
    isSyncing,
    pendingCount,
    lastSyncedAt,
    flushQueue
  };
}
