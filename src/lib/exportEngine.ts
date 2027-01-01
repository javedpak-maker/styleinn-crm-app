import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  buildWhatsAppUrl,
  formatDisplayDate,
  formatPercent,
  formatPKR,
  getTodayISO
} from './formatters';
import { LEAD_STAGES, type Company, type Lead, type SalesRep } from '../types/crm';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Capture an offscreen 400px vertical Mobile WhatsApp Card as an HD PNG (scale 2.5)
 * Zero pinch-to-zoom on WhatsApp mobile screens.
 */
export async function exportMobileWhatsAppCardPng(htmlContent: string, filename: string): Promise<void> {
  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-9999px';
  wrapper.style.top = '0';
  wrapper.style.width = '400px';
  wrapper.style.background = '#FAF8F5';
  wrapper.style.fontFamily = "'Inter', system-ui, sans-serif";
  wrapper.innerHTML = htmlContent;
  document.body.appendChild(wrapper);

  try {
    const canvas = await html2canvas(wrapper, {
      scale: 2.5,
      backgroundColor: '#FAF8F5',
      useCORS: true,
      logging: false
    });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
    if (blob) {
      downloadBlob(blob, filename);
    }
  } finally {
    document.body.removeChild(wrapper);
  }
}

export async function exportLeadWhatsAppCard(lead: Lead, company: Company, repName: string): Promise<void> {
  const stageMeta = LEAD_STAGES.find((s) => s.key === lead.stage);
  const stageColor =
    lead.stage === 'won'
      ? '#0F766E'
      : lead.stage === 'lost'
      ? '#DC2626'
      : lead.stage === 'quoted'
      ? '#D97706'
      : '#141619';

  const html = `
    <div style="width:400px;background:#FAF8F5;padding:20px;box-sizing:border-box;color:#141619;">
      <div style="background:#FFFFFF;border:1px solid #E7E2DA;border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(20,22,25,0.06);">
        <div style="background:#0F766E;padding:18px 20px;color:#FAF8F5;">
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;opacity:0.85;font-weight:600;">Proposal & Deal Summary</div>
          <div style="font-size:20px;font-weight:800;margin-top:4px;font-family:'Plus Jakarta Sans',sans-serif;">${escapeHtml(company.name)}</div>
          <div style="font-size:12px;opacity:0.9;margin-top:2px;">${escapeHtml(company.phone)} • ${escapeHtml(company.city || company.address)}</div>
        </div>
        <div style="padding:20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <span style="font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;background:#FAF8F5;border:1px solid ${stageColor};color:${stageColor};text-transform:uppercase;">
              ${escapeHtml(stageMeta?.label || lead.stage)}
            </span>
            <span style="font-size:12px;color:#5B616A;font-family:'JetBrains Mono',monospace;">${formatDisplayDate(lead.updated_at)}</span>
          </div>

          <div style="font-size:19px;font-weight:700;color:#141619;">${escapeHtml(lead.customer_name)}</div>
          ${lead.business_name ? `<div style="font-size:14px;color:#5B616A;margin-top:2px;">${escapeHtml(lead.business_name)}</div>` : ''}

          <div style="margin-top:16px;background:#FAF8F5;border:1px solid #E7E2DA;border-radius:12px;padding:14px;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#5B616A;font-weight:600;">Estimated Deal Value</div>
            <div style="font-size:26px;font-weight:700;color:#0F766E;font-family:'JetBrains Mono',monospace;margin-top:2px;">${formatPKR(lead.deal_value_pkr)}</div>
          </div>

          <div style="margin-top:14px;font-size:13px;line-height:1.6;">
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #F0ECE6;">
              <span style="color:#5B616A;">Requirement</span>
              <span style="font-weight:600;text-align:right;max-width:220px;">${escapeHtml(lead.interested_in || 'General Consultation')}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #F0ECE6;">
              <span style="color:#5B616A;">City & Source</span>
              <span style="font-weight:600;">${escapeHtml(lead.city || 'Pakistan')} • ${escapeHtml(lead.source)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #F0ECE6;">
              <span style="color:#5B616A;">Sales Advisor</span>
              <span style="font-weight:600;">${escapeHtml(repName)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:6px 0;">
              <span style="color:#5B616A;">Next Follow-Up</span>
              <span style="font-weight:600;font-family:'JetBrains Mono',monospace;">${formatDisplayDate(lead.next_followup_date)}</span>
            </div>
          </div>

          ${
            lead.notes
              ? `<div style="margin-top:14px;padding:12px;background:#FAF8F5;border-radius:10px;font-size:12px;color:#374151;line-height:1.5;">
                  <div style="font-weight:700;margin-bottom:4px;color:#141619;">Notes</div>
                  ${escapeHtml(lead.notes)}
                </div>`
              : ''
          }
        </div>
        <div style="padding:12px 20px;background:#FAF8F5;border-top:1px solid #E7E2DA;font-size:11px;color:#5B616A;text-align:center;">
          Prepared via StyleInn CRM • styleinn.co.uk
        </div>
      </div>
    </div>
  `;

  await exportMobileWhatsAppCardPng(
    html,
    `proposal-${lead.customer_name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
  );
}

export function exportLeadProposalPdf(lead: Lead, company: Company, repName: string): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  // Header band
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(250, 248, 245);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(company.name, 16, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${company.address || company.city || ''}  |  ${company.phone}`, 16, 23);
  doc.text(`PROPOSAL & LEAD SUMMARY  •  ${formatDisplayDate(getTodayISO())}`, 16, 29);

  // Client details
  doc.setTextColor(20, 22, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`Prepared for: ${lead.customer_name}`, 16, 48);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Business: ${lead.business_name || 'Individual'}   |   City: ${lead.city || '—'}   |   Phone: ${lead.phone}`, 16, 55);

  // KPI summary boxes
  const boxes = [
    { label: 'DEAL VALUE (PKR)', value: formatPKR(lead.deal_value_pkr) },
    { label: 'CURRENT STAGE', value: lead.stage.toUpperCase() },
    { label: 'SALES ADVISOR', value: repName }
  ];
  boxes.forEach((b, idx) => {
    const x = 16 + idx * 60;
    doc.setFillColor(250, 248, 245);
    doc.setDrawColor(231, 226, 218);
    doc.roundedRect(x, 63, 56, 22, 2, 2, 'FD');
    doc.setFontSize(8);
    doc.setTextColor(91, 97, 106);
    doc.text(b.label, x + 4, 70);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(20, 22, 25);
    doc.text(b.value, x + 4, 79);
  });

  autoTable(doc, {
    startY: 94,
    head: [['Field', 'Details']],
    body: [
      ['Requirement / Interest', lead.interested_in || '—'],
      ['Lead Source', lead.source],
      ['Email', lead.email || '—'],
      ['Next Follow-Up Date', formatDisplayDate(lead.next_followup_date)],
      ['Notes', lead.notes || 'No additional notes']
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [250, 248, 245] },
    styles: { fontSize: 10, cellPadding: 4 }
  });

  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text('Generated by StyleInn CRM (styleinn.co.uk)', 16, 285);
  doc.save(`proposal-${lead.customer_name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

export async function exportReportWhatsAppCard(params: {
  company: Company;
  title: string;
  dateRangeLabel: string;
  kpis: { label: string; value: string; accent?: string }[];
  rows: { label: string; sub?: string; value: string }[];
  filename: string;
}): Promise<void> {
  const kpiHtml = params.kpis
    .map(
      (k) => `
      <div style="background:#FAF8F5;border:1px solid #E7E2DA;border-radius:10px;padding:10px 12px;">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:#5B616A;font-weight:600;">${escapeHtml(k.label)}</div>
        <div style="font-size:17px;font-weight:700;margin-top:3px;font-family:'JetBrains Mono',monospace;color:${k.accent || '#141619'};">${escapeHtml(k.value)}</div>
      </div>`
    )
    .join('');

  const rowsHtml = params.rows
    .map(
      (r) => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid #F0ECE6;">
        <div>
          <div style="font-size:13px;font-weight:600;color:#141619;">${escapeHtml(r.label)}</div>
          ${r.sub ? `<div style="font-size:11px;color:#5B616A;">${escapeHtml(r.sub)}</div>` : ''}
        </div>
        <div style="font-size:13px;font-weight:700;font-family:'JetBrains Mono',monospace;color:#0F766E;text-align:right;">${escapeHtml(r.value)}</div>
      </div>`
    )
    .join('');

  const html = `
    <div style="width:400px;background:#FAF8F5;padding:18px;box-sizing:border-box;color:#141619;">
      <div style="background:#FFFFFF;border:1px solid #E7E2DA;border-radius:16px;overflow:hidden;">
        <div style="background:#141619;padding:18px 20px;color:#FAF8F5;">
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#5EEAD4;font-weight:700;">${escapeHtml(params.company.name)}</div>
          <div style="font-size:19px;font-weight:800;margin-top:4px;font-family:'Plus Jakarta Sans',sans-serif;">${escapeHtml(params.title)}</div>
          <div style="font-size:11px;opacity:0.8;margin-top:4px;font-family:'JetBrains Mono',monospace;">${escapeHtml(params.dateRangeLabel)}</div>
        </div>
        <div style="padding:18px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
            ${kpiHtml}
          </div>
          <div>${rowsHtml}</div>
        </div>
        <div style="padding:10px 18px;background:#FAF8F5;border-top:1px solid #E7E2DA;font-size:11px;color:#5B616A;text-align:center;">
          StyleInn CRM Executive Snapshot • ${formatDisplayDate(getTodayISO())}
        </div>
      </div>
    </div>
  `;

  await exportMobileWhatsAppCardPng(html, params.filename);
}

export function exportReportA4Pdf(params: {
  company: Company;
  title: string;
  dateRangeLabel: string;
  kpis: { label: string; value: string }[];
  headers: string[];
  rows: (string | number)[][];
  filename: string;
}): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  doc.setFillColor(20, 22, 25);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(250, 248, 245);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(params.company.name, 15, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(params.title, 15, 22);
  doc.setFontSize(9);
  doc.setTextColor(200, 230, 225);
  doc.text(`Period: ${params.dateRangeLabel}  •  Generated: ${formatDisplayDate(getTodayISO())}`, 15, 28);

  const boxWidth = (180 - (params.kpis.length - 1) * 4) / Math.max(params.kpis.length, 1);
  params.kpis.forEach((kpi, idx) => {
    const x = 15 + idx * (boxWidth + 4);
    doc.setFillColor(250, 248, 245);
    doc.setDrawColor(231, 226, 218);
    doc.roundedRect(x, 40, boxWidth, 21, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(91, 97, 106);
    doc.text(kpi.label.toUpperCase(), x + 3, 47);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 118, 110);
    doc.text(kpi.value, x + 3, 56);
  });

  autoTable(doc, {
    startY: 69,
    head: [params.headers],
    body: params.rows,
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255], fontSize: 9 },
    alternateRowStyles: { fillColor: [250, 248, 245] },
    styles: { fontSize: 9, cellPadding: 3.5 }
  });

  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(`${params.company.name} • ${params.company.phone} • Powered by StyleInn CRM`, 15, 286);
  doc.save(params.filename);
}

export function exportCsv(headers: string[], rows: (string | number | null | undefined)[][], filename: string): void {
  const escapeCsv = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename);
}

export function exportFullJsonBackup(data: {
  company: Company;
  salesReps: SalesRep[];
  leads: Lead[];
  templates: unknown[];
}): void {
  const payload = {
    exported_at: new Date().toISOString(),
    app: 'StyleInn CRM',
    ...data
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `styleinn-crm-backup-${getTodayISO()}.json`);
}

export function openDailyOwnerSummaryWhatsApp(company: Company, leads: Lead[]): void {
  const today = getTodayISO();
  const newToday = leads.filter((l) => l.created_at.slice(0, 10) === today).length;
  const wonToday = leads.filter((l) => l.stage === 'won' && l.updated_at.slice(0, 10) === today);
  const wonTodayValue = wonToday.reduce((sum, l) => sum + l.deal_value_pkr, 0);
  const followUpsDue = leads.filter(
    (l) => l.stage !== 'won' && l.stage !== 'lost' && l.next_followup_date && l.next_followup_date <= today
  ).length;
  const activePipelineValue = leads
    .filter((l) => l.stage !== 'won' && l.stage !== 'lost')
    .reduce((sum, l) => sum + l.deal_value_pkr, 0);
  const totalWon = leads.filter((l) => l.stage === 'won').length;
  const closedTotal = leads.filter((l) => l.stage === 'won' || l.stage === 'lost').length;
  const convRate = closedTotal > 0 ? (totalWon / closedTotal) * 100 : 0;

  const message = [
    `*${company.name} — Daily Sales Summary*`,
    `Date: ${formatDisplayDate(today)}`,
    ``,
    `• New Leads Today: ${newToday}`,
    `• Deals Won Today: ${wonToday.length} (${formatPKR(wonTodayValue)})`,
    `• Follow-Ups Due / Overdue: ${followUpsDue}`,
    `• Active Pipeline Value: ${formatPKR(activePipelineValue)}`,
    `• Win Conversion Rate: ${formatPercent(convRate)}`,
    ``,
    `Sent via StyleInn CRM`
  ].join('\n');

  window.open(buildWhatsAppUrl(company.phone, message), '_blank', 'noopener,noreferrer');
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
