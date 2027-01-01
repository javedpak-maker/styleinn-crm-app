import type { Lead, LeadSource } from '../types/crm';
import { getTodayISO } from './formatters';

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const VALID_SOURCES: LeadSource[] = ['WhatsApp', 'Facebook Ads', 'Cold Call', 'Referral', 'Website'];

export function parseLeadsCsv(
  csvText: string
): Array<Partial<Lead> & { customer_name: string; phone: string }> {
  const clean = csvText.replace(/^\uFEFF/, '').trim();
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
  const findCol = (aliases: string[]) => headers.findIndex((h) => aliases.includes(h));

  const nameIdx = findCol(['customer_name', 'full_name', 'name', 'client_name', 'lead_name']);
  const phoneIdx = findCol(['phone', 'phone_number', 'whatsapp', 'mobile', 'contact']);
  const businessIdx = findCol(['business_name', 'business', 'company', 'company_name']);
  const emailIdx = findCol(['email', 'email_address']);
  const cityIdx = findCol(['city', 'location']);
  const sourceIdx = findCol(['source', 'lead_source', 'platform']);
  const interestIdx = findCol(['interested_in', 'interest', 'product', 'service', 'campaign']);
  const valueIdx = findCol(['deal_value_pkr', 'deal_value', 'value', 'amount', 'budget']);
  const notesIdx = findCol(['notes', 'note', 'comments', 'message']);

  if (nameIdx === -1 || phoneIdx === -1) {
    throw new Error('CSV must include "customer_name" (or "name") and "phone" columns.');
  }

  const today = getTodayISO();
  const parsed: Array<Partial<Lead> & { customer_name: string; phone: string }> = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const customer_name = (cols[nameIdx] || '').trim();
    const phone = (cols[phoneIdx] || '').trim();
    if (!customer_name || !phone) continue;

    const rawSource = sourceIdx >= 0 ? (cols[sourceIdx] || '').trim() : '';
    const matchedSource =
      VALID_SOURCES.find((s) => s.toLowerCase() === rawSource.toLowerCase()) || 'Facebook Ads';

    const rawVal = valueIdx >= 0 ? Number((cols[valueIdx] || '0').replace(/[^\d.]/g, '')) : 0;

    parsed.push({
      customer_name,
      phone,
      business_name: businessIdx >= 0 ? cols[businessIdx] || '' : '',
      email: emailIdx >= 0 ? cols[emailIdx] || '' : '',
      city: cityIdx >= 0 ? cols[cityIdx] || '' : '',
      source: matchedSource,
      interested_in: interestIdx >= 0 ? cols[interestIdx] || '' : '',
      deal_value_pkr: Number.isFinite(rawVal) ? rawVal : 0,
      stage: 'new',
      next_followup_date: today,
      notes: notesIdx >= 0 ? cols[notesIdx] || '' : ''
    });
  }

  return parsed;
}

export function downloadSampleLeadsCsv(): void {
  const sample = [
    'customer_name,phone,business_name,city,email,source,interested_in,deal_value_pkr,notes',
    'Hamza Tariq,+92 300 5544332,Tariq Associates,Lahore,hamza@example.pk,Facebook Ads,10kW Hybrid Solar System,650000,Facebook Lead Form',
    'Nadia Karim,+92 321 7788990,Karim Clinic,Islamabad,nadia@example.pk,WhatsApp,8kW On-Grid Solar,520000,Asked for site survey'
  ].join('\n');

  const blob = new Blob(['\uFEFF' + sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'styleinn-crm-sample-leads.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
