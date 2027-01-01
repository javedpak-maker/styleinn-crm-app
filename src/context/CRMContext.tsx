import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createDemoData } from '../lib/demoData';
import { generateId } from '../lib/formatters';
import { cacheTenantSnapshot, enqueueSyncMutation, offlineDb } from '../lib/offlineDb';
import { isSupabaseConfigured, SUPER_ADMIN_EMAIL, supabase } from '../lib/supabase';
import { useOfflineSync, type OfflineSyncState } from '../hooks/useOfflineSync';
import type {
  AccessMode,
  Company,
  Lead,
  LeadStage,
  SalesRep,
  ToastMessage,
  WhatsAppTemplate
} from '../types/crm';

const DEMO_STORAGE_KEY = 'styleinn_crm_demo_state_v1';
const DEMO_FLAG_KEY = 'styleinn_crm_demo_active';

interface CRMContextValue {
  user: User | null;
  authLoading: boolean;
  dataLoading: boolean;
  isDemoMode: boolean;
  isSuperAdmin: boolean;
  accessMode: AccessMode;
  company: Company | null;
  salesReps: SalesRep[];
  leads: Lead[];
  templates: WhatsAppTemplate[];
  toasts: ToastMessage[];
  offlineSync: OfflineSyncState;
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  resetDemoData: () => void;
  signOut: () => Promise<void>;
  setAccessModeWithPin: (targetMode: AccessMode, pin?: string) => boolean;
  verifyOwnerPin: (pin: string) => boolean;
  refreshTenantData: () => Promise<void>;
  // CRUD
  saveLead: (leadInput: Partial<Lead> & { customer_name: string; phone: string }) => Promise<Lead | null>;
  updateLeadStage: (leadId: string, stage: LeadStage) => Promise<void>;
  updateLeadFollowUp: (leadId: string, nextDate: string | null) => Promise<void>;
  deleteLead: (leadId: string) => Promise<void>;
  saveSalesRep: (repInput: Partial<SalesRep> & { name: string }) => Promise<void>;
  deleteSalesRep: (repId: string) => Promise<void>;
  saveTemplate: (tplInput: Partial<WhatsAppTemplate> & { title: string; message_body: string }) => Promise<void>;
  deleteTemplate: (tplId: string) => Promise<void>;
  updateCompanyProfile: (updates: Partial<Company>) => Promise<void>;
  restoreFromBackupJson: (rawJson: string) => Promise<boolean>;
}

const CRMContext = createContext<CRMContextValue | null>(null);

