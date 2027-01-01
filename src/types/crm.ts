export type LeadSource = 'WhatsApp' | 'Facebook Ads' | 'Cold Call' | 'Referral' | 'Website';

export type LeadStage = 'new' | 'contacted' | 'demo' | 'quoted' | 'won' | 'lost';

export type AccessMode = 'owner' | 'rep';

export interface Company {
  id: string;
  owner_user_id: string;
  name: string;
  owner_name: string;
  owner_email?: string;
  phone: string;
  address: string;
  city?: string;
  logo_url?: string | null;
  owner_pin: string;
  is_active: boolean;
  created_at: string;
}

export interface SalesRep {
  id: string;
  company_id: string;
  name: string;
  phone: string;
  commission_percent: number;
  is_active: boolean;
  created_at: string;
}

export interface Lead {
  id: string;
  company_id: string;
  assigned_rep_id: string | null;
  customer_name: string;
  business_name: string;
  phone: string;
  email: string;
  city: string;
  source: LeadSource;
  interested_in: string;
  deal_value_pkr: number;
  commission_pkr: number;
  stage: LeadStage;
  next_followup_date: string | null; // YYYY-MM-DD
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppTemplate {
  id: string;
  company_id: string;
  title: string;
  message_body: string;
  created_at: string;
}

export interface SyncQueueItem {
  id?: number;
  table: 'companies' | 'sales_reps' | 'leads' | 'whatsapp_templates';
  action: 'upsert' | 'delete';
  recordId: string;
  payload?: Record<string, unknown>;
  createdAt: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export const LEAD_STAGES: {
  key: LeadStage;
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
}[] = [
  {
    key: 'new',
    label: 'New Lead',
    shortLabel: 'New',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500'
  },
  {
    key: 'contacted',
    label: 'Contacted',
    shortLabel: 'Contacted',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-600'
  },
  {
    key: 'demo',
    label: 'Meeting / Demo',
    shortLabel: 'Demo',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-600'
  },
  {
    key: 'quoted',
    label: 'Quoted',
    shortLabel: 'Quoted',
    badgeClass: 'bg-amber-50 text-[#D97706] border-amber-200',
    dotClass: 'bg-[#D97706]'
  },
  {
    key: 'won',
    label: 'Won',
    shortLabel: 'Won',
    badgeClass: 'bg-teal-50 text-[#0F766E] border-teal-200',
    dotClass: 'bg-[#0F766E]'
  },
  {
    key: 'lost',
    label: 'Lost',
    shortLabel: 'Lost',
    badgeClass: 'bg-red-50 text-[#DC2626] border-red-200',
    dotClass: 'bg-[#DC2626]'
  }
];

export const LEAD_SOURCES: LeadSource[] = [
  'WhatsApp',
  'Facebook Ads',
  'Cold Call',
  'Referral',
  'Website'
];
