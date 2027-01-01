import Dexie, { type Table } from 'dexie';
import type { Company, Lead, SalesRep, SyncQueueItem, WhatsAppTemplate } from '../types/crm';

class StyleInnOfflineDB extends Dexie {
  companies!: Table<Company, string>;
  sales_reps!: Table<SalesRep, string>;
  leads!: Table<Lead, string>;
  whatsapp_templates!: Table<WhatsAppTemplate, string>;
  sync_queue!: Table<SyncQueueItem, number>;

  constructor() {
    super('StyleInnCRMOfflineDB');
    this.version(1).stores({
      companies: 'id, owner_user_id',
      sales_reps: 'id, company_id, is_active',
      leads: 'id, company_id, assigned_rep_id, stage, next_followup_date, updated_at',
      whatsapp_templates: 'id, company_id',
      sync_queue: '++id, table, action, recordId, createdAt'
    });
  }
}

export const offlineDb = new StyleInnOfflineDB();

export async function cacheTenantSnapshot(data: {
  company: Company;
  salesReps: SalesRep[];
  leads: Lead[];
  templates: WhatsAppTemplate[];
}): Promise<void> {
  await offlineDb.transaction(
    'rw',
    offlineDb.companies,
    offlineDb.sales_reps,
    offlineDb.leads,
    offlineDb.whatsapp_templates,
    async () => {
      await offlineDb.companies.put(data.company);
      await offlineDb.sales_reps.where('company_id').equals(data.company.id).delete();
      if (data.salesReps.length > 0) {
        await offlineDb.sales_reps.bulkPut(data.salesReps);
      }
      await offlineDb.leads.where('company_id').equals(data.company.id).delete();
      if (data.leads.length > 0) {
        await offlineDb.leads.bulkPut(data.leads);
      }
      await offlineDb.whatsapp_templates.where('company_id').equals(data.company.id).delete();
      if (data.templates.length > 0) {
        await offlineDb.whatsapp_templates.bulkPut(data.templates);
      }
    }
  );
}

export async function enqueueSyncMutation(item: Omit<SyncQueueItem, 'id' | 'createdAt'>): Promise<void> {
  await offlineDb.sync_queue.add({
    ...item,
    createdAt: Date.now()
  });
}
