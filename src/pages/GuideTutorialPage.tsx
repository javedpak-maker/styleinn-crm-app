import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Sparkles,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Copy,
  Check,
  Send,
  Webhook,
  ExternalLink,
  Layers,
  GraduationCap
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { buildWhatsAppUrl } from '../lib/formatters';
import {
  buildRomanUrduWhatsAppGuide,
  exportRomanUrduGuidePdf,
  exportRomanUrduGuidePng,
  ROMAN_URDU_ADVANTAGES,
  ROMAN_URDU_FEATURES,
  ROMAN_URDU_USER_GUIDE
} from '../lib/romanUrduGuide';

export const GuideTutorialPage: React.FC = () => {
  const { company, showToast } = useCRM();
  const [activeTab, setActiveTab] = useState<'advantages' | 'features' | 'tutorial'>('advantages');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [copied, setCopied] = useState(false);
  const [busyPng, setBusyPng] = useState(false);

  const handleShareWhatsApp = () => {
    const msg = buildRomanUrduWhatsAppGuide(recipientName.trim() || undefined);
    window.open(buildWhatsAppUrl(recipientPhone.trim(), msg), '_blank', 'noopener,noreferrer');
  };

  const handleCopyText = async () => {
    const msg = buildRomanUrduWhatsAppGuide(recipientName.trim() || undefined);
    await navigator.clipboard.writeText(msg);
    setCopied(true);
    showToast('Roman Urdu Guide WhatsApp text copied!');
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadPdf = () => {
    exportRomanUrduGuidePdf();
    showToast('Official A4 PDF Guide (Roman Urdu) downloaded');
  };

  const handleDownloadPng = async () => {
    setBusyPng(true);
    try {
      await exportRomanUrduGuidePng();
      showToast('Mobile WhatsApp Card (HD PNG) downloaded');
    } finally {
      setBusyPng(false);
    }
  };

  const sampleInquiryUrl = company
    ? `${window.location.origin}/inquiry/${company.id}?name=${encodeURIComponent(company.name)}`
    : `${window.location.origin}/inquiry/demo-company-alfatah-solar`;

  return (
    <div className="space-y-6">
      {/* Editorial Hero Header */}
      <div className="bg-[#141619] text-[#FAF8F5] rounded-2xl p-6 sm:p-8 shadow-editorial relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F766E]/25 border border-[#0F766E]/50 text-[#5EEAD4] text-xs font-bold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" />
              Roman Urdu Guide &amp; Sales Kit
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              User Guide, Tutorial &amp; Advantages
            </h1>
            <p className="text-sm text-[#FAF8F5]/80 leading-relaxed">
              StyleInn Sales CRM ke tamam faiday, Auto-Lead Capture (Public Form + Facebook/WhatsApp Webhook +
              CSV Import), aur step-by-step tutorial — yahan se seedha WhatsApp par share ya PDF/PNG download karein.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Download A4 PDF
            </button>
            <button
              type="button"
              disabled={busyPng}
              onClick={() => void handleDownloadPng()}
              className="h-11 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"
            >
              <ImageIcon className="w-4 h-4 text-[#5EEAD4]" />
              {busyPng ? 'Rendering...' : 'WhatsApp Card (HD PNG)'}
            </button>
          </div>
        </div>
      </div>

      {/* Share on WhatsApp Bar */}
      <div className="bg-white border border-[#E7E2DA] rounded-2xl p-4 sm:p-5 shadow-editorial space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
          WhatsApp Par Share Karein (Apni Team ya Kisi Client Ko)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            placeholder="Client / Staff Name (optional)"
            className="sm:col-span-4 h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
          />
          <input
            type="tel"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            placeholder="WhatsApp Number (optional, e.g. +92 300 1234567)"
            className="sm:col-span-4 h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
          />
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="sm:col-span-2 h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="sm:col-span-2 h-11 px-4 rounded-xl bg-[#FAF8F5] hover:bg-[#F1ECE4] border border-[#E7E2DA] text-[#141619] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4 text-[#0F766E]" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'advantages', label: '1. Advantages (Faiday)', icon: Sparkles },
          { id: 'features', label: '2. Features & Auto-Leads', icon: Layers },
          { id: 'tutorial', label: '3. Step-by-Step User Guide & Tutorial', icon: GraduationCap }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as 'advantages' | 'features' | 'tutorial')}
              className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'bg-white text-[#5B616A] border border-[#E7E2DA] hover:text-[#141619]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Advantages */}
      {activeTab === 'advantages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ROMAN_URDU_ADVANTAGES.map((item, idx) => (
            <div
              key={item.title}
              className="bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-editorial space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-[#0F766E]/10 text-[#0F766E] font-mono-num text-xs font-bold flex items-center justify-center">
                  0{idx + 1}
                </span>
                <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
              </div>
              <h3 className="font-heading font-bold text-base text-[#141619]">{item.title}</h3>
              <p className="text-sm text-[#5B616A] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Features & Auto-Leads */}
      {activeTab === 'features' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROMAN_URDU_FEATURES.map((feat) => (
              <div
                key={feat.module}
                className="bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-editorial space-y-1.5"
              >
                <div className="font-heading font-bold text-base text-[#0F766E]">{feat.module}</div>
                <p className="text-sm text-[#5B616A] leading-relaxed">{feat.details}</p>
              </div>
            ))}
          </div>

          {/* Live Test Auto-Lead Callout */}
          <div className="bg-white border-2 border-[#0F766E]/30 rounded-2xl p-5 shadow-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center shrink-0">
                <Webhook className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-[#141619]">
                  Auto-Lead Public Form Live Test Karein
                </h3>
                <p className="text-xs sm:text-sm text-[#5B616A] mt-0.5">
                  Is Public Inquiry Form ko khol kar ek test lead submit karein — woh foran aapke Pipeline mein aa jayegi!
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <a
                href={sampleInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
              >
                Open Public Form
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                to="/settings"
                className="h-11 px-4 rounded-xl bg-[#FAF8F5] hover:bg-[#F1ECE4] border border-[#E7E2DA] text-[#141619] text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
              >
                Webhook &amp; CSV Settings
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Step-by-Step Tutorial */}
      {activeTab === 'tutorial' && (
        <div className="space-y-4">
          {ROMAN_URDU_USER_GUIDE.map((section) => (
            <div
              key={section.step}
              className="bg-white border border-[#E7E2DA] rounded-2xl p-5 sm:p-6 shadow-editorial space-y-3"
            >
              <h3 className="font-heading text-lg font-bold text-[#141619]">{section.step}</h3>
              <ul className="space-y-2 text-sm text-[#5B616A] list-disc pl-5 leading-relaxed">
                {section.points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
