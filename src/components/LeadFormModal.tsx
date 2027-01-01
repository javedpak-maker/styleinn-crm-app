import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { getTodayISO } from '../lib/formatters';
import { LEAD_SOURCES, LEAD_STAGES, type Lead, type LeadSource, type LeadStage } from '../types/crm';

interface LeadFormModalProps {
  isOpen: boolean;
  editingLead?: Lead | null;
  onClose: () => void;
}

export const LeadFormModal: React.FC<LeadFormModalProps> = ({ isOpen, editingLead, onClose }) => {
  const { salesReps, saveLead } = useCRM();
  const [customerName, setCustomerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Lahore');
  const [source, setSource] = useState<LeadSource>('WhatsApp');
  const [interestedIn, setInterestedIn] = useState('');
  const [dealValue, setDealValue] = useState('');
  const [assignedRepId, setAssignedRepId] = useState<string>('');
  const [commissionPkr, setCommissionPkr] = useState('');
  const [stage, setStage] = useState<LeadStage>('new');
  const [nextFollowUp, setNextFollowUp] = useState<string>(getTodayISO());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingLead) {
      setCustomerName(editingLead.customer_name);
      setBusinessName(editingLead.business_name);
      setPhone(editingLead.phone);
      setEmail(editingLead.email);
      setCity(editingLead.city);
      setSource(editingLead.source);
      setInterestedIn(editingLead.interested_in);
      setDealValue(String(editingLead.deal_value_pkr || ''));
      setAssignedRepId(editingLead.assigned_rep_id || '');
      setCommissionPkr(String(editingLead.commission_pkr || ''));
      setStage(editingLead.stage);
      setNextFollowUp(editingLead.next_followup_date || '');
      setNotes(editingLead.notes);
    } else {
      setCustomerName('');
      setBusinessName('');
      setPhone('+92 ');
      setEmail('');
      setCity('Lahore');
      setSource('WhatsApp');
      setInterestedIn('');
      setDealValue('');
      setAssignedRepId(salesReps[0]?.id || '');
      setCommissionPkr('');
      setStage('new');
      setNextFollowUp(getTodayISO());
      setNotes('');
    }
  }, [editingLead, isOpen, salesReps]);

  // Auto-calculate commission when deal value or rep changes
  useEffect(() => {
    const val = Number(dealValue) || 0;
    const rep = salesReps.find((r) => r.id === assignedRepId);
    if (rep && val > 0 && !editingLead) {
      setCommissionPkr(String(Math.round((val * rep.commission_percent) / 100)));
    }
  }, [assignedRepId, dealValue, editingLead, salesReps]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim()) return;
    setSaving(true);
    try {
      await saveLead({
        id: editingLead?.id,
        customer_name: customerName,
        business_name: businessName,
        phone,
        email,
        city,
        source,
        interested_in: interestedIn,
        deal_value_pkr: Number(dealValue) || 0,
        commission_pkr: Number(commissionPkr) || 0,
        assigned_rep_id: assignedRepId || null,
        stage,
        next_followup_date: nextFollowUp || null,
        notes
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141619]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="bg-white border border-[#E7E2DA] rounded-t-2xl sm:rounded-2xl max-w-2xl w-full shadow-editorial max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7E2DA]">
          <div>
            <h3 className="font-heading text-lg font-bold text-[#141619]">
              {editingLead ? 'Edit Lead Details' : 'Add New Lead'}
            </h3>
            <p className="text-xs text-[#5B616A]">Track deal value in PKR, follow-up schedule, and rep commission.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target flex items-center justify-center text-[#5B616A] hover:text-[#141619] rounded-xl"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Customer Name *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Bilal Ahmed Qureshi"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Business / Company</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Qureshi Traders"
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
            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lahore, Karachi, Islamabad..."
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Email (Optional)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@company.pk"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Lead Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Interested In / Product</label>
              <input
                type="text"
                value={interestedIn}
                onChange={(e) => setInterestedIn(e.target.value)}
                placeholder="e.g. 10kW Hybrid Solar System, 1 Kanal Plot, Umrah Package..."
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Deal Value (PKR)</label>
              <input
                type="number"
                min={0}
                value={dealValue}
                onChange={(e) => setDealValue(e.target.value)}
                placeholder="150000"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Assigned Sales Rep</label>
              <select
                value={assignedRepId}
                onChange={(e) => setAssignedRepId(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              >
                <option value="">Unassigned</option>
                {salesReps.map((rep) => (
                  <option key={rep.id} value={rep.id}>
                    {rep.name} ({rep.commission_percent}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Commission (PKR)</label>
              <input
                type="number"
                min={0}
                value={commissionPkr}
                onChange={(e) => setCommissionPkr(e.target.value)}
                placeholder="Auto-calculated"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Pipeline Stage</label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as LeadStage)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              >
                {LEAD_STAGES.map((st) => (
                  <option key={st.key} value={st.key}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Next Follow-Up Date</label>
              <input
                type="date"
                value={nextFollowUp}
                onChange={(e) => setNextFollowUp(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5B616A] mb-1">Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Site visit details, budget notes, decision maker info..."
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-xl border border-[#E7E2DA] text-sm font-semibold text-[#141619] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-11 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {saving ? 'Saving...' : editingLead ? 'Update Lead' : 'Save Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
