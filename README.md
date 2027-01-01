# StyleInn CRM (`styleinn.co.uk`)

Production-ready **Multi-Tenant Customer Management & Sales CRM** built with React, Vite, TypeScript, Tailwind CSS, Dexie (Offline-First IndexedDB), and Supabase.

## Key Capabilities
- **Editorial Mobile-First UI:** Warm Alabaster (`#FAF8F5`), Deep Ink (`#141619`), Studio Emerald (`#0F766E`), `Plus Jakarta Sans` + `Inter` + `JetBrains Mono` for PKR currency & metrics.
- **Complete Auth & Password Reset:** `/login`, inline Forgot Password, `/reset-password` update flow, plus 1-click Live Demo Mode (`/?demo=true`).
- **Super Admin Zero-Logout Provisioning (`/super-admin`):** Create client Supabase Auth users via an isolated ephemeral client (`persistSession: false`), insert into `companies`, and generate a WhatsApp-ready credentials card.
- **Sales Pipeline & Follow-Up Center:** Kanban + mobile stage-pill card list, 1-tap stage progression, Overdue/Today/Upcoming follow-up grouping, and customizable WhatsApp Quick-Chat templates.
- **Dual-Format Reporting Engine:** 400px Mobile WhatsApp Card (HD PNG via `html2canvas`), Official A4 PDF (`jspdf`), Excel/CSV export, and 1-click Owner Daily WhatsApp Summary.
- **Owner PIN Lock & Backup:** Toggle between `Owner Mode` and `Sales Rep Mode` (default Demo PIN: `1234`), plus full JSON snapshot backup/restore.
- **Offline-First PWA, Android APK (Capacitor) & Windows `.exe` (Electron):** Includes `vite-plugin-pwa`, `capacitor.config.ts`, `electron/main.cjs`, and manual-trigger GitHub Actions workflows.

## Setup
1. Copy `.env.example` to `.env` and fill in your Supabase URL, Anon Key, and `VITE_SUPER_ADMIN_EMAIL`.
2. Run `supabase-schema.sql` in your Supabase SQL Editor.
3. Run locally:
   ```bash
   npm install
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```
