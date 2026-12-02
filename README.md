# Ledgerfy (`ledgerfy.in`) — Next.js + Supabase GST & E-Way Bill Backend Starter

Production-ready multi-tenant backend scaffold for **Ledgerfy** featuring PostgreSQL Row-Level Security (RLS), cached live GSTIN Portal lookup, server-side GST tax calculation, NIC E-Way Bill Rule 138 compliance APIs, and GSTR-1 JSON exports.

## 1. Quick Start
```bash
npm install
cp .env.example .env.local
```

## 2. Set Up Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query** and run `supabase/migrations/001_ledgerfy_schema.sql`.
3. Copy your Project URL, Anon Key, and Service Role Key into `.env.local`.

## 3. Connect Live GSTIN & E-Way Bill APIs
- Set `GSP_PROVIDER=gstincheck` or `GSP_PROVIDER=sandbox` in `.env.local` and add your GSP API keys (`GSP_API_KEY`, `GSP_API_SECRET`).
- Every GSTIN lookup is automatically cached for **7 days** in `public.gstin_lookup_cache` so repeated lookups cost ₹0.
- For local testing without paid keys, leave `GSP_PROVIDER=mock`.

## 4. API Endpoints Included
- `GET /api/gstin/lookup?gstin=06AAACT2727Q1ZW` — Cached live GSTIN taxpayer search
- `GET / POST /api/invoices` — Server-validated GST invoice engine (CGST/SGST vs IGST + EWB threshold detection)
- `POST /api/eway-bill/generate` — Generates E-Way Bill (enforces 180-day invoice age & Rule 138(10) distance validity)
- `POST /api/eway-bill/action` — Part-B vehicle update, validity extension, and 24-hour cancellation window
- `GET /api/reports/gstr1?from=2026-04-01&to=2026-11-30` — Filing-ready GSTR-1 JSON (B2B + Table 12 HSN)

## 5. Deploy Live to `app.ledgerfy.in`
1. Push this folder to a private GitHub repository.
2. Import into **Vercel** (or **Cloudflare Pages**), add your `.env.local` secrets under Environment Variables, and deploy.
3. Add `app.ledgerfy.in` under **Settings → Domains** and add the CNAME record at your domain registrar.
