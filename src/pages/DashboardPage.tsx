import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  CalendarClock,
  Send,
  TrendingUp,
  Trophy,
  AlertCircle,
  Percent,
  MessageCircle,
  ArrowRight,
  Users
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  formatDisplayDate,
  formatPercent,
  formatPKR,
  getFollowUpBucket,
  getTodayISO
} from '../lib/formatters';
import { openDailyOwnerSummaryWhatsApp } from '../lib/exportEngine';
import { LEAD_STAGES, type Lead } from '../types/crm';
import { LeadFormModal } from '../components/LeadFormModal';
import { WhatsAppQuickChatModal } from '../components/WhatsAppQuickChatModal';

export const DashboardPage: React.FC = () => {
  const { company, leads, salesReps } = useCRM();
  const navigate = useNavigate();

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [chatLead, setChatLead] = useState<Lead | null>(null);

  const metrics = useMemo(() => {
    const today = getTodayISO();
    const nowMonth = today.slice(0, 7); // YYYY-MM

    const activeLeads = leads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const activePipelineValue = activeLeads.reduce((sum, l) => sum + l.deal_value_pkr, 0);

    const wonThisMonth = leads.filter(
      (l) => l.stage === 'won' && l.updated_at.slice(0, 7) === nowMonth
    );
    const wonThisMonthValue = wonThisMonth.reduce((sum, l) => sum + l.deal_value_pkr, 0);

    const dueOrOverdue = activeLeads.filter(
      (l) => l.next_followup_date && l.next_followup_date <= today
    );

    const totalWon = leads.filter((l) => l.stage === 'won').length;
    const totalClosed = leads.filter((l) => l.stage === 'won' || l.stage === 'lost').length;
    const conversionRate = totalClosed > 0 ? (totalWon / totalClosed) * 100 : 0;

    return {
      activeCount: activeLeads.length,
      activePipelineValue,
      wonThisMonthCount: wonThisMonth.length,
      wonThisMonthValue,
      dueOrOverdue,
      conversionRate,
      totalWon,
      totalClosed
    };
  }, [leads]);

  const repLeaderboard = useMemo(() => {
    return salesReps
      .map((rep) => {
        const repLeads = leads.filter((l) => l.assigned_rep_id === rep.id);
        const wonLeads = repLeads.filter((l) => l.stage === 'won');
        const revenue = wonLeads.reduce((s, l) => s + l.deal_value_pkr, 0);
        const commission = wonLeads.reduce((s, l) => s + l.commission_pkr, 0);
        return {
          rep,
          totalLeads: repLeads.length,
          wonCount: wonLeads.length,
          revenue,
          commission
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [leads, salesReps]);

  const handleSendDailySummary = () => {
    if (!company) return;
    openDailyOwnerSummaryWhatsApp(company, leads);
  };

  return (
    <div className="space-y-6">
      {/* Editorial Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
            Sales Command Center
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#141619] mt-1">
            Dashboard Overview
          </h1>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLeadModalOpen(true)}
            className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add New Lead
          </button>
          <button
            type="button"
            onClick={() => navigate('/follow-ups')}
            className="h-11 px-3.5 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E7E2DA] text-sm font-semibold text-[#141619] inline-flex items-center gap-2 transition-colors"
          >
            <CalendarClock className="w-4 h-4 text-[#D97706]" />
            Today&apos;s Follow-Ups
          </button>
          <button
            type="button"
            onClick={handleSendDailySummary}
            className="h-11 px-3.5 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E7E2DA] text-sm font-semibold text-[#141619] inline-flex items-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4 text-[#0F766E]" />
            Send Today&apos;s Summary
          </button>
        </div>
      </div>

      {/* 4 Editorial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-editorial">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B616A]">
              Active Pipeline
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] flex items-center justify-center text-[#141619]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono-num text-2xl font-bold text-[#141619] mt-3">
            {formatPKR(metrics.activePipelineValue)}
          </div>
          <div className="text-xs text-[#5B616A] mt-1">
            Across <span className="font-mono-num font-semibold text-[#141619]">{metrics.activeCount}</span> open deals
          </div>
        </div>

        <div className="bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-editorial">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B616A]">
              Won This Month
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F766E]">
              <Trophy className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono-num text-2xl font-bold text-[#0F766E] mt-3">
            {formatPKR(metrics.wonThisMonthValue)}
          </div>
          <div className="text-xs text-[#5B616A] mt-1">
            <span className="font-mono-num font-semibold text-[#0F766E]">{metrics.wonThisMonthCount}</span> deals closed
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/follow-ups')}
          className="text-left bg-white border border-[#E7E2DA] hover:border-[#D97706]/50 rounded-2xl p-5 shadow-editorial transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B616A]">
              Due &amp; Overdue
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                metrics.dueOrOverdue.length > 0
                  ? 'bg-red-50 border border-red-100 text-[#DC2626]'
                  : 'bg-teal-50 border border-teal-100 text-[#0F766E]'
              }`}
            >
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`font-mono-num text-2xl font-bold mt-3 ${
              metrics.dueOrOverdue.length > 0 ? 'text-[#DC2626]' : 'text-[#0F766E]'
            }`}
          >
            {metrics.dueOrOverdue.length}
          </div>
          <div className="text-xs text-[#5B616A] mt-1 flex items-center gap-1">
            Follow-ups needing action <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <div className="bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-editorial">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B616A]">
              Conversion Rate
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-[#D97706]">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono-num text-2xl font-bold text-[#141619] mt-3">
            {formatPercent(metrics.conversionRate)}
          </div>
          <div className="text-xs text-[#5B616A] mt-1">
            <span className="font-mono-num font-semibold text-[#141619]">
              {metrics.totalWon}/{metrics.totalClosed}
            </span>{' '}
            closed deals won
          </div>
        </div>
      </div>

      {/* Stage Snapshot Strip */}
      <div className="bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-editorial">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-base font-bold text-[#141619]">Pipeline Stage Breakdown</h2>
          <button
            type="button"
            onClick={() => navigate('/pipeline')}
            className="text-xs font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1"
          >
            Open Pipeline <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {LEAD_STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.stage === stage.key);
            const sum = stageLeads.reduce((s, l) => s + l.deal_value_pkr, 0);
            return (
              <div
                key={stage.key}
                className="rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] p-3 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[#5B616A] truncate">{stage.shortLabel}</span>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${stage.dotClass}`} />
                </div>
                <div className="font-mono-num text-lg font-bold text-[#141619] mt-2">
                  {stageLeads.length}
                </div>
                <div className="font-mono-num text-[11px] text-[#5B616A] truncate">{formatPKR(sum)}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Priority Follow-Ups + Sales Rep Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-editorial">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-base font-bold text-[#141619]">
              Priority Follow-Ups (Overdue &amp; Today)
            </h2>
            <button
              type="button"
              onClick={() => navigate('/follow-ups')}
              className="text-xs font-semibold text-[#0F766E] hover:underline"
            >
              View All
            </button>
          </div>

          {metrics.dueOrOverdue.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5B616A] bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7E2DA]">
              All caught up! No overdue or due-today follow-ups.
            </div>
          ) : (
            <div className="space-y-2.5">
              {metrics.dueOrOverdue.slice(0, 5).map((lead) => {
                const bucket = getFollowUpBucket(lead.next_followup_date);
                const isOverdue = bucket === 'overdue';
                return (
                  <div
                    key={lead.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#141619] truncate">
                          {lead.customer_name}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                            isOverdue
                              ? 'bg-red-50 text-[#DC2626] border-red-200'
                              : 'bg-amber-50 text-[#D97706] border-amber-200'
                          }`}
                        >
                          {isOverdue ? 'Overdue' : 'Due Today'}
                        </span>
                      </div>
                      <div className="text-xs text-[#5B616A] mt-0.5 truncate">
                        {lead.business_name || lead.interested_in} •{' '}
                        <span className="font-mono-num font-semibold text-[#141619]">
                          {formatPKR(lead.deal_value_pkr)}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-num text-[#5B616A] mt-0.5">
                        Scheduled: {formatDisplayDate(lead.next_followup_date)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setChatLead(lead)}
                      className="h-10 px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-editorial">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-base font-bold text-[#141619] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0F766E]" />
              Sales Rep Leaderboard
            </h2>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="text-xs font-semibold text-[#0F766E] hover:underline"
            >
              Commissions
            </button>
          </div>

          {repLeaderboard.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5B616A] bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7E2DA]">
              Add sales reps in Settings to track commissions.
            </div>
          ) : (
            <div className="space-y-2.5">
              {repLeaderboard.map(({ rep, totalLeads, wonCount, revenue, commission }) => (
                <div
                  key={rep.id}
                  className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#141619] truncate">{rep.name}</div>
                    <div className="text-xs text-[#5B616A]">
                      {totalLeads} leads • <span className="font-semibold text-[#0F766E]">{wonCount} won</span> ({rep.commission_percent}%)
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-sm font-bold text-[#141619]">{formatPKR(revenue)}</div>
                    <div className="font-mono-num text-[11px] text-[#0F766E]">
                      Comm: {formatPKR(commission)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <LeadFormModal isOpen={leadModalOpen} onClose={() => setLeadModalOpen(false)} />
      <WhatsAppQuickChatModal lead={chatLead} onClose={() => setChatLead(null)} />
    </div>
  );
};
