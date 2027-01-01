import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  MessageCircle,
  Phone,
  Clock
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { formatDisplayDate, formatPKR, getFollowUpBucket } from '../lib/formatters';
import type { Lead } from '../types/crm';
import { WhatsAppQuickChatModal } from '../components/WhatsAppQuickChatModal';

function addDaysToToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const FollowUpsPage: React.FC = () => {
  const { leads, salesReps, updateLeadFollowUp } = useCRM();
  const [chatLead, setChatLead] = useState<Lead | null>(null);
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [customDate, setCustomDate] = useState('');

  const repMap = useMemo(() => {
    const m = new Map<string, string>();
    salesReps.forEach((r) => m.set(r.id, r.name));
    return m;
  }, [salesReps]);

  const grouped = useMemo(() => {
    const active = leads.filter(
      (l) => l.stage !== 'won' && l.stage !== 'lost' && Boolean(l.next_followup_date)
    );
    const overdue: Lead[] = [];
    const today: Lead[] = [];
    const upcoming: Lead[] = [];

    active
      .sort((a, b) => (a.next_followup_date || '').localeCompare(b.next_followup_date || ''))
      .forEach((lead) => {
        const bucket = getFollowUpBucket(lead.next_followup_date);
        if (bucket === 'overdue') overdue.push(lead);
        else if (bucket === 'today') today.push(lead);
        else if (bucket === 'upcoming') upcoming.push(lead);
      });

    return { overdue, today, upcoming };
  }, [leads]);

  const renderSection = (
    title: string,
    items: Lead[],
    accent: 'red' | 'amber' | 'neutral',
    icon: React.ReactNode
  ) => {
    const badgeStyles =
      accent === 'red'
        ? 'bg-red-50 text-[#DC2626] border-red-200'
        : accent === 'amber'
        ? 'bg-amber-50 text-[#D97706] border-amber-200'
        : 'bg-white text-[#141619] border-[#E7E2DA]';

    const borderLeft =
      accent === 'red'
        ? 'border-l-4 border-l-[#DC2626]'
        : accent === 'amber'
        ? 'border-l-4 border-l-[#D97706]'
        : 'border-l-4 border-l-[#0F766E]';

    return (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon}
            <h2 className="font-heading text-lg font-bold text-[#141619]">{title}</h2>
            <span className={`font-mono-num text-xs font-bold px-2.5 py-0.5 rounded-full border ${badgeStyles}`}>
              {items.length}
            </span>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="bg-white border border-dashed border-[#E7E2DA] rounded-2xl p-6 text-sm text-[#5B616A] text-center">
            No follow-ups in {title.toLowerCase()}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {items.map((lead) => {
              const repName = lead.assigned_rep_id ? repMap.get(lead.assigned_rep_id) || 'Unassigned' : 'Unassigned';
              const isRescheduling = reschedulingId === lead.id;

              return (
                <div
                  key={lead.id}
                  className={`bg-white border border-[#E7E2DA] ${borderLeft} rounded-2xl p-4 shadow-editorial space-y-3`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-heading font-bold text-base text-[#141619] truncate">
                        {lead.customer_name}
                      </h3>
                      <p className="text-xs text-[#5B616A] truncate">
                        {lead.business_name || lead.interested_in}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-num text-sm font-bold text-[#0F766E]">
                        {formatPKR(lead.deal_value_pkr)}
                      </div>
                      <div className="font-mono-num text-[11px] text-[#5B616A]">
                        {formatDisplayDate(lead.next_followup_date)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B616A]">
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex items-center gap-1 font-mono-num hover:text-[#141619]"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {lead.phone}
                    </a>
                    <span>Rep: <strong className="text-[#141619]">{repName}</strong></span>
                  </div>

                  {lead.notes && (
                    <p className="text-xs text-[#5B616A] bg-[#FAF8F5] rounded-xl p-2.5 border border-[#E7E2DA] line-clamp-2">
                      {lead.notes}
                    </p>
                  )}

                  {/* Reschedule Drawer */}
                  {isRescheduling ? (
                    <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] space-y-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: 'Tomorrow', days: 1 },
                          { label: '+3 Days', days: 3 },
                          { label: '+7 Days', days: 7 }
                        ].map((opt) => (
                          <button
                            key={opt.days}
                            type="button"
                            onClick={() => {
                              void updateLeadFollowUp(lead.id, addDaysToToday(opt.days));
                              setReschedulingId(null);
                            }}
                            className="h-9 px-3 rounded-lg bg-white border border-[#E7E2DA] hover:border-[#0F766E] text-xs font-semibold text-[#141619]"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="date"
                          value={customDate}
                          onChange={(e) => setCustomDate(e.target.value)}
                          className="flex-1 h-10 px-3 rounded-lg border border-[#E7E2DA] bg-white text-xs font-mono-num"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (customDate) {
                              void updateLeadFollowUp(lead.id, customDate);
                              setReschedulingId(null);
                            }
                          }}
                          className="h-10 px-3 rounded-lg bg-[#0F766E] text-white text-xs font-semibold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setReschedulingId(null)}
                          className="h-10 px-2.5 rounded-lg border border-[#E7E2DA] text-xs font-semibold text-[#5B616A]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setChatLead(lead)}
                        className="flex-1 min-w-[140px] h-11 px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp Quick-Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => void updateLeadFollowUp(lead.id, null)}
                        className="h-11 px-3.5 rounded-xl border border-[#E7E2DA] hover:bg-teal-50 hover:border-teal-200 text-xs font-semibold text-[#0F766E] inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Mark Done
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReschedulingId(lead.id);
                          setCustomDate(lead.next_followup_date || addDaysToToday(1));
                        }}
                        className="h-11 px-3.5 rounded-xl border border-[#E7E2DA] hover:bg-[#FAF8F5] text-xs font-semibold text-[#141619] inline-flex items-center gap-1.5"
                      >
                        <Clock className="w-4 h-4 text-[#D97706]" />
                        Reschedule
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
          Zero Missed Deals
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#141619] mt-0.5">
          Follow-Up Center
        </h1>
        <p className="text-sm text-[#5B616A] mt-0.5">
          Send personalized WhatsApp templates in one tap and keep every opportunity moving.
        </p>
      </div>

      {renderSection(
        'Overdue Follow-Ups',
        grouped.overdue,
        'red',
        <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
      )}
      {renderSection(
        'Due Today',
        grouped.today,
        'amber',
        <CalendarClock className="w-5 h-5 text-[#D97706]" />
      )}
      {renderSection(
        'Upcoming Schedule',
        grouped.upcoming,
        'neutral',
        <CalendarDays className="w-5 h-5 text-[#0F766E]" />
      )}

      <WhatsAppQuickChatModal lead={chatLead} onClose={() => setChatLead(null)} />
    </div>
  );
};
