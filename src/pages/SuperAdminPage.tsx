import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Copy,
  Check,
  KeyRound,
  MessageCircle,
  Power,
  RefreshCw,
  Wand2,
  X,
  Building2,
  BookOpen,
  FileText,
  Image as ImageIcon,
  Send,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { sendPasswordResetEmail } from 'firebase/auth';
import { collection, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import {
  buildWhatsAppUrl,
  formatDisplayDate,
  generateId,
  generateStrongPassword
} from '../lib/formatters';
import {
  buildRomanUrduWhatsAppGuide,
  exportRomanUrduGuidePdf,
  exportRomanUrduGuidePng,
  ROMAN_URDU_ADVANTAGES,
  ROMAN_URDU_FEATURES,
  ROMAN_URDU_USER_GUIDE
} from '../lib/romanUrduGuide';
import {
  auth,
  CRM_COLLECTIONS,
  db,
  isFirebaseConfigured,
  provisionClientAuthZeroLogout,
  SUPER_ADMIN_EMAIL
} from '../lib/firebase';
import type { Company } from '../types/crm';

interface ProvisionedCredentials {
  companyName: string;
  ownerName: string;
  phone: string;
  email: string;
  password: string;
  appUrl: string;
}

export const SuperAdminPage: React.FC = () => {
  const { isSuperAdmin, showToast } = useCRM();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Add New Client Company Form State
  const [companyName, setCompanyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [city, setCity] = useState('Lahore');
  const [phone, setPhone] = useState('+92 ');
  const [isActive, setIsActive] = useState(true);
  const [clientEmail, setClientEmail] = useState('');
  const [assignPassword, setAssignPassword] = useState('');
  const [creating, setCreating] = useState(false);

  // Success Credential Card
  const [provisioned, setProvisioned] = useState<ProvisionedCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  // Roman Urdu Client Guide & Sales Kit state
  const [guideOpen, setGuideOpen] = useState(true);
  const [guideTab, setGuideTab] = useState<'advantages' | 'features' | 'guide'>('advantages');
  const [customSharePhone, setCustomSharePhone] = useState('');
  const [customShareName, setCustomShareName] = useState('');
  const [guideCopied, setGuideCopied] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);

  const loadCompanies = useCallback(async () => {
    if (!isFirebaseConfigured || !db) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, CRM_COLLECTIONS.companies));
      const rows = snap.docs
        .map((d) => ({ ...(d.data() as Company), id: d.id }))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      setCompanies(rows);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load companies';
      showToast(`Failed to load companies: ${msg}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isSuperAdmin) {
      void loadCompanies();
    } else {
      setLoading(false);
    }
  }, [isSuperAdmin, loadCompanies]);

  if (!isSuperAdmin) {
    return (
      <div className="bg-white border border-[#E7E2DA] rounded-2xl p-8 max-w-lg mx-auto text-center shadow-editorial mt-8">
        <ShieldCheck className="w-10 h-10 text-[#DC2626] mx-auto mb-3" />
        <h2 className="font-heading text-xl font-bold text-[#141619]">Super Admin Access Only</h2>
        <p className="text-sm text-[#5B616A] mt-2">
          This provisioning console is restricted to <span className="font-mono-num font-semibold">{SUPER_ADMIN_EMAIL}</span>.
        </p>
      </div>
    );
  }

  const handleAutoGeneratePassword = () => {
    setAssignPassword(generateStrongPassword(12));
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    if (!companyName.trim() || !ownerName.trim() || !clientEmail.trim() || assignPassword.length < 6) {
      showToast('Please complete all required fields (password min 6 chars).', 'error');
      return;
    }

    setCreating(true);
    try {
      // Zero-Logout Provisioning: secondary ephemeral Firebase App instance
      const { uid } = await provisionClientAuthZeroLogout(clientEmail.trim(), assignPassword);

      const companyId = generateId();
      const now = new Date().toISOString();
      const newCompany: Company = {
        id: companyId,
        owner_user_id: uid,
        name: companyName.trim(),
        owner_name: ownerName.trim(),
        owner_email: clientEmail.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: city.trim(),
        logo_url: null,
        owner_pin: '1234',
        is_active: isActive,
        created_at: now
      };

      await setDoc(doc(db, CRM_COLLECTIONS.companies, companyId), newCompany);

      // Seed 4 default WhatsApp templates for the new company
      const defaultTemplates = [
        {
          title: 'Intro',
          message_body: `Assalam-o-Alaikum {name}! Thank you for contacting ${newCompany.name}. We received your inquiry for {business} and would love to share tailored options with you. When is a good time for a quick 5-minute call?`
        },
        {
          title: 'Send Demo',
          message_body: `Assalam-o-Alaikum {name}, here is the quick walkthrough & brochure for {business} as discussed. Please let us know if you would like to schedule a live site visit or online demo this week.`
        },
        {
          title: 'Gentle Follow-Up',
          message_body: `Assalam-o-Alaikum {name}, hope you are doing well! Just following up on our recent conversation regarding {business}. Let us know if you have any questions — happy to help.`
        },
        {
          title: 'Quotation Reminder',
          message_body: `Assalam-o-Alaikum {name}, sharing a quick reminder regarding the proposal we sent for {business}. Pricing is valid this week — let us know if you would like us to lock in your slot.`
        }
      ];

      await Promise.all(
        defaultTemplates.map((tpl) => {
          const tplId = generateId();
          return setDoc(doc(db!, CRM_COLLECTIONS.whatsapp_templates, tplId), {
            id: tplId,
            company_id: companyId,
            title: tpl.title,
            message_body: tpl.message_body,
            created_at: now
          });
        })
      );

      setCompanies((prev) => [newCompany, ...prev]);
      setProvisioned({
        companyName: newCompany.name,
        ownerName: newCompany.owner_name,
        phone: newCompany.phone,
        email: clientEmail.trim(),
        password: assignPassword,
        appUrl: 'https://crm.styleinn.co.uk'
      });

      setModalOpen(false);
      setCompanyName('');
      setOwnerName('');
      setCity('Lahore');
      setPhone('+92 ');
      setIsActive(true);
      setClientEmail('');
      setAssignPassword('');
      showToast('Client company provisioned in Firebase! Super Admin session remained active.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Provisioning failed.';
      showToast(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (comp: Company) => {
    if (!db) return;
    const nextState = !comp.is_active;
    try {
      await updateDoc(doc(db, CRM_COLLECTIONS.companies, comp.id), { is_active: nextState });
      setCompanies((prev) => prev.map((c) => (c.id === comp.id ? { ...c, is_active: nextState } : c)));
      showToast(`${comp.name} is now ${nextState ? 'Active' : 'Suspended'}`, 'info');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleResetClientPassword = async (comp: Company) => {
    if (!auth) return;
    const targetEmail = comp.owner_email || window.prompt(`Enter login email for ${comp.name}:`);
    if (!targetEmail) return;
    try {
      await sendPasswordResetEmail(auth, targetEmail.trim(), {
        url: `${window.location.origin}/reset-password`
      });
      showToast(`Password reset email sent to ${targetEmail}`, 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to send reset email', 'error');
    }
  };

  const buildCredentialsMessage = (creds: ProvisionedCredentials) =>
    [
      `Assalam-o-Alaikum ${creds.ownerName}!`,
      `Your *StyleInn Sales CRM* workspace for *${creds.companyName}* is live and ready.`,
      ``,
      `App URL: ${creds.appUrl}`,
      `Login Email: ${creds.email}`,
      `Temporary Password: ${creds.password}`,
      `Default Owner PIN: 1234`,
      ``,
      `You can install it directly on Android, iPhone, or Desktop from the browser menu. Welcome aboard!`
    ].join('\n');

  const handleCopyCredentials = async () => {
    if (!provisioned) return;
    await navigator.clipboard.writeText(buildCredentialsMessage(provisioned));
    setCopied(true);
    showToast('Login details copied for WhatsApp!');
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleShareGuideWhatsApp = (targetPhone?: string, targetName?: string) => {
    const msg = buildRomanUrduWhatsAppGuide(targetName || customShareName.trim() || undefined);
    const url = buildWhatsAppUrl(targetPhone ?? customSharePhone.trim(), msg);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyGuideText = async () => {
    const msg = buildRomanUrduWhatsAppGuide(customShareName.trim() || undefined);
    await navigator.clipboard.writeText(msg);
    setGuideCopied(true);
    showToast('Roman Urdu Guide copied for WhatsApp!');
    window.setTimeout(() => setGuideCopied(false), 2500);
  };

  const handleDownloadGuidePng = async () => {
    setDownloadingPng(true);
    try {
      await exportRomanUrduGuidePng();
      showToast('Roman Urdu WhatsApp Card (HD PNG) downloaded');
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleDownloadGuidePdf = () => {
    exportRomanUrduGuidePdf();
    showToast('Roman Urdu A4 PDF Brochure & User Guide downloaded');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            Style Inn Super Admin Console
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#141619] mt-1">
            Client Companies &amp; Provisioning
          </h1>
          <p className="text-sm text-[#5B616A] mt-0.5">
            Create multi-tenant client accounts without losing your Super Admin session.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadCompanies()}
            className="h-11 px-4 rounded-xl bg-white border border-[#E7E2DA] text-sm font-semibold text-[#141619] hover:bg-[#FAF8F5] flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add New Client Company
          </button>
        </div>
      </div>

      {/* Client Ready — Copy Login Details for WhatsApp Card */}
      {provisioned && (
        <div className="bg-white border-2 border-[#0F766E] rounded-2xl p-5 shadow-editorial space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-[#0F766E] text-xs font-bold">
                <Check className="w-3.5 h-3.5" />
                Client Ready — Copy Login Details for WhatsApp
              </div>
              <h3 className="font-heading text-lg font-bold text-[#141619] mt-2">
                {provisioned.companyName} ({provisioned.ownerName})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setProvisioned(null)}
              className="touch-target flex items-center justify-center text-[#5B616A] hover:text-[#141619]"
              aria-label="Dismiss card"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FAF8F5] border border-[#E7E2DA] rounded-xl p-4 text-sm">
            <div>
              <div className="text-[11px] font-semibold uppercase text-[#5B616A]">App URL</div>
              <div className="font-mono-num font-bold text-[#141619] mt-0.5">crm.styleinn.co.uk</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-[#5B616A]">Client Email</div>
              <div className="font-mono-num font-bold text-[#141619] mt-0.5 break-all">{provisioned.email}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-[#5B616A]">Assigned Password</div>
              <div className="font-mono-num font-bold text-[#0F766E] mt-0.5">{provisioned.password}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopyCredentials}
              className="h-11 px-4 rounded-xl bg-[#141619] hover:bg-black text-white text-sm font-semibold flex items-center gap-2"
            >
              {copied ? <Check className="w-4 h-4 text-[#5EEAD4]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied to Clipboard' : 'Copy WhatsApp Message'}
            </button>
            <a
              href={buildWhatsAppUrl(provisioned.phone, buildCredentialsMessage(provisioned))}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Send Login on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => handleShareGuideWhatsApp(provisioned.phone, provisioned.ownerName)}
              className="h-11 px-4 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E7E2DA] text-[#141619] text-sm font-semibold flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-[#0F766E]" />
              Send Roman Urdu Guide
            </button>
          </div>
        </div>
      )}

      {/* Companies Table */}
      <div className="bg-white border border-[#E7E2DA] rounded-2xl shadow-editorial overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F5] border-b border-[#E7E2DA] text-xs uppercase tracking-wider text-[#5B616A]">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Company</th>
                <th className="py-3.5 px-4 font-semibold">Owner &amp; Contact</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold">Created</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2DA]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#5B616A]">
                    Loading client companies...
                  </td>
                </tr>
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#5B616A]">
                    No client companies provisioned yet. Click &ldquo;Add New Client Company&rdquo; to onboard your first client.
                  </td>
                </tr>
              ) : (
                companies.map((comp) => (
                  <tr key={comp.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-[#141619]">{comp.name}</div>
                          <div className="text-xs text-[#5B616A]">{comp.city || comp.address || 'Pakistan'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#141619]">{comp.owner_name}</div>
                      <div className="text-xs font-mono-num text-[#5B616A]">{comp.phone}</div>
                      {comp.owner_email && (
                        <div className="text-xs text-[#5B616A]">{comp.owner_email}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                          comp.is_active
                            ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                            : 'bg-red-50 text-[#DC2626] border-red-200'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${comp.is_active ? 'bg-[#0F766E]' : 'bg-[#DC2626]'}`} />
                        {comp.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-xs text-[#5B616A]">
                      {formatDisplayDate(comp.created_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(comp)}
                          className="h-9 px-3 rounded-lg border border-[#E7E2DA] bg-white hover:bg-[#FAF8F5] text-xs font-semibold text-[#141619] inline-flex items-center gap-1.5"
                        >
                          <Power className="w-3.5 h-3.5" />
                          {comp.is_active ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleResetClientPassword(comp)}
                          className="h-9 px-3 rounded-lg border border-[#E7E2DA] bg-white hover:bg-[#FAF8F5] text-xs font-semibold text-[#141619] inline-flex items-center gap-1.5"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#D97706]" />
                          Reset Password
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareGuideWhatsApp(comp.phone, comp.owner_name)}
                          className="h-9 px-3 rounded-lg border border-[#E7E2DA] bg-white hover:bg-[#FAF8F5] text-xs font-semibold text-[#0F766E] inline-flex items-center gap-1.5"
                          title="Send Roman Urdu Features & User Guide on WhatsApp"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Send Guide
                        </button>
                        <a
                          href={buildWhatsAppUrl(
                            comp.phone,
                            `Assalam-o-Alaikum ${comp.owner_name}, checking in from Style Inn CRM Support regarding ${comp.name}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Roman Urdu Client Sales Kit, Features & User Guide */}
      <section className="bg-white border border-[#E7E2DA] rounded-2xl shadow-editorial overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#E7E2DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAF8F5]/70">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0F766E] text-[#FAF8F5] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                Client Onboarding &amp; Sales Pitch Kit
              </div>
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[#141619]">
                Roman Urdu Advantages, Features &amp; User Guide
              </h2>
              <p className="text-xs text-[#5B616A] mt-0.5">
                Kisi bhi naye client ya partner ko seedha WhatsApp par bhejein, ya HD PNG Card / A4 PDF download karein.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            className="h-10 px-3.5 rounded-xl bg-white border border-[#E7E2DA] text-xs font-semibold text-[#141619] inline-flex items-center gap-1.5 self-start sm:self-center"
          >
            {guideOpen ? (
              <>
                Hide Preview <ChevronUp className="w-4 h-4" />
              </>
            ) : (
              <>
                Show Preview <ChevronDown className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        {/* Quick Share & Download Controls */}
        <div className="p-5 sm:p-6 border-b border-[#E7E2DA] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={customShareName}
              onChange={(e) => setCustomShareName(e.target.value)}
              placeholder="Client Name (optional, e.g. Tariq Sahab)"
              className="sm:col-span-4 h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            />
            <input
              type="tel"
              value={customSharePhone}
              onChange={(e) => setCustomSharePhone(e.target.value)}
              placeholder="WhatsApp Number (optional, e.g. +92 300 1234567)"
              className="sm:col-span-5 h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            />
            <button
              type="button"
              onClick={() => handleShareGuideWhatsApp()}
              className="sm:col-span-3 h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              Share on WhatsApp
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadGuidePdf}
              className="h-11 px-4 rounded-xl bg-[#141619] hover:bg-black text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Download A4 PDF Guide
            </button>
            <button
              type="button"
              disabled={downloadingPng}
              onClick={() => void handleDownloadGuidePng()}
              className="h-11 px-4 rounded-xl bg-[#FAF8F5] hover:bg-[#F1ECE4] border border-[#E7E2DA] text-[#141619] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"
            >
              <ImageIcon className="w-4 h-4 text-[#0F766E]" />
              {downloadingPng ? 'Rendering Card...' : 'Download WhatsApp Card (HD PNG)'}
            </button>
            <button
              type="button"
              onClick={() => void handleCopyGuideText()}
              className="h-11 px-4 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E7E2DA] text-[#141619] text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              {guideCopied ? <Check className="w-4 h-4 text-[#0F766E]" /> : <Copy className="w-4 h-4 text-[#5B616A]" />}
              {guideCopied ? 'Roman Urdu Text Copied' : 'Copy WhatsApp Text'}
            </button>
          </div>
        </div>

        {/* Clean Tabbed Roman Urdu Preview */}
        {guideOpen && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'advantages', label: '1. Khaas Faiday (Advantages)' },
                { id: 'features', label: '2. Mukammal Features' },
                { id: 'guide', label: '3. Step-by-Step User Guide' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGuideTab(t.id as 'advantages' | 'features' | 'guide')}
                  className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    guideTab === t.id
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#FAF8F5] text-[#5B616A] border border-[#E7E2DA] hover:text-[#141619]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {guideTab === 'advantages' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {ROMAN_URDU_ADVANTAGES.map((item) => (
                  <div
                    key={item.title}
                    className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] space-y-1.5"
                  >
                    <div className="font-heading font-bold text-sm text-[#0F766E]">{item.title}</div>
                    <p className="text-xs text-[#5B616A] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {guideTab === 'features' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ROMAN_URDU_FEATURES.map((feat) => (
                  <div
                    key={feat.module}
                    className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] space-y-1.5"
                  >
                    <div className="font-heading font-bold text-sm text-[#141619]">{feat.module}</div>
                    <p className="text-xs text-[#5B616A] leading-relaxed">{feat.details}</p>
                  </div>
                ))}
              </div>
            )}

            {guideTab === 'guide' && (
              <div className="space-y-3">
                {ROMAN_URDU_USER_GUIDE.map((section) => (
                  <div
                    key={section.step}
                    className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] space-y-2"
                  >
                    <div className="font-heading font-bold text-sm text-[#141619]">{section.step}</div>
                    <ul className="space-y-1 text-xs text-[#5B616A] list-disc pl-4 leading-relaxed">
                      {section.points.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Add New Client Company Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141619]/45 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="bg-white border border-[#E7E2DA] rounded-t-2xl sm:rounded-2xl max-w-xl w-full shadow-editorial max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7E2DA]">
              <div>
                <h3 className="font-heading text-lg font-bold text-[#141619]">Add New Client Company</h3>
                <p className="text-xs text-[#5B616A]">Zero-logout provisioning via ephemeral Firebase Auth instance (styleinn-97062).</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="touch-target flex items-center justify-center text-[#5B616A] hover:text-[#141619]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#5B616A] mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. PakSun Energy Systems"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B616A] mb-1">Owner Name *</label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Imran Siddiqui"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B616A] mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lahore"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B616A] mb-1">WhatsApp Phone *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                </div>
                <div className="flex items-center justify-between px-3.5 h-11 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] self-end">
                  <span className="text-xs font-semibold text-[#141619]">Active Status</span>
                  <button
                    type="button"
                    onClick={() => setIsActive((v) => !v)}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                      isActive ? 'bg-[#0F766E]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        isActive ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Client Login Credentials Section */}
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  Client Login Credentials
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B616A] mb-1">Client Login Email *</label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="owner@clientcompany.pk"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#5B616A]">Assign Password *</label>
                    <button
                      type="button"
                      onClick={handleAutoGeneratePassword}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] hover:underline"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Auto-Generate Strong Password
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={assignPassword}
                    onChange={(e) => setAssignPassword(e.target.value)}
                    placeholder="Click Auto-Generate or type password"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-white text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 h-11 rounded-xl border border-[#E7E2DA] text-sm font-semibold text-[#141619] hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 h-11 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {creating ? 'Provisioning...' : 'Create Client & Generate Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
