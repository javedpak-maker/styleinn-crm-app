import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getTodayISO } from './formatters';

export const ROMAN_URDU_ADVANTAGES = [
  {
    title: 'Ek Bhi Lead Zaya Nahi Hogi',
    desc: 'WhatsApp, Facebook Ads, Cold Call ya Website se aane wali har inquiry ek hi jagah save rehti hai — register ya Excel sheets mein data gum hone ka khatra khatam.'
  },
  {
    title: 'Auto-Lead Capture (Public Form + Webhook + CSV)',
    desc: 'Har business ko apna Public Inquiry Form link aur Webhook API milti hai. Customer form fill kare ya Facebook Ad se lead aaye — seedha CRM Pipeline mein khud save ho jati hai.'
  },
  {
    title: '1-Tap WhatsApp Follow-Up',
    desc: 'Pehle se save templates select karein aur 1 click mein customer ke naam aur business ke sath WhatsApp open ho jata hai.'
  },
  {
    title: 'Mobile-First & Offline Support',
    desc: 'Internet ya bijli chali jaye tab bhi CRM chalta rehta hai. Internet wapis aate hi sara data khud-ba-khud cloud par sync ho jata hai.'
  },
  {
    title: 'Owner PIN Lock Security',
    desc: 'Sales team leads add aur follow-up kar sakti hai, lekin Owner ke 4-digit PIN ke baghair koi lead delete nahi kar sakta aur na total revenue/commissions dekh sakta hai.'
  },
  {
    title: 'Dual-Format Reports (HD PNG + A4 PDF)',
    desc: 'Mobile WhatsApp ke liye crisp HD PNG Card (bina zoom kiye saaf parhein) aur office/printing ke liye Official A4 PDF + Excel/CSV export.'
  },
  {
    title: 'Har Pakistani Business ke Liye Tayar',
    desc: 'Solar companies, real estate agencies, travel agencies, car showrooms aur digital agencies ke liye PKR (Rs.) currency aur local workflow ke sath.'
  }
];

export const ROMAN_URDU_FEATURES = [
  {
    module: 'Executive Dashboard',
    details: 'Active Pipeline (PKR), Is Mahinay ki Won Deals, Aaj aur Overdue Follow-Ups, Conversion Rate (%), aur Rep Leaderboard.'
  },
  {
    module: 'Auto-Lead Capture Suite',
    details: 'Public Inquiry Form Link (/inquiry/:id), Website Embed Code, Facebook/WhatsApp Webhook API (/api/leads-webhook), aur 1-Click Bulk CSV/Excel Lead Import.'
  },
  {
    module: 'Visual Sales Pipeline',
    details: 'Desktop par Kanban Board aur Mobile par Stage Filter Pills. 1-Tap progression (New → Contacted → Demo → Quoted → Won/Lost) + har lead ka PNG & PDF proposal.'
  },
  {
    module: 'Follow-Up Center',
    details: 'Overdue (Laal), Due Today (Amber), aur Upcoming grouping. WhatsApp Quick-Chat templates, Mark Done, aur 1-tap Reschedule.'
  },
  {
    module: 'Pro Reports Suite (Owner)',
    details: 'Pipeline & Revenue Report, Rep Performance & Commission Sheet, Lead Source ROI Breakdown, aur 1-Click Daily Owner WhatsApp Summary.'
  },
  {
    module: 'Team, Templates & Backup',
    details: 'Sales reps ka commission % set karein, custom WhatsApp templates banayein, aur 1-click full Excel/CSV ya JSON snapshot backup & restore karein.'
  },
  {
    module: 'Installable App (PWA / APK / .exe)',
    details: 'Browser se 1 click mein Android, iPhone ya Windows PC par install karein — bina Play Store ke jhanjhat ke.'
  }
];

