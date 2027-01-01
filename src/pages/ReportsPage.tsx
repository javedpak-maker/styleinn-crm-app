import React, { useMemo, useState } from 'react';
import {
  Lock,
  Image as ImageIcon,
  FileText,
  Download,
  Send,
  Printer,
  Calendar
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  exportCsv,
  exportReportA4Pdf,
  exportReportWhatsAppCard,
  openDailyOwnerSummaryWhatsApp
} from '../lib/exportEngine';
import { formatPercent, formatPKR, getTodayISO } from '../lib/formatters';
import { LEAD_SOURCES, LEAD_STAGES } from '../types/crm';
import { PinModal } from '../components/PinModal';

type DatePreset = 'all' | 'this_month' | 'last_30' | 'custom';
type ReportTab = 'pipeline' | 'reps' | 'sources';

export const ReportsPage: React.FC = () => {
  const { company, leads, salesReps, accessMode, showToast } = useCRM();
  const [pinModalOpen, setPinModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<ReportTab>('pipeline');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState(getTodayISO());
  const [busyPng, setBusyPng] = useState(false);

  const filteredLeads = useMemo(() => {
    const today = getTodayISO();
    if (datePreset === 'all') return leads;
    if (datePreset === 'this_month') {
      const prefix = today.slice(0, 7);
      return leads.filter((l) => l.created_at.slice(0, 7) === prefix || l.updated_at.slice(0, 7) === prefix);
    }
    if (datePreset === 'last_30') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      const cutoff = d.toISOString().slice(0, 10);
      return leads.filter((l) => l.created_at.slice(0, 10) >= cutoff);
    }
    return leads.filter((l) => {
      const d = l.created_at.slice(0, 10);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    });
  }, [datePreset, endDate, leads, startDate]);

  const dateRangeLabel = useMemo(() => {
    if (datePreset === 'all') return 'All Time';
    if (datePreset === 'this_month') return `This Month (${getTodayISO().slice(0, 7)})`;
    if (datePreset === 'last_30') return 'Last 30 Days';
    return `${startDate || 'Start'} to ${endDate || 'Today'}`;
  }, [datePreset, endDate, startDate]);

  // 1. Pipeline & Revenue Data
  const pipelineReport = useMemo(() => {
    const byStage = LEAD_STAGES.map((st) => {
      const items = filteredLeads.filter((l) => l.stage === st.key);
      const value = items.reduce((s, l) => s + l.deal_value_pkr, 0);
      return { stage: st, count: items.length, value };
    });
    const totalPipeline = filteredLeads
      .filter((l) => l.stage !== 'won' && l.stage !== 'lost')
      .reduce((s, l) => s + l.deal_value_pkr, 0);
    const wonLeads = filteredLeads.filter((l) => l.stage === 'won');
    const wonRevenue = wonLeads.reduce((s, l) => s + l.deal_value_pkr, 0);
    const closedCount = filteredLeads.filter((l) => l.stage === 'won' || l.stage === 'lost').length;
    const convRate = closedCount > 0 ? (wonLeads.length / closedCount) * 100 : 0;

    return { byStage, totalPipeline, wonRevenue, wonCount: wonLeads.length, convRate };
  }, [filteredLeads]);

  // 2. Sales Rep Performance & Commission Sheet
  const repReport = useMemo(() => {
    return salesReps.map((rep) => {
      const handled = filteredLeads.filter((l) => l.assigned_rep_id === rep.id);
      const won = handled.filter((l) => l.stage === 'won');
      const revenue = won.reduce((s, l) => s + l.deal_value_pkr, 0);
      const commissionPayable = won.reduce(
        (s, l) => s + (l.commission_pkr > 0 ? l.commission_pkr : Math.round((l.deal_value_pkr * rep.commission_percent) / 100)),
        0
      );
      return {
        rep,
        handledCount: handled.length,
        wonCount: won.length,
        revenue,
        commissionPayable
      };
    });
  }, [filteredLeads, salesReps]);

  // 3. Lead Source ROI Breakdown
  const sourceReport = useMemo(() => {
    return LEAD_SOURCES.map((source) => {
      const items = filteredLeads.filter((l) => l.source === source);
      const won = items.filter((l) => l.stage === 'won');
      const totalValue = items.reduce((s, l) => s + l.deal_value_pkr, 0);
      const wonRevenue = won.reduce((s, l) => s + l.deal_value_pkr, 0);
      const conv = items.length > 0 ? (won.length / items.length) * 100 : 0;
      return { source, leadsCount: items.length, wonCount: won.length, totalValue, wonRevenue, conv };
    });
  }, [filteredLeads]);

  if (accessMode !== 'owner') {
    return (
      <div className="bg-white border border-[#E7E2DA] rounded-2xl p-8 sm:p-10 max-w-lg mx-auto text-center shadow-editorial mt-8 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-[#D97706] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-heading text-xl font-bold text-[#141619]">Owner PIN Required</h2>
        <p className="text-sm text-[#5B616A] leading-relaxed">
          You are currently in <strong>Sales Rep Mode</strong>. Company revenue reports, commission sheets,
          and source ROI analytics are restricted to Owner Mode.
        </p>
        <button
          type="button"
          onClick={() => setPinModalOpen(true)}
          className="h-11 px-6 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold"
        >
          Enter Owner PIN to Unlock
        </button>
        <PinModal isOpen={pinModalOpen} onClose={() => setPinModalOpen(false)} />
      </div>
    );
  }

  const handleExportPng = async () => {
    if (!company) return;
    setBusyPng(true);
    try {
      if (activeTab === 'pipeline') {
        await exportReportWhatsAppCard({
          company,
          title: 'Sales Pipeline & Revenue',
          dateRangeLabel,
          kpis: [
            { label: 'Active Pipeline', value: formatPKR(pipelineReport.totalPipeline), accent: '#141619' },
            { label: 'Won Revenue', value: formatPKR(pipelineReport.wonRevenue), accent: '#0F766E' },
            { label: 'Deals Won', value: String(pipelineReport.wonCount) },
            { label: 'Conversion', value: formatPercent(pipelineReport.convRate), accent: '#D97706' }
          ],
          rows: pipelineReport.byStage.map((r) => ({
            label: r.stage.label,
            sub: `${r.count} leads`,
            value: formatPKR(r.value)
          })),
          filename: `pipeline-report-${getTodayISO()}.png`
        });
      } else if (activeTab === 'reps') {
        const totalRev = repReport.reduce((s, r) => s + r.revenue, 0);
        const totalComm = repReport.reduce((s, r) => s + r.commissionPayable, 0);
        await exportReportWhatsAppCard({
          company,
          title: 'Rep Performance & Commissions',
          dateRangeLabel,
          kpis: [
            { label: 'Total Won Revenue', value: formatPKR(totalRev), accent: '#0F766E' },
            { label: 'Commissions Payable', value: formatPKR(totalComm), accent: '#D97706' }
          ],
          rows: repReport.map((r) => ({
            label: r.rep.name,
            sub: `${r.handledCount} leads • ${r.wonCount} won (${r.rep.commission_percent}%)`,
            value: `Comm: ${formatPKR(r.commissionPayable)}`
          })),
          filename: `rep-commissions-${getTodayISO()}.png`
        });
      } else {
        const totalWon = sourceReport.reduce((s, r) => s + r.wonRevenue, 0);
        await exportReportWhatsAppCard({
          company,
          title: 'Lead Source ROI Breakdown',
          dateRangeLabel,
          kpis: [
            { label: 'Total Leads', value: String(filteredLeads.length) },
            { label: 'Won Revenue', value: formatPKR(totalWon), accent: '#0F766E' }
          ],
          rows: sourceReport.map((r) => ({
            label: r.source,
            sub: `${r.leadsCount} leads • ${r.wonCount} won (${formatPercent(r.conv)})`,
            value: formatPKR(r.wonRevenue)
          })),
          filename: `source-roi-${getTodayISO()}.png`
        });
      }
      showToast('HD Mobile WhatsApp Card (PNG) downloaded');
    } finally {
      setBusyPng(false);
    }
  };

  const handleExportPdf = () => {
    if (!company) return;
    if (activeTab === 'pipeline') {
      exportReportA4Pdf({
        company,
        title: 'Sales Pipeline & Revenue Report',
        dateRangeLabel,
        kpis: [
          { label: 'Active Pipeline', value: formatPKR(pipelineReport.totalPipeline) },
          { label: 'Won Revenue', value: formatPKR(pipelineReport.wonRevenue) },
          { label: 'Deals Won', value: String(pipelineReport.wonCount) },
          { label: 'Conversion Rate', value: formatPercent(pipelineReport.convRate) }
        ],
        headers: ['Pipeline Stage', 'Lead Count', 'Total Value (PKR)'],
        rows: pipelineReport.byStage.map((r) => [r.stage.label, r.count, formatPKR(r.value)]),
        filename: `pipeline-report-${getTodayISO()}.pdf`
      });
    } else if (activeTab === 'reps') {
      const totalRev = repReport.reduce((s, r) => s + r.revenue, 0);
      const totalComm = repReport.reduce((s, r) => s + r.commissionPayable, 0);
      exportReportA4Pdf({
        company,
        title: 'Sales Rep Performance & Commission Sheet',
        dateRangeLabel,
        kpis: [
          { label: 'Active Reps', value: String(repReport.length) },
          { label: 'Revenue Generated', value: formatPKR(totalRev) },
          { label: 'Payable Commissions', value: formatPKR(totalComm) }
        ],
        headers: ['Sales Rep', 'Rate %', 'Leads Handled', 'Deals Won', 'Revenue (PKR)', 'Commission Payable (PKR)'],
        rows: repReport.map((r) => [
          r.rep.name,
          `${r.rep.commission_percent}%`,
          r.handledCount,
          r.wonCount,
          formatPKR(r.revenue),
          formatPKR(r.commissionPayable)
        ]),
        filename: `rep-commissions-${getTodayISO()}.pdf`
      });
    } else {
      const totalWon = sourceReport.reduce((s, r) => s + r.wonRevenue, 0);
      exportReportA4Pdf({
        company,
        title: 'Lead Source ROI Breakdown',
        dateRangeLabel,
        kpis: [
          { label: 'Total Leads', value: String(filteredLeads.length) },
          { label: 'Won Revenue', value: formatPKR(totalWon) }
        ],
        headers: ['Lead Source', 'Total Leads', 'Deals Won', 'Win Rate', 'Pipeline + Won (PKR)', 'Won Revenue (PKR)'],
        rows: sourceReport.map((r) => [
          r.source,
          r.leadsCount,
          r.wonCount,
          formatPercent(r.conv),
          formatPKR(r.totalValue),
          formatPKR(r.wonRevenue)
        ]),
        filename: `source-roi-${getTodayISO()}.pdf`
      });
    }
    showToast('Official A4 PDF report downloaded');
  };

  const handleExportCsv = () => {
    if (activeTab === 'pipeline') {
      exportCsv(
        ['Stage', 'Lead Count', 'Total Value PKR'],
        pipelineReport.byStage.map((r) => [r.stage.label, r.count, r.value]),
        `pipeline-report-${getTodayISO()}.csv`
      );
    } else if (activeTab === 'reps') {
      exportCsv(
        ['Sales Rep', 'Phone', 'Commission %', 'Leads Handled', 'Deals Won', 'Revenue PKR', 'Commission Payable PKR'],
        repReport.map((r) => [
          r.rep.name,
          r.rep.phone,
          r.rep.commission_percent,
          r.handledCount,
          r.wonCount,
          r.revenue,
          r.commissionPayable
        ]),
        `rep-commissions-${getTodayISO()}.csv`
      );
    } else {
      exportCsv(
        ['Source', 'Leads', 'Won', 'Conversion %', 'Total Deal Value PKR', 'Won Revenue PKR'],
        sourceReport.map((r) => [r.source, r.leadsCount, r.wonCount, r.conv.toFixed(1), r.totalValue, r.wonRevenue]),
        `source-roi-${getTodayISO()}.csv`
      );
    }
    showToast('Excel / CSV file downloaded');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
            Owner Analytics &amp; Exports
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#141619] mt-0.5">
            Pro Reports Suite
          </h1>
        </div>

        <button
          type="button"
          onClick={() => company && openDailyOwnerSummaryWhatsApp(company, leads)}
          className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" />
          Send Today&apos;s Summary on WhatsApp
        </button>
      </div>

      {/* Report Selector + Date Filters */}
      <div className="bg-white border border-[#E7E2DA] rounded-2xl p-4 shadow-editorial space-y-4 no-print">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'pipeline', label: '1. Pipeline & Revenue' },
            { id: 'reps', label: '2. Rep Performance & Commissions' },
            { id: 'sources', label: '3. Lead Source ROI' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as ReportTab)}
              className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#141619] text-white'
                  : 'bg-[#FAF8F5] text-[#5B616A] hover:text-[#141619] border border-[#E7E2DA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-[#E7E2DA]">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="w-4 h-4 text-[#5B616A]" />
            {(
              [
                ['all', 'All Time'],
                ['this_month', 'This Month'],
                ['last_30', 'Last 30 Days'],
                ['custom', 'Custom Range']
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDatePreset(key)}
                className={`h-9 px-3 rounded-lg text-xs font-semibold border ${
                  datePreset === key
                    ? 'bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]'
                    : 'bg-white text-[#5B616A] border-[#E7E2DA]'
                }`}
              >
                {label}
              </button>
            ))}

            {datePreset === 'custom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] text-xs font-mono-num"
                />
                <span className="text-xs text-[#5B616A]">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] text-xs font-mono-num"
                />
              </div>
            )}
          </div>

          {/* Dual-Format Export Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyPng}
              onClick={() => void handleExportPng()}
              className="h-10 px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ImageIcon className="w-4 h-4" />
              {busyPng ? 'Rendering...' : 'WhatsApp Card (HD PNG)'}
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="h-10 px-3.5 rounded-xl bg-[#141619] hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              Official A4 PDF
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-10 px-3.5 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E7E2DA] text-[#141619] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#0F766E]" />
              Excel / CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-10 px-3 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E7E2DA] text-[#5B616A] text-xs font-semibold inline-flex items-center gap-1.5"
              title="Print A4 Report"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>
      </div>

      {/* Printable Report Surface */}
      <div className="bg-white border border-[#E7E2DA] rounded-2xl p-5 sm:p-6 shadow-editorial print-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E7E2DA]">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
              {company?.name}
            </div>
            <h2 className="font-heading text-xl font-bold text-[#141619]">
              {activeTab === 'pipeline'
                ? 'Sales Pipeline & Revenue Report'
                : activeTab === 'reps'
                ? 'Sales Rep / Partner Performance & Commission Sheet'
                : 'Lead Source ROI Breakdown'}
            </h2>
          </div>
          <div className="font-mono-num text-xs text-[#5B616A]">Period: {dateRangeLabel}</div>
        </div>

        {activeTab === 'pipeline' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA]">
                <div className="text-[11px] font-semibold uppercase text-[#5B616A]">Active Pipeline</div>
                <div className="font-mono-num text-lg font-bold text-[#141619] mt-1">
                  {formatPKR(pipelineReport.totalPipeline)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA]">
                <div className="text-[11px] font-semibold uppercase text-[#5B616A]">Won Revenue</div>
                <div className="font-mono-num text-lg font-bold text-[#0F766E] mt-1">
                  {formatPKR(pipelineReport.wonRevenue)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA]">
                <div className="text-[11px] font-semibold uppercase text-[#5B616A]">Deals Won</div>
                <div className="font-mono-num text-lg font-bold text-[#141619] mt-1">
                  {pipelineReport.wonCount}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA]">
                <div className="text-[11px] font-semibold uppercase text-[#5B616A]">Conversion Rate</div>
                <div className="font-mono-num text-lg font-bold text-[#D97706] mt-1">
                  {formatPercent(pipelineReport.convRate)}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF8F5] border-y border-[#E7E2DA] text-xs uppercase text-[#5B616A]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Stage</th>
                    <th className="py-3 px-4 font-semibold text-right">Leads</th>
                    <th className="py-3 px-4 font-semibold text-right">Total Deal Value (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E2DA]">
                  {pipelineReport.byStage.map((row) => (
                    <tr key={row.stage.key} className="odd:bg-white even:bg-[#FAF8F5]/50">
                      <td className="py-3 px-4 font-semibold text-[#141619] flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${row.stage.dotClass}`} />
                        {row.stage.label}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">{row.count}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#141619]">
                        {formatPKR(row.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'reps' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-y border-[#E7E2DA] text-xs uppercase text-[#5B616A]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Sales Rep / Partner</th>
                  <th className="py-3 px-4 font-semibold text-right">Rate</th>
                  <th className="py-3 px-4 font-semibold text-right">Leads Handled</th>
                  <th className="py-3 px-4 font-semibold text-right">Deals Won</th>
                  <th className="py-3 px-4 font-semibold text-right">Revenue Generated</th>
                  <th className="py-3 px-4 font-semibold text-right">Commission Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2DA]">
                {repReport.map((r) => (
                  <tr key={r.rep.id} className="odd:bg-white even:bg-[#FAF8F5]/50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#141619]">{r.rep.name}</div>
                      <div className="text-xs font-mono-num text-[#5B616A]">{r.rep.phone}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">{r.rep.commission_percent}%</td>
                    <td className="py-3 px-4 text-right font-mono-num">{r.handledCount}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F766E]">
                      {r.wonCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold">
                      {formatPKR(r.revenue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#D97706]">
                      {formatPKR(r.commissionPayable)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'sources' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-y border-[#E7E2DA] text-xs uppercase text-[#5B616A]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Lead Source</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Leads</th>
                  <th className="py-3 px-4 font-semibold text-right">Deals Won</th>
                  <th className="py-3 px-4 font-semibold text-right">Win Rate</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Pipeline Value</th>
                  <th className="py-3 px-4 font-semibold text-right">Won Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2DA]">
                {sourceReport.map((r) => (
                  <tr key={r.source} className="odd:bg-white even:bg-[#FAF8F5]/50">
                    <td className="py-3 px-4 font-semibold text-[#141619]">{r.source}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{r.leadsCount}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F766E]">
                      {r.wonCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">{formatPercent(r.conv)}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{formatPKR(r.totalValue)}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F766E]">
                      {formatPKR(r.wonRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