function loadDemoFromStorage() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.company && Array.isArray(parsed?.leads) && Array.isArray(parsed?.salesReps)) {
        return parsed as {
          company: Company;
          salesReps: SalesRep[];
          leads: Lead[];
          templates: WhatsAppTemplate[];
        };
      }
    }
  } catch {
    // fallback to fresh demo data
  }
  const fresh = createDemoData();
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // ignore storage quota errors
  }
  return fresh;
}

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === 'true') {
      localStorage.setItem(DEMO_FLAG_KEY, 'true');
      return true;
    }
    if (!isSupabaseConfigured) {
      return true;
    }
    return localStorage.getItem(DEMO_FLAG_KEY) === 'true';
  });

  const [accessMode, setAccessMode] = useState<AccessMode>('owner');
  const [company, setCompany] = useState<Company | null>(null);
  const [salesReps, setSalesReps] = useState<SalesRep[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const offlineSync = useOfflineSync(isDemoMode);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = generateId();
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistDemo = useCallback(
    (next: { company: Company; salesReps: SalesRep[]; leads: Lead[]; templates: WhatsAppTemplate[] }) => {
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      void cacheTenantSnapshot(next);
    },
    []
  );

  // Sync URL ?demo=true
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === 'true') {
      localStorage.setItem(DEMO_FLAG_KEY, 'true');
      setIsDemoMode(true);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        const params = new URLSearchParams(window.location.search);
        if (params.get('demo') !== 'true') {
          setIsDemoMode(false);
          localStorage.removeItem(DEMO_FLAG_KEY);
        }
      }
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      if (session?.user) {
        setIsDemoMode(false);
        localStorage.removeItem(DEMO_FLAG_KEY);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const isSuperAdmin = useMemo(() => {
    if (isDemoMode) return false;
    return Boolean(user?.email && user.email.toLowerCase() === SUPER_ADMIN_EMAIL);
  }, [isDemoMode, user]);

  const refreshTenantData = useCallback(async () => {
    if (isDemoMode) {
      const demo = loadDemoFromStorage();
      setCompany(demo.company);
      setSalesReps(demo.salesReps);
      setLeads(demo.leads);
      setTemplates(demo.templates);
      void cacheTenantSnapshot(demo);
      return;
    }

    if (!user || !supabase) {
      setCompany(null);
      setSalesReps([]);
      setLeads([]);
      setTemplates([]);
      return;
    }

    setDataLoading(true);
    try {
      if (!navigator.onLine) {
        const cachedCompany = await offlineDb.companies.where('owner_user_id').equals(user.id).first();
        if (cachedCompany) {
          const [cachedReps, cachedLeads, cachedTpls] = await Promise.all([
            offlineDb.sales_reps.where('company_id').equals(cachedCompany.id).toArray(),
            offlineDb.leads.where('company_id').equals(cachedCompany.id).toArray(),
            offlineDb.whatsapp_templates.where('company_id').equals(cachedCompany.id).toArray()
          ]);
          setCompany(cachedCompany);
          setSalesReps(cachedReps);
          setLeads(cachedLeads);
          setTemplates(cachedTpls);
          setDataLoading(false);
          return;
        }
      }

      const { data: companyData, error: compErr } = await supabase
        .from('companies')
        .select('*')
        .eq('owner_user_id', user.id)
        .maybeSingle();

      if (compErr) {
        console.error('Error loading company:', compErr);
        showToast('Could not load company profile. Checking offline cache...', 'warning');
        return;
      }

      if (!companyData) {
        setCompany(null);
        setSalesReps([]);
        setLeads([]);
        setTemplates([]);
        return;
      }

      const comp = companyData as Company;
      const [repsRes, leadsRes, tplsRes] = await Promise.all([
        supabase.from('sales_reps').select('*').eq('company_id', comp.id).order('created_at', { ascending: true }),
        supabase.from('leads').select('*').eq('company_id', comp.id).order('updated_at', { ascending: false }),
        supabase.from('whatsapp_templates').select('*').eq('company_id', comp.id).order('created_at', { ascending: true })
      ]);

      const nextReps = (repsRes.data as SalesRep[] | null) ?? [];
      const nextLeads = (leadsRes.data as Lead[] | null) ?? [];
      const nextTpls = (tplsRes.data as WhatsAppTemplate[] | null) ?? [];

      setCompany(comp);
      setSalesReps(nextReps);
      setLeads(nextLeads);
      setTemplates(nextTpls);

      await cacheTenantSnapshot({
        company: comp,
        salesReps: nextReps,
        leads: nextLeads,
        templates: nextTpls
      });
    } finally {
      setDataLoading(false);
    }
  }, [isDemoMode, showToast, user]);

  useEffect(() => {
    void refreshTenantData();
  }, [refreshTenantData]);

  const enterDemoMode = useCallback(() => {
    localStorage.setItem(DEMO_FLAG_KEY, 'true');
    setIsDemoMode(true);
    setAccessMode('owner');
    const demo = loadDemoFromStorage();
    setCompany(demo.company);
    setSalesReps(demo.salesReps);
    setLeads(demo.leads);
    setTemplates(demo.templates);
    showToast('Welcome to Live Demo Mode — Al-Fatah Solar CRM', 'info');
  }, [showToast]);

  const exitDemoMode = useCallback(() => {
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createDemoData();
    setCompany(fresh.company);
    setSalesReps(fresh.salesReps);
    setLeads(fresh.leads);
    setTemplates(fresh.templates);
    persistDemo(fresh);
    showToast('Demo workspace reset to default sample data', 'info');
  }, [persistDemo, showToast]);

  const signOut = useCallback(async () => {
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setCompany(null);
    setSalesReps([]);
    setLeads([]);
    setTemplates([]);
    showToast('Signed out cleanly', 'info');
  }, [showToast]);

  const verifyOwnerPin = useCallback(
    (pin: string) => {
      const expected = company?.owner_pin || '1234';
      return pin.trim() === expected;
    },
    [company?.owner_pin]
  );

  const setAccessModeWithPin = useCallback(
    (targetMode: AccessMode, pin?: string): boolean => {
      if (targetMode === 'rep') {
        setAccessMode('rep');
        showToast('Switched to Sales Rep Mode (Restricted)', 'info');
        return true;
      }
      if (!pin || !verifyOwnerPin(pin)) {
        showToast('Incorrect Owner PIN. Try again.', 'error');
        return false;
      }
      setAccessMode('owner');
      showToast('Owner Mode unlocked', 'success');
      return true;
    },
    [showToast, verifyOwnerPin]
  );

  const saveLead = useCallback(
    async (leadInput: Partial<Lead> & { customer_name: string; phone: string }): Promise<Lead | null> => {
      if (!company) return null;
      const now = new Date().toISOString();
      const rep = salesReps.find((r) => r.id === leadInput.assigned_rep_id);
      const dealValue = Number(leadInput.deal_value_pkr ?? 0) || 0;
      const computedCommission =
        leadInput.commission_pkr !== undefined
          ? Number(leadInput.commission_pkr) || 0
          : rep
          ? Math.round((dealValue * rep.commission_percent) / 100)
          : 0;

      const isUpdate = Boolean(leadInput.id);
      const existing = isUpdate ? leads.find((l) => l.id === leadInput.id) : undefined;

      const record: Lead = {
        id: existing?.id || generateId(),
        company_id: company.id,
        assigned_rep_id: leadInput.assigned_rep_id ?? existing?.assigned_rep_id ?? null,
        customer_name: leadInput.customer_name.trim(),
        business_name: (leadInput.business_name ?? existing?.business_name ?? '').trim(),
        phone: leadInput.phone.trim(),
        email: (leadInput.email ?? existing?.email ?? '').trim(),
        city: (leadInput.city ?? existing?.city ?? company.city ?? '').trim(),
        source: leadInput.source ?? existing?.source ?? 'WhatsApp',
        interested_in: (leadInput.interested_in ?? existing?.interested_in ?? '').trim(),
        deal_value_pkr: dealValue,
        commission_pkr: computedCommission,
        stage: leadInput.stage ?? existing?.stage ?? 'new',
        next_followup_date:
          leadInput.next_followup_date !== undefined
            ? leadInput.next_followup_date
            : existing?.next_followup_date ?? null,
        notes: (leadInput.notes ?? existing?.notes ?? '').trim(),
        created_at: existing?.created_at ?? now,
        updated_at: now
      };

      const nextLeads = isUpdate
        ? leads.map((l) => (l.id === record.id ? record : l))
        : [record, ...leads];
      setLeads(nextLeads);

      if (isDemoMode) {
        persistDemo({ company, salesReps, leads: nextLeads, templates });
        showToast(isUpdate ? 'Lead updated' : 'New lead added to pipeline');
        return record;
      }

      await offlineDb.leads.put(record);
      if (supabase && navigator.onLine) {
        const { error } = await supabase.from('leads').upsert(record);
        if (error) {
          await enqueueSyncMutation({
            table: 'leads',
            action: 'upsert',
            recordId: record.id,
            payload: record as unknown as Record<string, unknown>
          });
          showToast('Saved offline — will sync automatically', 'warning');
          return record;
        }
      } else {
        await enqueueSyncMutation({
          table: 'leads',
          action: 'upsert',
          recordId: record.id,
          payload: record as unknown as Record<string, unknown>
        });
        showToast('Saved offline — queued for sync', 'info');
        return record;
      }

      showToast(isUpdate ? 'Lead updated' : 'New lead added to pipeline');
      return record;
    },
    [company, isDemoMode, leads, persistDemo, salesReps, showToast, templates]
  );

  const updateLeadStage = useCallback(
    async (leadId: string, stage: LeadStage) => {
      const target = leads.find((l) => l.id === leadId);
      if (!target) return;
      const rep = salesReps.find((r) => r.id === target.assigned_rep_id);
      const commission =
        target.commission_pkr > 0
          ? target.commission_pkr
          : rep
          ? Math.round((target.deal_value_pkr * rep.commission_percent) / 100)
          : 0;

      await saveLead({
        ...target,
        stage,
        commission_pkr: commission,
        next_followup_date: stage === 'won' || stage === 'lost' ? null : target.next_followup_date
      });
    },
    [leads, salesReps, saveLead]
  );

  const updateLeadFollowUp = useCallback(
    async (leadId: string, nextDate: string | null) => {
      const target = leads.find((l) => l.id === leadId);
      if (!target) return;
      await saveLead({
        ...target,
        next_followup_date: nextDate
      });
    },
    [leads, saveLead]
  );

  const deleteLead = useCallback(
    async (leadId: string) => {
      if (accessMode !== 'owner') {
        showToast('Owner PIN required to delete leads', 'error');
        return;
      }
      if (!company) return;
      const nextLeads = leads.filter((l) => l.id !== leadId);
      setLeads(nextLeads);

      if (isDemoMode) {
        persistDemo({ company, salesReps, leads: nextLeads, templates });
        showToast('Lead removed', 'info');
        return;
      }

      await offlineDb.leads.delete(leadId);
      if (supabase && navigator.onLine) {
        const { error } = await supabase.from('leads').delete().eq('id', leadId);
        if (error) {
          await enqueueSyncMutation({ table: 'leads', action: 'delete', recordId: leadId });
        }
      } else {
        await enqueueSyncMutation({ table: 'leads', action: 'delete', recordId: leadId });
      }
      showToast('Lead removed', 'info');
    },
    [accessMode, company, isDemoMode, leads, persistDemo, salesReps, showToast, templates]
  );

  const saveSalesRep = useCallback(
    async (repInput: Partial<SalesRep> & { name: string }) => {
      if (!company) return;
      const isUpdate = Boolean(repInput.id);
      const existing = isUpdate ? salesReps.find((r) => r.id === repInput.id) : undefined;
      const record: SalesRep = {
        id: existing?.id || generateId(),
        company_id: company.id,
        name: repInput.name.trim(),
        phone: (repInput.phone ?? existing?.phone ?? '').trim(),
        commission_percent: Number(repInput.commission_percent ?? existing?.commission_percent ?? 10),
        is_active: repInput.is_active ?? existing?.is_active ?? true,
        created_at: existing?.created_at ?? new Date().toISOString()
      };

      const nextReps = isUpdate
        ? salesReps.map((r) => (r.id === record.id ? record : r))
        : [...salesReps, record];
      setSalesReps(nextReps);

      if (isDemoMode) {
        persistDemo({ company, salesReps: nextReps, leads, templates });
        showToast(isUpdate ? 'Sales rep updated' : 'Sales rep added');
        return;
      }

      await offlineDb.sales_reps.put(record);
      if (supabase && navigator.onLine) {
        const { error } = await supabase.from('sales_reps').upsert(record);
        if (error) {
          await enqueueSyncMutation({
            table: 'sales_reps',
            action: 'upsert',
            recordId: record.id,
            payload: record as unknown as Record<string, unknown>
          });
        }
      } else {
        await enqueueSyncMutation({
          table: 'sales_reps',
          action: 'upsert',
          recordId: record.id,
          payload: record as unknown as Record<string, unknown>
        });
      }
      showToast(isUpdate ? 'Sales rep updated' : 'Sales rep added');
    },
    [company, isDemoMode, leads, persistDemo, salesReps, showToast, templates]
  );

  const deleteSalesRep = useCallback(
    async (repId: string) => {
      if (!company) return;
      const nextReps = salesReps.filter((r) => r.id !== repId);
      setSalesReps(nextReps);
      if (isDemoMode) {
        persistDemo({ company, salesReps: nextReps, leads, templates });
        showToast('Sales rep removed', 'info');
        return;
      }
      await offlineDb.sales_reps.delete(repId);
      if (supabase && navigator.onLine) {
        await supabase.from('sales_reps').delete().eq('id', repId);
      } else {
        await enqueueSyncMutation({ table: 'sales_reps', action: 'delete', recordId: repId });
      }
      showToast('Sales rep removed', 'info');
    },
    [company, isDemoMode, leads, persistDemo, salesReps, showToast, templates]
  );

  const saveTemplate = useCallback(
    async (tplInput: Partial<WhatsAppTemplate> & { title: string; message_body: string }) => {
      if (!company) return;
      const isUpdate = Boolean(tplInput.id);
      const existing = isUpdate ? templates.find((t) => t.id === tplInput.id) : undefined;
      const record: WhatsAppTemplate = {
        id: existing?.id || generateId(),
        company_id: company.id,
        title: tplInput.title.trim(),
        message_body: tplInput.message_body.trim(),
        created_at: existing?.created_at ?? new Date().toISOString()
      };

      const nextTemplates = isUpdate
        ? templates.map((t) => (t.id === record.id ? record : t))
        : [...templates, record];
      setTemplates(nextTemplates);

      if (isDemoMode) {
        persistDemo({ company, salesReps, leads, templates: nextTemplates });
        showToast(isUpdate ? 'Template updated' : 'WhatsApp template saved');
        return;
      }

      await offlineDb.whatsapp_templates.put(record);
      if (supabase && navigator.onLine) {
        const { error } = await supabase.from('whatsapp_templates').upsert(record);
        if (error) {
          await enqueueSyncMutation({
            table: 'whatsapp_templates',
            action: 'upsert',
            recordId: record.id,
            payload: record as unknown as Record<string, unknown>
          });
        }
      } else {
        await enqueueSyncMutation({
          table: 'whatsapp_templates',
          action: 'upsert',
          recordId: record.id,
          payload: record as unknown as Record<string, unknown>
        });
      }
      showToast(isUpdate ? 'Template updated' : 'WhatsApp template saved');
    },
    [company, isDemoMode, leads, persistDemo, salesReps, showToast, templates]
  );

  const deleteTemplate = useCallback(
    async (tplId: string) => {
      if (!company) return;
      const nextTemplates = templates.filter((t) => t.id !== tplId);
      setTemplates(nextTemplates);
      if (isDemoMode) {
        persistDemo({ company, salesReps, leads, templates: nextTemplates });
        showToast('Template deleted', 'info');
        return;
      }
      await offlineDb.whatsapp_templates.delete(tplId);
      if (supabase && navigator.onLine) {
        await supabase.from('whatsapp_templates').delete().eq('id', tplId);
      } else {
        await enqueueSyncMutation({ table: 'whatsapp_templates', action: 'delete', recordId: tplId });
      }
      showToast('Template deleted', 'info');
    },
    [company, isDemoMode, leads, persistDemo, salesReps, showToast, templates]
  );

  const updateCompanyProfile = useCallback(
    async (updates: Partial<Company>) => {
      if (!company) return;
      const updated: Company = { ...company, ...updates };
      setCompany(updated);

      if (isDemoMode) {
        persistDemo({ company: updated, salesReps, leads, templates });
        showToast('Company settings saved');
        return;
      }

      await offlineDb.companies.put(updated);
      if (supabase && navigator.onLine) {
        const { error } = await supabase.from('companies').update(updates).eq('id', company.id);
        if (error) {
          await enqueueSyncMutation({
            table: 'companies',
            action: 'upsert',
            recordId: updated.id,
            payload: updated as unknown as Record<string, unknown>
          });
        }
      } else {
        await enqueueSyncMutation({
          table: 'companies',
          action: 'upsert',
          recordId: updated.id,
          payload: updated as unknown as Record<string, unknown>
        });
      }
      showToast('Company settings saved');
    },
    [company, isDemoMode, leads, persistDemo, salesReps, showToast, templates]
  );

  const restoreFromBackupJson = useCallback(
    async (rawJson: string): Promise<boolean> => {
      try {
        const parsed = JSON.parse(rawJson);
        if (!parsed || !Array.isArray(parsed.leads) || !Array.isArray(parsed.salesReps)) {
          showToast('Invalid backup JSON format', 'error');
          return false;
        }
        const targetCompany: Company = parsed.company
          ? { ...company, ...parsed.company, id: company?.id || parsed.company.id }
          : company!;

        const restoredReps: SalesRep[] = parsed.salesReps.map((r: SalesRep) => ({
          ...r,
          company_id: targetCompany.id
        }));
        const restoredLeads: Lead[] = parsed.leads.map((l: Lead) => ({
          ...l,
          company_id: targetCompany.id
        }));
        const restoredTemplates: WhatsAppTemplate[] = Array.isArray(parsed.templates)
          ? parsed.templates.map((t: WhatsAppTemplate) => ({
              ...t,
              company_id: targetCompany.id
            }))
          : templates;

        setCompany(targetCompany);
        setSalesReps(restoredReps);
        setLeads(restoredLeads);
        setTemplates(restoredTemplates);

        if (isDemoMode) {
          persistDemo({
            company: targetCompany,
            salesReps: restoredReps,
            leads: restoredLeads,
            templates: restoredTemplates
          });
        } else {
          await cacheTenantSnapshot({
            company: targetCompany,
            salesReps: restoredReps,
            leads: restoredLeads,
            templates: restoredTemplates
          });
          if (supabase && navigator.onLine) {
            if (restoredReps.length > 0) await supabase.from('sales_reps').upsert(restoredReps);
            if (restoredLeads.length > 0) await supabase.from('leads').upsert(restoredLeads);
            if (restoredTemplates.length > 0) await supabase.from('whatsapp_templates').upsert(restoredTemplates);
          }
        }

        showToast(`Restored ${restoredLeads.length} leads and ${restoredReps.length} reps`, 'success');
        return true;
      } catch {
        showToast('Failed to parse backup file', 'error');
        return false;
      }
    },
    [company, isDemoMode, persistDemo, showToast, templates]
  );

  const value = useMemo<CRMContextValue>(
    () => ({
      user,
      authLoading,
      dataLoading,
      isDemoMode,
      isSuperAdmin,
      accessMode,
      company,
      salesReps,
      leads,
      templates,
      toasts,
      offlineSync,
      showToast,
      dismissToast,
      enterDemoMode,
      exitDemoMode,
      resetDemoData,
      signOut,
      setAccessModeWithPin,
      verifyOwnerPin,
      refreshTenantData,
      saveLead,
      updateLeadStage,
      updateLeadFollowUp,
      deleteLead,
      saveSalesRep,
      deleteSalesRep,
      saveTemplate,
      deleteTemplate,
      updateCompanyProfile,
      restoreFromBackupJson
    }),
    [
      accessMode,
      authLoading,
      company,
      dataLoading,
      deleteLead,
      deleteSalesRep,
      deleteTemplate,
      dismissToast,
      enterDemoMode,
      exitDemoMode,
      isDemoMode,
      isSuperAdmin,
      leads,
      offlineSync,
      refreshTenantData,
      resetDemoData,
      restoreFromBackupJson,
      salesReps,
      saveLead,
      saveSalesRep,
      saveTemplate,
      setAccessModeWithPin,
      showToast,
      signOut,
      templates,
      toasts,
      updateCompanyProfile,
      updateLeadFollowUp,
      updateLeadStage,
      user,
      verifyOwnerPin
    ]
  );

  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
};

export function useCRM(): CRMContextValue {
  const ctx = useContext(CRMContext);
  if (!ctx) {
    throw new Error('useCRM must be used within CRMProvider');
  }
  return ctx;
}
