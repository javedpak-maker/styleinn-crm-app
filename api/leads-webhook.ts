/**
 * Vercel Serverless Webhook for Auto-Lead Capture
 * Supports Facebook Lead Ads (via Make.com / Zapier / Pabbly),
 * WordPress / Elementor forms, and WhatsApp Cloud API / WATI.
 *
 * POST /api/leads-webhook
 * Body JSON:
 * {
 *   "company_id": "your-company-id",
 *   "customer_name": "Bilal Ahmed",
 *   "phone": "+92 300 1234567",
 *   "business_name": "Optional",
 *   "city": "Lahore",
 *   "email": "optional@mail.com",
 *   "source": "Facebook Ads", // 'Website' | 'Facebook Ads' | 'WhatsApp'
 *   "interested_in": "10kW Solar System",
 *   "notes": "From FB Lead Form"
 * }
 */

const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID || 'styleinn-97062';

interface WebhookRequest {
  method?: string;
  body?: Record<string, unknown>;
}

interface WebhookResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void; end: () => void };
}

function toFirestoreFields(lead: Record<string, string | number | null>) {
  const fields: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(lead)) {
    if (val === null) {
      fields[key] = { nullValue: null };
    } else if (typeof val === 'number') {
      fields[key] = Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    } else {
      fields[key] = { stringValue: String(val) };
    }
  }
  return fields;
}

export default async function handler(req: WebhookRequest, res: WebhookResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
  }

  const body = req.body || {};
  const companyId = String(body.company_id || '').trim();
  const customerName = String(body.customer_name || body.full_name || body.name || '').trim();
  const phone = String(body.phone || body.phone_number || body.whatsapp || '').trim();

  if (!companyId || !customerName || !phone) {
    return res.status(400).json({
      error: 'Missing required fields: company_id, customer_name (or name), and phone.'
    });
  }

  const rawSource = String(body.source || 'Facebook Ads');
  const source = ['Website', 'Facebook Ads', 'WhatsApp'].includes(rawSource)
    ? rawSource
    : 'Facebook Ads';

  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const leadId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `wh-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const leadDoc = {
    id: leadId,
    company_id: companyId,
    assigned_rep_id: null,
    customer_name: customerName.slice(0, 150),
    business_name: String(body.business_name || body.company || '').trim().slice(0, 150),
    phone: phone.slice(0, 40),
    email: String(body.email || '').trim().slice(0, 150),
    city: String(body.city || '').trim().slice(0, 100),
    source,
    interested_in: String(body.interested_in || body.interest || body.campaign || 'Auto Lead')
      .trim()
      .slice(0, 200),
    deal_value_pkr: 0,
    commission_pkr: 0,
    stage: 'new',
    next_followup_date: today,
    notes: String(body.notes || body.message || '').trim().slice(0, 1500),
    created_at: now,
    updated_at: now
  };

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/crm_leads?documentId=${encodeURIComponent(leadId)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: toFirestoreFields(leadDoc) })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        error: 'Firestore rejected lead write. Ensure Public Auto-Lead Form is enabled for this company_id.',
        details: errText
      });
    }

    return res.status(201).json({
      success: true,
      lead_id: leadId,
      message: 'Lead captured into StyleInn CRM pipeline.'
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal webhook error'
    });
  }
}
