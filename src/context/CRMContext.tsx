import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  type User
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { createDemoData } from '../lib/demoData';
import { generateId } from '../lib/formatters';
import { cacheTenantSnapshot, enqueueSyncMutation, offlineDb } from '../lib/offlineDb';
import { auth, CRM_COLLECTIONS, db, isFirebaseConfigured, SUPER_ADMIN_EMAIL } from '../lib/firebase';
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
    // ignore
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
    if (!isFirebaseConfigured) {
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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === 'true') {
      localStorage.setItem(DEMO_FLAG_KEY, 'true');
      setIsDemoMode(true);
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const params = new URLSearchParams(window.location.search);
        if (params.get('demo') !== 'true') {
          setIsDemoMode(false);
          localStorage.removeItem(DEMO_FLAG_KEY);
        }
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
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

    if (!user || !db) {
      setCompany(null);
      setSalesReps([]);
      setLeads([]);
      setTemplates([]);
      return;
    }

    setDataLoading(true);
    try {
      if (!navigator.onLine) {
        const cachedCompany = await offlineDb.companies.where('owner_user_id').equals(user.uid).first();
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

      const compSnap = await getDocs(
        query(collection(db, CRM_COLLECTIONS.companies), where('owner_user_id', '==', user.uid))
      );

      let comp: Company | null = null;
      if (!compSnap.empty) {
        const docSnap = compSnap.docs[0];
        comp = { ...(docSnap.data() as Company), id: docSnap.id };
      } else if (user.email?.toLowerCase() === SUPER_ADMIN_EMAIL) {
        // Auto-initialize Style Inn's own workspace for Super Admin if none exists yet
        const defaultComp: Company = {
          id: `styleinn-hq-${user.uid.slice(0, 8)}`,
          owner_user_id: user.uid,
          name: 'Style Inn HQ',
          owner_name: user.displayName || 'Javed Iqbal',
          owner_email: user.email,
          phone: '+92 300 1234567',
          address: 'Lahore, Pakistan',
          city: 'Lahore',
          logo_url: null,
          owner_pin: '1234',
          is_active: true,
          created_at: new Date().toISOString()
        };
        try {
          await setDoc(doc(db, CRM_COLLECTIONS.companies, defaultComp.id), defaultComp);
          comp = defaultComp;
        } catch (err) {
          console.warn('Could not auto-create Style Inn HQ doc:', err);
        }
      }

      if (!comp) {
        setCompany(null);
        setSalesReps([]);
        setLeads([]);
        setTemplates([]);
        return;
      }

      const [repsSnap, leadsSnap, tplsSnap] = await Promise.all([
        getDocs(query(collection(db, CRM_COLLECTIONS.sales_reps), where('company_id', '==', comp.id))),
        getDocs(query(collection(db, CRM_COLLECTIONS.leads), where('company_id', '==', comp.id))),
        getDocs(query(collection(db, CRM_COLLECTIONS.whatsapp_templates), where('company_id', '==', comp.id)))
      ]);

      const nextReps = repsSnap.docs
        .map((d) => ({ ...(d.data() as SalesRep), id: d.id }))
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      const nextLeads = leadsSnap.docs
        .map((d) => ({ ...(d.data() as Lead), id: d.id }))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      const nextTpls = tplsSnap.docs
        .map((d) => ({ ...(d.data() as WhatsAppTemplate), id: d.id }))
        .sort((a, b) => a.created_at.localeCompare(b.created_at));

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
    } catch (err) {
      console.error('Firestore load error:', err);
      showToast('Could not load Firestore data. Checking offline cache...', 'warning');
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
    if (auth) {
      await firebaseSignOut(auth);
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
      if (db && navigator.onLine) {
        try {
          await setDoc(doc(db, CRM_COLLECTIONS.leads, record.id), record, { merge: true });
        } catch {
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
      if (db && navigator.onLine) {
        try {
          await deleteDoc(doc(db, CRM_COLLECTIONS.leads, leadId));
        } catch {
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
      if (db && navigator.onLine) {
        try {
          await setDoc(doc(db, CRM_COLLECTIONS.sales_reps, record.id), record, { merge: true });
        } catch {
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
      if (db && navigator.onLine) {
        try {
          await deleteDoc(doc(db, CRM_COLLECTIONS.sales_reps, repId));
        } catch {
          await enqueueSyncMutation({ table: 'sales_reps', action: 'delete', recordId: repId });
        }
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
      if (db && navigator.onLine) {
        try {
          await setDoc(doc(db, CRM_COLLECTIONS.whatsapp_templates, record.id), record, { merge: true });
        } catch {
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
      if (db && navigator.onLine) {
        try {
          await deleteDoc(doc(db, CRM_COLLECTIONS.whatsapp_templates, tplId));
        } catch {
          await enqueueSyncMutation({ table: 'whatsapp_templates', action: 'delete', recordId: tplId });
        }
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
      if (db && navigator.onLine) {
        try {
          await updateDoc(doc(db, CRM_COLLECTIONS.companies, company.id), updates as Record<string, unknown>);
        } catch {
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
          if (db && navigator.onLine) {
            await Promise.all([
              ...restoredReps.map((r) => setDoc(doc(db!, CRM_COLLECTIONS.sales_reps, r.id), r, { merge: true })),
              ...restoredLeads.map((l) => setDoc(doc(db!, CRM_COLLECTIONS.leads, l.id), l, { merge: true })),
              ...restoredTemplates.map((t) =>
                setDoc(doc(db!, CRM_COLLECTIONS.whatsapp_templates, t.id), t, { merge: true })
              )
            ]);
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
