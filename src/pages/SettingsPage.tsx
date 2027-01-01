import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Building2,
  Users,
  MessageSquareText,
  DatabaseBackup,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Save
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { exportCsv, exportFullJsonBackup } from '../lib/exportEngine';
import { formatPKR, getTodayISO } from '../lib/formatters';
import { PinModal } from '../components/PinModal';

export const SettingsPage: React.FC = () => {
  const {
    company,
    salesReps,
    leads,
    templates,
    accessMode,
    isDemoMode,
    updateCompanyProfile,
    saveSalesRep,
    deleteSalesRep,
    saveTemplate,
    deleteTemplate,
    restoreFromBackupJson,
    resetDemoData,
    showToast
  } = useCRM();

  const [pinModalOpen, setPinModalOpen] = useState(false);

  // Company profile form
  const [compName, setCompName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [ownerPin, setOwnerPin] = useState('1234');

  // New Rep form
  const [repName, setRepName] = useState('');
  const [repPhone, setRepPhone] = useState('+92 ');
  const [repCommission, setRepCommission] = useState('10');

  // New Template form
  const [tplTitle, setTplTitle] = useState('');
  const [tplBody, setTplBody] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!company) return;
    setCompName(company.name);
    setOwnerName(company.owner_name);
    setPhone(company.phone);
    setAddress(company.address);
    setOwnerPin(company.owner_pin || '1234');
  }, [company]);

  if (accessMode !== 'owner') {
    return (
      <div className="bg-white border border-[#E7E2DA] rounded-2xl p-8 sm:p-10 max-w-lg mx-auto text-center shadow-editorial mt-8 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-[#D97706] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-heading text-xl font-bold text-[#141619]">Owner Settings Locked</h2>
        <p className="text-sm text-[#5B616A] leading-relaxed">
          Company profile, sales rep commissions, WhatsApp templates, and full data backups require{' '}
          <strong>Owner Mode</strong>.
        </p>
        <button
          type="button"
          onClick={() => setPinModalOpen(true)}
          className="h-11 px-6 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold"
        >
          Unlock with Owner PIN
        </button>
        <PinModal isOpen={pinModalOpen} onClose={() => setPinModalOpen(false)} />
      </div>
    );
  }

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ownerPin.length < 4) {
      showToast('Owner PIN must be at least 4 digits', 'error');
      return;
    }
    await updateCompanyProfile({
      name: compName.trim(),
      owner_name: ownerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      owner_pin: ownerPin.trim()
    });
  };

  const handleAddRep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repName.trim()) return;
    await saveSalesRep({
      name: repName,
      phone: repPhone,
      commission_percent: Number(repCommission) || 10
    });
    setRepName('');
    setRepPhone('+92 ');
    setRepCommission('10');
  };

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplTitle.trim() || !tplBody.trim()) return;
    await saveTemplate({
      title: tplTitle,
      message_body: tplBody
    });
    setTplTitle('');
    setTplBody('');
  };

  const handleExportFullCsvBundle = () => {
    exportCsv(
      [
        'Customer Name',
        'Business',
        'Phone',
        'Email',
        'City',
        'Source',
        'Interested In',
        'Deal Value PKR',
        'Commission PKR',
        'Stage',
        'Next Follow-Up',
        'Notes'
      ],
      leads.map((l) => [
        l.customer_name,
        l.business_name,
        l.phone,
        l.email,
        l.city,
        l.source,
        l.interested_in,
        l.deal_value_pkr,
        l.commission_pkr,
        l.stage,
        l.next_followup_date || '',
        l.notes
      ]),
      `styleinn-crm-leads-${getTodayISO()}.csv`
    );
    showToast('Full Leads CSV exported for Excel');
  };

  const handleDownloadJsonBackup = () => {
    if (!company) return;
    exportFullJsonBackup({ company, salesReps, leads, templates });
    showToast('Full JSON snapshot downloaded');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await restoreFromBackupJson(text);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
          Workspace Configuration
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#141619] mt-0.5">
          Settings, Team &amp; Backups
        </h1>
      </div>

      {/* 1. Company Profile & Owner PIN */}
      <section className="bg-white border border-[#E7E2DA] rounded-2xl p-5 sm:p-6 shadow-editorial">
        <div className="flex items-center gap-2.5 mb-4">
          <Building2 className="w-5 h-5 text-[#0F766E]" />
          <h2 className="font-heading text-lg font-bold text-[#141619]">Company Profile &amp; Owner PIN</h2>
        </div>

        <form onSubmit={handleSaveCompany} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5B616A] mb-1">Company Name</label>
            <input
              type="text"
              required
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5B616A] mb-1">Owner Name</label>
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5B616A] mb-1">Business WhatsApp Phone</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5B616A] mb-1">4-Digit Owner PIN</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={ownerPin}
              onChange={(e) => setOwnerPin(e.target.value.replace(/\D/g, ''))}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num tracking-widest"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#5B616A] mb-1">Office Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save Company Profile
            </button>
          </div>
        </form>
      </section>

      {/* 2. Sales Reps & Commission Tracker */}
      <section className="bg-white border border-[#E7E2DA] rounded-2xl p-5 sm:p-6 shadow-editorial space-y-4">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-[#0F766E]" />
          <h2 className="font-heading text-lg font-bold text-[#141619]">
            Sales Reps &amp; Commission Tracker
          </h2>
        </div>

        <div className="space-y-2.5">
          {salesReps.map((rep) => {
            const won = leads.filter((l) => l.assigned_rep_id === rep.id && l.stage === 'won');
            const payable = won.reduce((s, l) => s + l.commission_pkr, 0);
            return (
              <div
                key={rep.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA]"
              >
                <div>
                  <div className="font-semibold text-sm text-[#141619]">
                    {rep.name}{' '}
                    <span className="font-mono-num text-xs text-[#0F766E] font-bold">
                      ({rep.commission_percent}%)
                    </span>
                  </div>
                  <div className="text-xs font-mono-num text-[#5B616A]">{rep.phone || 'No phone'}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs text-[#5B616A]">{won.length} Won Deals</div>
                    <div className="font-mono-num text-xs font-bold text-[#D97706]">
                      Payable: {formatPKR(payable)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteSalesRep(rep.id)}
                    className="h-9 w-9 rounded-lg border border-[#E7E2DA] hover:bg-red-50 text-[#5B616A] hover:text-[#DC2626] flex items-center justify-center"
                    aria-label={`Remove ${rep.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddRep} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#E7E2DA]">
          <input
            type="text"
            required
            value={repName}
            onChange={(e) => setRepName(e.target.value)}
            placeholder="Sales Rep / Partner Name"
            className="sm:col-span-4 h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm"
          />
          <input
            type="tel"
            value={repPhone}
            onChange={(e) => setRepPhone(e.target.value)}
            placeholder="+92 300 0000000"
            className="sm:col-span-4 h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num"
          />
          <input
            type="number"
            min={0}
            max={100}
            value={repCommission}
            onChange={(e) => setRepCommission(e.target.value)}
            placeholder="Comm %"
            className="sm:col-span-2 h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num"
          />
          <button
            type="submit"
            className="sm:col-span-2 h-11 rounded-xl bg-[#141619] hover:bg-black text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Rep
          </button>
        </form>
      </section>

      {/* 3. WhatsApp Templates */}
      <section className="bg-white border border-[#E7E2DA] rounded-2xl p-5 sm:p-6 shadow-editorial space-y-4">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="w-5 h-5 text-[#0F766E]" />
          <div>
            <h2 className="font-heading text-lg font-bold text-[#141619]">WhatsApp Message Templates</h2>
            <p className="text-xs text-[#5B616A]">
              Use <code className="font-mono-num bg-[#FAF8F5] px-1 rounded">{'{name}'}</code> and{' '}
              <code className="font-mono-num bg-[#FAF8F5] px-1 rounded">{'{business}'}</code> placeholders.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-[#141619]">{tpl.title}</span>
                  <button
                    type="button"
                    onClick={() => void deleteTemplate(tpl.id)}
                    className="text-[#5B616A] hover:text-[#DC2626] p-1"
                    aria-label={`Delete ${tpl.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#5B616A] mt-1.5 leading-relaxed">{tpl.message_body}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddTemplate} className="space-y-2.5 pt-2 border-t border-[#E7E2DA]">
          <input
            type="text"
            required
            value={tplTitle}
            onChange={(e) => setTplTitle(e.target.value)}
            placeholder="Template Title (e.g. Site Survey Confirmation)"
            className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm"
          />
          <textarea
            rows={3}
            required
            value={tplBody}
            onChange={(e) => setTplBody(e.target.value)}
            placeholder="Assalam-o-Alaikum {name}, confirming your visit for {business}..."
            className="w-full p-3 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm"
          />
          <button
            type="submit"
            className="h-11 px-4 rounded-xl bg-[#141619] hover:bg-black text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Save Template
          </button>
        </form>
      </section>

      {/* 4. 1-Click Full Data Backup & Restore (Owner Only) */}
      <section className="bg-white border border-[#E7E2DA] rounded-2xl p-5 sm:p-6 shadow-editorial space-y-4">
        <div className="flex items-center gap-2.5">
          <DatabaseBackup className="w-5 h-5 text-[#0F766E]" />
          <div>
            <h2 className="font-heading text-lg font-bold text-[#141619]">
              1-Click Full Data Backup &amp; Restore
            </h2>
            <p className="text-xs text-[#5B616A]">
              Owner-only full export for Excel/CSV or complete JSON snapshot backup &amp; restore.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportFullCsvBundle}
            className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Full CSV / Excel
          </button>
          <button
            type="button"
            onClick={handleDownloadJsonBackup}
            className="h-11 px-4 rounded-xl bg-[#141619] hover:bg-black text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download JSON Snapshot
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-11 px-4 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E7E2DA] text-[#141619] text-sm font-semibold inline-flex items-center gap-2"
          >
            <Upload className="w-4 h-4 text-[#0F766E]" />
            Restore JSON Snapshot
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />

          {isDemoMode && (
            <button
              type="button"
              onClick={resetDemoData}
              className="h-11 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[#D97706] text-sm font-semibold inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo Data
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
