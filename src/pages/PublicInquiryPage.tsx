import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { CheckCircle2, MessageCircle, Send, Building2, ShieldCheck } from 'lucide-react';
import { CRM_COLLECTIONS, db, isFirebaseConfigured } from '../lib/firebase';
import { buildWhatsAppUrl, generateId, getTodayISO } from '../lib/formatters';
import { DEMO_COMPANY_ID } from '../lib/demoData';
import type { Lead, LeadSource } from '../types/crm';

interface PublicFormInfo {
  company_id: string;
  company_name: string;
  phone: string;
  city: string;
  is_active: boolean;
}

const DEMO_STORAGE_KEY = 'styleinn_crm_demo_state_v1';

export const PublicInquiryPage: React.FC = () => {
  const { companyId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const fallbackName = searchParams.get('name') || '';
  const sourceParam = (searchParams.get('source') as LeadSource | null) || 'Website';
  const validSource: LeadSource = ['Website', 'Facebook Ads', 'WhatsApp'].includes(sourceParam)
    ? sourceParam
    : 'Website';

  const [formInfo, setFormInfo] = useState<PublicFormInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('+92 ');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Lahore');
  const [interestedIn, setInterestedIn] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const loadForm = async () => {
      setLoading(true);
      try {
        if (companyId === DEMO_COMPANY_ID || !isFirebaseConfigured || !db) {
          setFormInfo({
            company_id: companyId || DEMO_COMPANY_ID,
            company_name: fallbackName || 'Al-Fatah Solar & Energy Solutions',
            phone: '+92 300 1234567',
            city: 'Lahore',
            is_active: true
          });
          setLoading(false);
          return;
        }

        const snap = await getDoc(doc(db, 'crm_public_forms', companyId));
        if (snap.exists()) {
          const data = snap.data() as PublicFormInfo;
          if (!data.is_active) {
            setNotFound(true);
          } else {
            setFormInfo(data);
            if (data.city) setCity(data.city);
          }
        } else if (fallbackName) {
          setFormInfo({
            company_id: companyId,
            company_name: fallbackName,
            phone: '',
            city: 'Lahore',
            is_active: true
          });
        } else {
          setNotFound(true);
        }
      } catch {
        if (fallbackName) {
          setFormInfo({
            company_id: companyId,
            company_name: fallbackName,
            phone: '',
            city: 'Lahore',
            is_active: true
          });
        } else {
          setNotFound(true);
        }
      } finally {
        setLoading(false);
      }
    };

    void loadForm();
  }, [companyId, fallbackName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInfo || !customerName.trim() || !phone.trim()) return;
    setErrorMsg('');
    setSubmitting(true);

    const now = new Date().toISOString();
    const newLead: Lead = {
      id: generateId(),
      company_id: formInfo.company_id,
      assigned_rep_id: null,
      customer_name: customerName.trim(),
      business_name: businessName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      source: validSource,
      interested_in: interestedIn.trim() || 'Online Inquiry',
      deal_value_pkr: 0,
      commission_pkr: 0,
      stage: 'new',
      next_followup_date: getTodayISO(),
      notes: notes.trim(),
      created_at: now,
      updated_at: now
    };

    try {
      if (formInfo.company_id === DEMO_COMPANY_ID || !isFirebaseConfigured || !db) {
        // Save into local Demo Mode storage so it instantly appears in Demo Pipeline!
        const raw = localStorage.getItem(DEMO_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.leads)) {
            parsed.leads = [newLead, ...parsed.leads];
            localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(parsed));
          }
        }
        setSubmitted(true);
        return;
      }

      await setDoc(doc(db, CRM_COLLECTIONS.leads, newLead.id), newLead);
      setSubmitted(true);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not submit inquiry right now. Please try WhatsApp directly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
        <div className="text-sm text-[#5B616A] font-medium">Loading inquiry form...</div>
      </div>
    );
  }

  if (notFound || !formInfo) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
        <div className="bg-white border border-[#E7E2DA] rounded-2xl p-8 max-w-md w-full text-center shadow-editorial">
          <Building2 className="w-10 h-10 text-[#5B616A] mx-auto mb-3" />
          <h1 className="font-heading text-xl font-bold text-[#141619]">Inquiry Form Unavailable</h1>
          <p className="text-sm text-[#5B616A] mt-2">
            This inquiry link is inactive or invalid. Please contact the business directly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-8 px-4 flex flex-col items-center justify-center">
      <div className="bg-white border border-[#E7E2DA] rounded-2xl max-w-lg w-full shadow-editorial overflow-hidden">
        <div className="bg-[#0F766E] px-6 py-5 text-[#FAF8F5]">
          <div className="text-[11px] uppercase tracking-widest font-semibold opacity-85">
            Quick Inquiry Form
          </div>
          <h1 className="font-heading text-2xl font-extrabold mt-1">{formInfo.company_name}</h1>
          <p className="text-xs opacity-90 mt-1">
            Share your details below — our sales advisor will contact you shortly.
          </p>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 text-[#0F766E] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h2 className="font-heading text-xl font-bold text-[#141619]">
                  Shukriya, {customerName}!
                </h2>
                <p className="text-sm text-[#5B616A] mt-1 leading-relaxed">
                  Your inquiry has been received directly in <strong>{formInfo.company_name}</strong>&apos;s
                  CRM pipeline. Our team will reach out to you shortly.
                </p>
              </div>
              {formInfo.phone && (
                <a
                  href={buildWhatsAppUrl(
                    formInfo.phone,
                    `Assalam-o-Alaikum! I just submitted an inquiry on your form (${customerName} — ${interestedIn || 'General Inquiry'}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp Now
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#5B616A] mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Usman Tariq"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B616A] mb-1">WhatsApp Number *</label>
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
                  <label className="block text-xs font-semibold text-[#5B616A] mb-1">Business / Company</label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Optional"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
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
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5B616A] mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5B616A] mb-1">
                  What are you looking for? *
                </label>
                <input
                  type="text"
                  required
                  value={interestedIn}
                  onChange={(e) => setInterestedIn(e.target.value)}
                  placeholder="e.g. 10kW Solar System, 1 Kanal Plot, Umrah Package..."
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5B616A] mb-1">Additional Details</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred call time, budget, or location..."
                  className="w-full p-3 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-[#DC2626]">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Inquiry'}
              </button>
            </form>
          )}
        </div>

        <div className="px-6 py-3 bg-[#FAF8F5] border-t border-[#E7E2DA] flex items-center justify-center gap-1.5 text-[11px] text-[#5B616A]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E]" />
          Powered by StyleInn CRM • styleinn.co.uk
        </div>
      </div>
    </div>
  );
};
