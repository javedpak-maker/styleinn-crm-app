import type { Company, Lead, SalesRep, WhatsAppTemplate } from '../types/crm';

function offsetDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function offsetIso(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString();
}

export const DEMO_COMPANY_ID = 'demo-company-alfatah-solar';

export function createDemoData(): {
  company: Company;
  salesReps: SalesRep[];
  leads: Lead[];
  templates: WhatsAppTemplate[];
} {
  const company: Company = {
    id: DEMO_COMPANY_ID,
    owner_user_id: 'demo-owner-alfatah',
    name: 'Al-Fatah Solar & Energy Solutions',
    owner_name: 'Mian Tariq Mahmood',
    owner_email: 'owner@alfatahsolar.pk',
    phone: '+92 300 1234567',
    address: 'Plot 42-C, Commercial Sector K, DHA Phase 5, Lahore',
    city: 'Lahore',
    logo_url: null,
    owner_pin: '1234',
    is_active: true,
    created_at: offsetIso(-90)
  };

  const salesReps: SalesRep[] = [
    {
      id: 'demo-rep-hira',
      company_id: DEMO_COMPANY_ID,
      name: 'Hira Tariq',
      phone: '+92 321 4455661',
      commission_percent: 8,
      is_active: true,
      created_at: offsetIso(-60)
    },
    {
      id: 'demo-rep-sana',
      company_id: DEMO_COMPANY_ID,
      name: 'Sana Malik',
      phone: '+92 333 8899112',
      commission_percent: 10,
      is_active: true,
      created_at: offsetIso(-45)
    },
    {
      id: 'demo-rep-usman',
      company_id: DEMO_COMPANY_ID,
      name: 'Usman Ali',
      phone: '+92 301 7766553',
      commission_percent: 12,
      is_active: true,
      created_at: offsetIso(-30)
    }
  ];

  const leads: Lead[] = [
    {
      id: 'demo-lead-1',
      company_id: DEMO_COMPANY_ID,
      assigned_rep_id: 'demo-rep-hira',
      customer_name: 'Chaudhry Kamran Akram',
      business_name: 'Kamran Textiles & Looms',
      phone: '+92 300 8421901',
      email: 'kamran@kamrantextiles.pk',
      city: 'Lahore',
      source: 'Referral',
      interested_in: '15kW Hybrid Solar + Net Metering (Longi Hi-MO 6)',
      deal_value_pkr: 850000,
      commission_pkr: 68000,
      stage: 'won',
      next_followup_date: null,
      notes: 'Advance 50% received via Meezan Bank transfer. Installation scheduled for Monday morning.',
      created_at: offsetIso(-12),
      updated_at: offsetIso(-1)
    },
    {
      id: 'demo-lead-2',
      company_id: DEMO_COMPANY_ID,
      assigned_rep_id: 'demo-rep-sana',
      customer_name: 'Dr. Ayesha Siddiqui',
      business_name: 'Siddiqui Dental & Implant Clinic',
      phone: '+92 321 9411220',
      email: 'dr.ayesha@siddiquidental.pk',
      city: 'Lahore',
      source: 'Facebook Ads',
      interested_in: '10kW On-Grid System + LESCO Green Meter',
      deal_value_pkr: 620000,
      commission_pkr: 62000,
      stage: 'quoted',
      next_followup_date: offsetDate(0), // Due Today
      notes: 'Sent PDF quotation with Inverex Nitrox 10kW. Clinic director reviewing with partner today.',
      created_at: offsetIso(-7),
      updated_at: offsetIso(-1)
    },
    {
      id: 'demo-lead-3',
      company_id: DEMO_COMPANY_ID,
      assigned_rep_id: 'demo-rep-usman',
      customer_name: 'Haji Muhammad Nadeem',
      business_name: 'Nadeem Cold Storage & Farms',
      phone: '+92 300 6623418',
      email: 'nadeem.farms@gmail.com',
      city: 'Multan',
      source: 'WhatsApp',
      interested_in: '20kW Commercial On-Grid + Elevated Structure',
      deal_value_pkr: 780000,
      commission_pkr: 93600,
      stage: 'demo',
      next_followup_date: offsetDate(-2), // Overdue
      notes: 'Technical site survey completed. Needs revised ROI payback chart on WhatsApp.',
      created_at: offsetIso(-9),
      updated_at: offsetIso(-3)
    },
    {
      id: 'demo-lead-4',
      company_id: DEMO_COMPANY_ID,
      assigned_rep_id: 'demo-rep-hira',
      customer_name: 'Bilal Ahmed Qureshi',
      business_name: 'Qureshi Residence (1 Kanal)',
      phone: '+92 334 5510922',
      email: 'bilal.qureshi@outlook.com',
      city: 'Islamabad',
      source: 'Website',
      interested_in: '8kW Hybrid + Lithium Battery Backup',
      deal_value_pkr: 540000,
      commission_pkr: 43200,
      stage: 'contacted',
      next_followup_date: offsetDate(0), // Due Today
      notes: 'Requested evening call after 6 PM. Comparing Jinko N-Type vs Canadian Solar.',
      created_at: offsetIso(-4),
      updated_at: offsetIso(-1)
    },
    {
      id: 'demo-lead-5',
      company_id: DEMO_COMPANY_ID,
      assigned_rep_id: 'demo-rep-sana',
      customer_name: 'Zainab Raza',
      business_name: 'Zainab Boutique Studio',
      phone: '+92 302 4418765',
      email: 'zainab@zainabstudio.pk',
      city: 'Lahore',
      source: 'Facebook Ads',
      interested_in: '5kW Hybrid System (2 ACs Backup)',
      deal_value_pkr: 365000,
      commission_pkr: 36500,
      stage: 'won',
      next_followup_date: null,
      notes: 'Closed in 4 days! Full payment cleared. Ask for Google review & referral next week.',
      created_at: offsetIso(-6),
      updated_at: offsetIso(0)
    },
    {
      id: 'demo-lead-6',
      company_id: DEMO_COMPANY_ID,
      assigned_rep_id: 'demo-rep-usman',
      customer_name: 'Engr. Fahad Mehmood',
      business_name: 'Mehmood Builders & Developers',
      phone: '+92 345 8120934',
      email: 'fahad@mehmoodbuilders.pk',
      city: 'Rawalpindi',
      source: 'Cold Call',
      interested_in: 'Annual Solar Panel Cleaning & Maintenance AMC',
      deal_value_pkr: 45000,
      commission_pkr: 5400,
      stage: 'new',
      next_followup_date: offsetDate(2), // Upcoming
      notes: 'Managing 6 townhomes in Bahria Town Phase 7. Interested in quarterly AMC package.',
      created_at: offsetIso(0),
      updated_at: offsetIso(0)
    },
    {
      id: 'demo-lead-7',
      company_id: DEMO_COMPANY_ID,
      assigned_rep_id: 'demo-rep-hira',
      customer_name: 'Sardar Waqas Khan',
      business_name: 'Khan Motors Showroom',
      phone: '+92 300 9192837',
      email: 'waqas@khanmotors.pk',
      city: 'Faisalabad',
      source: 'WhatsApp',
      interested_in: 'Inverter Upgrade & Earthing Audit',
      deal_value_pkr: 15000,
      commission_pkr: 1200,
      stage: 'quoted',
      next_followup_date: offsetDate(-1), // Overdue
      notes: 'Quick inspection + earthing quote shared on WhatsApp. Follow up before afternoon.',
      created_at: offsetIso(-5),
      updated_at: offsetIso(-2)
    },
    {
      id: 'demo-lead-8',
      company_id: DEMO_COMPANY_ID,
      assigned_rep_id: 'demo-rep-sana',
      customer_name: 'Salman Javed',
      business_name: 'Javed Pharmacy Chain',
      phone: '+92 312 6678900',
      email: 'salman@javedpharmacy.pk',
      city: 'Karachi',
      source: 'Cold Call',
      interested_in: '6kW Solar Backup for Cold Chain',
      deal_value_pkr: 290000,
      commission_pkr: 29000,
      stage: 'lost',
      next_followup_date: null,
      notes: 'Went with local Karachi vendor due to immediate same-day installation requirement.',
      created_at: offsetIso(-15),
      updated_at: offsetIso(-4)
    }
  ];

  const templates: WhatsAppTemplate[] = [
    {
      id: 'demo-tpl-1',
      company_id: DEMO_COMPANY_ID,
      title: 'Intro',
      message_body:
        'Assalam-o-Alaikum {name}! Thank you for reaching out to Al-Fatah Solar & Energy Solutions. Regarding your inquiry for {business}, we would love to prepare a custom solar savings estimate for you. What is a convenient time for a quick 5-minute call?',
      created_at: offsetIso(-60)
    },
    {
      id: 'demo-tpl-2',
      company_id: DEMO_COMPANY_ID,
      title: 'Send Demo',
      message_body:
        'Assalam-o-Alaikum {name}, sharing our latest project showcase & Tier-1 panel warranty details for {business}. We can also arrange a free engineering site survey this week. Let me know which day works best!',
      created_at: offsetIso(-60)
    },
    {
      id: 'demo-tpl-3',
      company_id: DEMO_COMPANY_ID,
      title: 'Gentle Follow-Up',
      message_body:
        'Assalam-o-Alaikum {name}, hope you are having a great week! Just checking in on your solar plan for {business}. Please let me know if you need any clarification on net metering or payback period.',
      created_at: offsetIso(-60)
    },
    {
      id: 'demo-tpl-4',
      company_id: DEMO_COMPANY_ID,
      title: 'Quotation Reminder',
      message_body:
        'Assalam-o-Alaikum {name}, a gentle reminder regarding the proposal we shared for {business}. Current panel pricing is locked until Friday — reply here if you would like us to reserve your installation slot.',
      created_at: offsetIso(-60)
    }
  ];

  return { company, salesReps, leads, templates };
}
