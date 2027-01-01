import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  MessageCircle,
  Edit3,
  Trash2,
  Image as ImageIcon,
  FileText,
  ChevronRight,
  MapPin,
  User
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { formatDisplayDate, formatPKR } from '../lib/formatters';
import { exportLeadProposalPdf, exportLeadWhatsAppCard } from '../lib/exportEngine';
import { LEAD_SOURCES, LEAD_STAGES, type Lead, type LeadSource, type LeadStage } from '../types/crm';
import { LeadFormModal } from '../components/LeadFormModal';
import { WhatsAppQuickChatModal } from '../components/WhatsAppQuickChatModal';

const NEXT_STAGE_MAP: Record<LeadStage, LeadStage | null> = {
  new: 'contacted',
  contacted: 'demo',
  demo: 'quoted',
  quoted: 'won',
  won: null,
  lost: 'contacted'
};

export const PipelinePage: React.FC = () => {
  const { company, leads, salesReps, accessMode, updateLeadStage, deleteLead, showToast } = useCRM();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'kanban' : 'list'
  );
  const [stageFilter, setStageFilter] = useState<LeadStage | 'all'>('all');
  const [repFilter, setRepFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<LeadSource | 'all'>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [chatLead, setChatLead] = useState<Lead | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const repMap = useMemo(() => {
    const map = new Map<string, string>();
    salesReps.forEach((r) => map.set(r.id, r.name));
    return map;
  }, [salesReps]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (viewMode === 'list' && stageFilter !== 'all' && l.stage !== stageFilter) return false;
      if (repFilter !== 'all' && (l.assigned_rep_id || '') !== repFilter) return false;
      if (sourceFilter !== 'all' && l.source !== sourceFilter) return false;
      if (q) {
        const hay = `${l.customer_name} ${l.business_name} ${l.phone} ${l.city} ${l.interested_in}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, repFilter, search, sourceFilter, stageFilter, viewMode]);

  const handleExportPng = async (lead: Lead) => {
    if (!company) return;
    setExportingId(lead.id);
    try {
      await exportLeadWhatsAppCard(
        lead,
        company,
        lead.assigned_rep_id ? repMap.get(lead.assigned_rep_id) || 'Sales Team' : 'Sales Team'
      );
      showToast('Mobile WhatsApp Proposal Card (HD PNG) downloaded');
    } finally {
      setExportingId(null);
    }
  };

  const handleExportPdf = (lead: Lead) => {
    if (!company) return;
    exportLeadProposalPdf(
      lead,
      company,
      lead.assigned_rep_id ? repMap.get(lead.assigned_rep_id) || 'Sales Team' : 'Sales Team'
    );
    showToast('Official A4 Proposal PDF downloaded');
  };

  const renderLeadCard = (lead: Lead, compact = false) => {
    const stageMeta = LEAD_STAGES.find((s) => s.key === lead.stage)!;
    const nextStage = NEXT_STAGE_MAP[lead.stage];
    const nextStageLabel = nextStage ? LEAD_STAGES.find((s) => s.key === nextStage)?.shortLabel : null;
    const repName = lead.assigned_rep_id ? repMap.get(lead.assigned_rep_id) || 'Unassigned' : 'Unassigned';

    return (
      <div
        key={lead.id}
        className="bg-white border border-[#E7E2DA] rounded-2xl p-4 shadow-editorial hover:shadow-cardHover transition-shadow space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-heading font-bold text-sm text-[#141619] truncate">
              {lead.customer_name}
            </div>
            {lead.business_name && (
              <div className="text-xs text-[#5B616A] truncate">{lead.business_name}</div>
            )}
          </div>
          <span
            className={`shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${stageMeta.badgeClass}`}
          >
            {stageMeta.shortLabel}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono-num text-base font-bold text-[#0F766E]">
            {formatPKR(lead.deal_value_pkr)}
          </span>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E7E2DA] text-[#5B616A]">
            {lead.source}
          </span>
        </div>

        {lead.interested_in && (
          <p className="text-xs text-[#5B616A] line-clamp-2 leading-relaxed">{lead.interested_in}</p>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5B616A]">
          <span className="inline-flex items-center gap-1">
            <User className="w-3 h-3" />
            {repName}
          </span>
          {lead.city && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {lead.city}
            </span>
          )}
          {lead.next_followup_date && (
            <span className="font-mono-num text-[#D97706] font-medium">
              FU: {formatDisplayDate(lead.next_followup_date)}
            </span>
          )}
        </div>

        {/* 1-Tap Stage Progression */}
        <div className="flex items-center gap-1.5 pt-1 border-t border-[#F0ECE6]">
          {nextStage && (
            <button
              type="button"
              onClick={() => void updateLeadStage(lead.id, nextStage)}
              className="flex-1 h-9 px-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#0F766E] hover:text-white border border-[#E7E2DA] text-xs font-semibold text-[#141619] inline-flex items-center justify-center gap-1 transition-colors"
            >
              Move to {nextStageLabel}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
          {lead.stage !== 'won' && lead.stage !== 'lost' && (
            <button
              type="button"
              onClick={() => void updateLeadStage(lead.id, 'lost')}
              className="h-9 px-2.5 rounded-xl border border-[#E7E2DA] hover:border-red-300 hover:bg-red-50 text-[11px] font-semibold text-[#DC2626]"
              title="Mark as Lost"
            >
              Lost
            </button>
          )}
        </div>

        {/* Action Bar */}
        <div className={`flex items-center justify-between gap-1.5 ${compact ? 'pt-0.5' : ''}`}>
          <button
            type="button"
            onClick={() => setChatLead(lead)}
            className="h-9 px-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={exportingId === lead.id}
              onClick={() => void handleExportPng(lead)}
              className="h-9 w-9 rounded-xl border border-[#E7E2DA] hover:bg-[#FAF8F5] text-[#141619] flex items-center justify-center"
              title="Download Mobile WhatsApp Card (HD PNG)"
            >
              <ImageIcon className="w-4 h-4 text-[#0F766E]" />
            </button>
            <button
              type="button"
              onClick={() => handleExportPdf(lead)}
              className="h-9 w-9 rounded-xl border border-[#E7E2DA] hover:bg-[#FAF8F5] text-[#141619] flex items-center justify-center"
              title="Download Official A4 Proposal PDF"
            >
              <FileText className="w-4 h-4 text-[#141619]" />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingLead(lead);
                setModalOpen(true);
              }}
              className="h-9 w-9 rounded-xl border border-[#E7E2DA] hover:bg-[#FAF8F5] text-[#5B616A] hover:text-[#141619] flex items-center justify-center"
              title="Edit Lead"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            {accessMode === 'owner' && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Delete lead "${lead.customer_name}"?`)) {
                    void deleteLead(lead.id);
                  }
                }}
                className="h-9 w-9 rounded-xl border border-[#E7E2DA] hover:bg-red-50 text-[#5B616A] hover:text-[#DC2626] flex items-center justify-center"
                title="Delete Lead (Owner Only)"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
            Visual Deal Flow
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#141619] mt-0.5">
            Sales Pipeline
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex bg-white border border-[#E7E2DA] rounded-xl p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                viewMode === 'list' ? 'bg-[#141619] text-white' : 'text-[#5B616A]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                viewMode === 'kanban' ? 'bg-[#141619] text-white' : 'text-[#5B616A]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kanban
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingLead(null);
              setModalOpen(true);
            }}
            className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New Lead
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-[#E7E2DA] rounded-2xl p-3.5 shadow-editorial grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-5 relative">
          <Search className="w-4 h-4 text-[#5B616A] absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, business, city, phone..."
            className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={repFilter}
            onChange={(e) => setRepFilter(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm"
          >
            <option value="all">All Sales Reps</option>
            {salesReps.map((r) => (
              <option key={r.id} value={r.id}>
                Rep: {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as LeadSource | 'all')}
            className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm"
          >
            <option value="all">All Sources</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stage Filter Pills (Mobile-First Card List Mode) */}
      {viewMode === 'list' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`shrink-0 h-10 px-4 rounded-full text-xs font-semibold border transition-colors ${
              stageFilter === 'all'
                ? 'bg-[#141619] text-white border-[#141619]'
                : 'bg-white text-[#5B616A] border-[#E7E2DA]'
            }`}
          >
            All ({leads.length})
          </button>
          {LEAD_STAGES.map((st) => {
            const count = leads.filter((l) => l.stage === st.key).length;
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => setStageFilter(st.key)}
                className={`shrink-0 h-10 px-4 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                  stageFilter === st.key
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white text-[#141619] border-[#E7E2DA]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${stageFilter === st.key ? 'bg-white' : st.dotClass}`} />
                {st.shortLabel} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Content Area */}
      {viewMode === 'list' ? (
        filteredLeads.length === 0 ? (
          <div className="bg-white border border-[#E7E2DA] rounded-2xl p-10 text-center text-sm text-[#5B616A]">
            No leads match your current filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLeads.map((lead) => renderLeadCard(lead))}
          </div>
        )
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
          {LEAD_STAGES.map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.stage === stage.key);
            const stageTotal = stageLeads.reduce((s, l) => s + l.deal_value_pkr, 0);
            return (
              <div
                key={stage.key}
                className="w-[300px] shrink-0 bg-[#F3EFE9]/70 border border-[#E7E2DA] rounded-2xl p-3 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${stage.dotClass}`} />
                    <h3 className="font-heading font-bold text-sm text-[#141619]">{stage.label}</h3>
                    <span className="font-mono-num text-xs font-semibold text-[#5B616A]">
                      ({stageLeads.length})
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-[#5B616A]">
                    {formatPKR(stageTotal)}
                  </span>
                </div>

                <div className="space-y-3">
                  {stageLeads.length === 0 ? (
                    <div className="text-xs text-[#5B616A] text-center py-8 border border-dashed border-[#D6CFC5] rounded-xl">
                      No leads in {stage.shortLabel}
                    </div>
                  ) : (
                    stageLeads.map((lead) => renderLeadCard(lead, true))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LeadFormModal
        isOpen={modalOpen}
        editingLead={editingLead}
        onClose={() => {
          setModalOpen(false);
          setEditingLead(null);
        }}
      />
      <WhatsAppQuickChatModal lead={chatLead} onClose={() => setChatLead(null)} />
    </div>
  );
};