export const ROMAN_URDU_USER_GUIDE = [
  {
    step: '1. Login aur Live Demo',
    points: [
      'App kholein: https://crm.styleinn.co.uk',
      'Apne diye gaye Email aur Password se sign in karein. Password bhoolne par "Forgot Password?" se reset link email par mangwa sakte hain.',
      'Trial dekhne ke liye "Try Live Demo" click karein (Demo Owner PIN: 1234).'
    ]
  },
  {
    step: '2. Manual Lead ya Auto-Lead Capture',
    points: [
      'Manual Lead: Dashboard ya Pipeline par "+ Add New Lead" click karke customer, PKR value, Rep aur Follow-Up Date save karein.',
      'Public Inquiry Form (Auto-Lead): Settings > Auto-Lead Capture se apna Public Form Link copy karein aur Website, Facebook Page, Instagram Bio ya WhatsApp Status par lagayein. Koi bhi form fill karega to lead foran Pipeline mein aa jayegi.',
      'Facebook Ads / WhatsApp Webhook: Settings mein diya gaya Webhook URL aur Company ID ko Make.com, Zapier, WordPress ya WATI mein lagayein — har ad lead auto-save hogi.',
      'Bulk CSV Import: Facebook Ads Manager ya Excel se download ki gayi CSV file Settings mein 1 click mein upload karein.'
    ]
  },
  {
    step: '3. Pipeline aur Follow-Ups Chalana',
    points: [
      'Pipeline mein har lead card par "Move to..." button se ek tap mein stage aage barhayein.',
      'Rozana subah Follow-Ups tab kholein: pehle Overdue (Laal) aur Due Today (Amber) leads par "WhatsApp Quick-Chat" se message bhejein.',
      'Baat hone ke baad "Reschedule" se agli tareekh set karein ya "Mark Done" kar dein.'
    ]
  },
  {
    step: '4. Owner Mode aur Sales Rep Mode (PIN Lock)',
    points: [
      'Staff ko phone ya PC dene se pehle top header se "Owner Mode" click karke "Sales Rep Mode" lock kar dein.',
      'Sales Rep Mode mein staff leads add/update kar sakta hai lekin delete, reports, aur settings band rahenge.',
      'Wapis Owner Mode kholne ke liye apna 4-digit Owner PIN dalein (Settings se PIN badla ja sakta hai).'
    ]
  },
  {
    step: '5. Reports, WhatsApp Cards & Full Backup',
    points: [
      'Reports tab se date range select karein aur WhatsApp Card (HD PNG), Official A4 PDF, ya Excel/CSV download karein.',
      'Ek click mein "Send Today\'s Summary on WhatsApp" se rozana ki sales report apne WhatsApp par bhejein.',
      'Settings > Full Data Backup se poora data CSV ya JSON snapshot mein mehfooz karein.'
    ]
  }
];

export function buildRomanUrduWhatsAppGuide(recipientName?: string): string {
  const greeting = recipientName
    ? `Assalam-o-Alaikum *${recipientName}*!`
    : `Assalam-o-Alaikum!`;

  return [
    greeting,
    ``,
    `*StyleInn Sales CRM (styleinn.co.uk) — Complete Guide, Auto-Leads & Features*`,
    `Pakistani sales teams (Solar, Real Estate, Travel, Car Showrooms & Agencies) ke liye tayar shuda mobile-first CRM.`,
    ``,
    `*KHAAS FAIDAY (ADVANTAGES):*`,
    `• Ek bhi WhatsApp ya Facebook lead zaya nahi hoti`,
    `• Auto-Lead Capture: Public Inquiry Form + Facebook/WhatsApp Webhook + Bulk CSV Import`,
    `• 1-Tap WhatsApp Quick-Chat templates (customer ke naam ke sath)`,
    `• Offline Mode — internet na ho tab bhi kaam chalta rehta hai`,
    `• Owner 4-Digit PIN Lock — staff leads delete ya revenue reports nahi dekh sakta`,
    `• HD PNG Mobile Reports + Official A4 PDF + Excel/CSV export`,
    ``,
    `*MAIN FEATURES:*`,
    `• Dashboard: Active Pipeline (PKR), Won Deals, Overdue Follow-Ups & Conversion %`,
    `• Auto-Lead Integrations: Website Form Link, FB Ads Webhook & Excel/CSV Import`,
    `• Sales Pipeline: Kanban + Mobile Cards (New → Contacted → Demo → Quoted → Won/Lost)`,
    `• Follow-Up Center: Overdue (Laal), Due Today (Amber) & Upcoming alerts`,
    `• Pro Reports: Pipeline Revenue, Rep Commission Sheet, Source ROI & Daily Owner Summary`,
    ``,
    `*QUICK TUTORIAL:*`,
    `1. Live Demo check karein: https://crm.styleinn.co.uk/?demo=true (Owner PIN: 1234)`,
    `2. Settings se apna Public Inquiry Form Link copy karke FB/Website par lagayein`,
    `3. Facebook Ads ya Excel se CSV import karein ya "+ Add New Lead" se manual entry karein`,
    `4. Rozana "Follow-Ups" tab se Overdue & Today leads ko 1-tap WhatsApp bhejein`,
    `5. "Reports" tab se HD PNG Card ya A4 PDF download karein`,
    ``,
    `Powered by Style Inn • styleinn.co.uk`
  ].join('\n');
}

export function exportRomanUrduGuidePdf(): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, 210, 36, 'F');
  doc.setTextColor(250, 248, 245);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text('StyleInn Sales CRM', 15, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Advantages, Features, Auto-Leads & User Guide (Roman Urdu)', 15, 23);
  doc.setFontSize(9);
  doc.setTextColor(210, 245, 240);
  doc.text('crm.styleinn.co.uk  |  styleinn.co.uk  |  Mobile-First Multi-Tenant Sales CRM', 15, 30);

  doc.setTextColor(20, 22, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. StyleInn CRM ke Khaas Faiday (Advantages)', 15, 47);

  autoTable(doc, {
    startY: 51,
    head: [['Faida (Advantage)', 'Tafseel (Details)']],
    body: ROMAN_URDU_ADVANTAGES.map((a) => [a.title, a.desc]),
    theme: 'striped',
    headStyles: { fillColor: [20, 22, 25], textColor: [255, 255, 255], fontSize: 9.5 },
    alternateRowStyles: { fillColor: [250, 248, 245] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 54 } },
    styles: { fontSize: 9, cellPadding: 3.5 }
  });

  const afterAdvY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 130;
  let nextY = afterAdvY + 10;
  if (nextY > 225) {
    doc.addPage();
    nextY = 20;
  }

  doc.setTextColor(20, 22, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('2. Mukammal Features List', 15, nextY);

  autoTable(doc, {
    startY: nextY + 4,
    head: [['Module', 'Features']],
    body: ROMAN_URDU_FEATURES.map((f) => [f.module, f.details]),
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255], fontSize: 9.5 },
    alternateRowStyles: { fillColor: [250, 248, 245] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 48 } },
    styles: { fontSize: 9, cellPadding: 3.5 }
  });

  doc.addPage();
  doc.setFillColor(20, 22, 25);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(250, 248, 245);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('3. Step-by-Step User Guide & Auto-Lead Tutorial', 15, 14);

  autoTable(doc, {
    startY: 30,
    head: [['Step', 'Instructions (Roman Urdu)']],
    body: ROMAN_URDU_USER_GUIDE.map((g) => [g.step, g.points.map((p) => `• ${p}`).join('\n')]),
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255], fontSize: 9.5 },
    alternateRowStyles: { fillColor: [250, 248, 245] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 } },
    styles: { fontSize: 9.2, cellPadding: 4, lineColor: [231, 226, 218] }
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 110);
    doc.text(
      `StyleInn CRM • styleinn.co.uk • User Guide & Advantages (Roman Urdu) — Page ${i} of ${pageCount}`,
      15,
      287
    );
  }

  doc.save(`StyleInn-CRM-Guide-Roman-Urdu-${getTodayISO()}.pdf`);
}

export async function exportRomanUrduGuidePng(): Promise<void> {
  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-9999px';
  wrapper.style.top = '0';
  wrapper.style.width = '420px';
  wrapper.style.background = '#FAF8F5';
  wrapper.style.fontFamily = "'Inter', system-ui, sans-serif";

  const advHtml = ROMAN_URDU_ADVANTAGES.slice(0, 6)
    .map(
      (a) => `
      <div style="padding:7px 0;border-bottom:1px solid #F0ECE6;">
        <div style="font-size:13px;font-weight:700;color:#0F766E;">✓ ${a.title}</div>
        <div style="font-size:11.5px;color:#374151;margin-top:2px;line-height:1.45;">${a.desc}</div>
      </div>`
    )
    .join('');

  const stepsHtml = ROMAN_URDU_USER_GUIDE.map(
    (g) => `
      <div style="background:#FAF8F5;border:1px solid #E7E2DA;border-radius:10px;padding:8px 11px;margin-bottom:7px;">
        <div style="font-size:12px;font-weight:700;color:#141619;">${g.step}</div>
        <div style="font-size:11px;color:#5B616A;margin-top:2px;line-height:1.4;">${g.points[0]}</div>
      </div>`
  ).join('');

  wrapper.innerHTML = `
    <div style="width:420px;background:#FAF8F5;padding:18px;box-sizing:border-box;color:#141619;">
      <div style="background:#FFFFFF;border:1px solid #E7E2DA;border-radius:18px;overflow:hidden;box-shadow:0 4px 16px rgba(20,22,25,0.06);">
        <div style="background:#0F766E;padding:20px;color:#FAF8F5;">
          <div style="font-size:10px;letter-spacing:0.14em;text-transform:uppercase;font-weight:700;opacity:0.9;">Style Inn • styleinn.co.uk</div>
          <div style="font-size:21px;font-weight:800;margin-top:4px;font-family:'Plus Jakarta Sans',sans-serif;">StyleInn Sales CRM</div>
          <div style="font-size:12px;margin-top:4px;opacity:0.92;">Faiday, Auto-Leads &amp; Tutorial (Roman Urdu)</div>
        </div>
        <div style="padding:18px 20px;">
          <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#141619;margin-bottom:6px;">
            Khaas Faiday (Advantages)
          </div>
          ${advHtml}

          <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#141619;margin:14px 0 8px;">
            Quick Tutorial
          </div>
          ${stepsHtml}
        </div>
        <div style="background:#141619;color:#FAF8F5;padding:13px 20px;text-align:center;">
          <div style="font-size:12px;font-weight:700;">App: crm.styleinn.co.uk</div>
          <div style="font-size:10.5px;opacity:0.8;margin-top:2px;">Live Demo: crm.styleinn.co.uk/?demo=true (PIN: 1234)</div>
        </div>
      </div>
    </div>
  `;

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
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `StyleInn-CRM-Guide-Card-${getTodayISO()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  } finally {
    document.body.removeChild(wrapper);
  }
}
