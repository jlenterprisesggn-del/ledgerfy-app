import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import LedgerfyLogo from "@/components/LedgerfyLogo";

const FAQS = [
  {
    q: "Which is the cheapest GST billing and E-Way Bill software in India?",
    a: "Ledgerfy offers a Free Forever plan (up to 50 GST invoices/month) and a full Starter plan at ₹99/month (₹999/year) — roughly 50% cheaper than Vyapar and myBillBook, and over 70% cheaper than Zoho Books.",
  },
  {
    q: "Can Ledgerfy auto-fetch customer and supplier details from a GSTIN?",
    a: "Yes. Enter any 15-digit GSTIN while creating a party, sale invoice, or purchase bill and Ledgerfy automatically validates the format, detects the state for CGST/SGST vs IGST, and fills the legal name, address, and pincode.",
  },
  {
    q: "Does Ledgerfy support Purchase Bills, Input Tax Credit (ITC), Stock & Daily Cashbook?",
    a: "Yes. Recording a supplier purchase bill automatically adds stock into your inventory, calculates Input GST (ITC), tracks supplier payables (To Pay), and updates your GSTR-3B Net GST Payable and Profit & Loss statement.",
  },
  {
    q: "Can I generate E-Way Bills and download CA-ready GSTR-1 & GSTR-3B reports?",
    a: "Yes. Ledgerfy automatically detects Rule 138 E-Way Bill thresholds (₹50,000 inter-state and state-specific intra-state limits), generates Form GST EWB-01 + NIC Bulk JSON, and lets you download a 1-click CA Monthly GST Pack.",
  },
  {
    q: "How is Ledgerfy better than Vyapar and myBillBook for business owners with staff?",
    a: "Ledgerfy includes a 1-click Owner vs. Staff Privacy Mode that hides total revenue, purchase prices, profit margins, and business settings when billing staff operate the counter—plus works smoothly on Mac, Windows, Android, and iOS browsers without OTP login friction.",
  },
  {
    q: "Can I print both A4 GST Tax Invoices and 80mm Thermal POS Receipts?",
    a: "Yes. Every invoice can be printed as a full A4 GST Tax Invoice (with HSN summary and UPI QR) or switched to an 80mm Thermal POS slip in one click, and shared via WhatsApp with a live online UPI payment link.",
  },
];

export default async function LandingPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Ledgerfy",
      alternateName: "Ledgerfy Simple GST Billing",
      url: "https://ledgerfy.in",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Windows, macOS, Android, iOS",
      inLanguage: "en-IN",
      description:
        "India's simplest cloud GST billing, E-Way Bill, Purchase ITC, Inventory, Daily Cashbook, and GSTR-1/3B accounting software starting at ₹0/mo.",
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "INR",
        lowPrice: "0",
        highPrice: "249",
        offerCount: "3",
      },
      featureList: [
        "GST Tax Invoices (CGST/SGST & IGST Auto-Split)",
        "Live 15-Digit GSTIN Auto-Fetch",
        "Rule 138 E-Way Bill & NIC Bulk JSON",
        "Purchase Bills & Input Tax Credit (ITC)",
        "Inventory, Stock Valuation & Low-Stock Alerts",
        "Daily Cashbook & Business Expense Tracker",
        "Party-Wise Khata Statement & WhatsApp Share",
        "Public Shareable Invoice & UPI Pay Links",
        "A4 Tax Invoice & 80mm Thermal POS Print",
        "1-Click CA Monthly GST Pack (GSTR-1 & GSTR-3B)",
        "Owner vs. Staff Privacy Mode",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Ledgerfy",
      url: "https://ledgerfy.in",
      areaServed: "IN",
      slogan: "Simple GST Billing",
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <div className="min-h-screen bg-white text-ink-900">
      {/* Structured Data for Google Rich Snippets */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-ink-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <LedgerfyLogo variant="light" size="md" showTagline />
          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-ink-600">
            <a href="#features" className="hover:text-ink-900">Features</a>
            <a href="#compare" className="hover:text-ink-900">Compare</a>
            <a href="#pricing" className="hover:text-ink-900">Pricing (₹99/mo)</a>
            <a href="#faq" className="hover:text-ink-900">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <Link href="/dashboard" className="px-4 py-2 rounded-xl bg-ledgerfy-gradient bg-ledgerfy-gradient-hover text-white text-xs font-bold shadow-sm transition">
                Open Dashboard &rarr;
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-xs font-bold text-ink-600 hover:text-ink-900 px-3 py-2">Sign In</Link>
                <Link href="/login" className="px-4 py-2 rounded-xl bg-ledgerfy-gradient bg-ledgerfy-gradient-hover text-white text-xs font-bold shadow-sm transition">
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-12 text-center space-y-6">
        <span className="inline-block px-3.5 py-1 rounded-full bg-indigoBrand-50 border border-indigoBrand-100 text-indigoBrand-700 text-xs font-bold">
          50% Cheaper Than Vyapar &amp; myBillBook · Built for Indian SMEs &amp; B2B
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ink-900 max-w-4xl mx-auto leading-tight">
          India&apos;s Fastest GST Billing, E-Way Bill &amp; Accounting Software —{" "}
          <span className="bg-clip-text text-transparent bg-ledgerfy-gradient">Starting at ₹99/month.</span>
        </h1>
        <p className="text-base text-ink-600 max-w-2xl mx-auto">
          Create GST invoices in 15 seconds, auto-fetch party GSTINs, record supplier purchases (ITC), track inventory &amp; daily cashbook, print A4 or 80mm thermal receipts, and share WhatsApp UPI payment links.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href={user ? "/dashboard" : "/login"} className="px-6 py-3 rounded-xl bg-ledgerfy-gradient bg-ledgerfy-gradient-hover text-white text-sm font-bold shadow-md transition">
            {user ? "Go to Workspace" : "Start Free Forever (No Card Needed)"}
          </Link>
          <a href="#compare" className="px-6 py-3 rounded-xl border border-ink-200 hover:bg-ink-50 text-ink-800 text-sm font-bold transition">
            Compare with Vyapar &amp; Tally
          </a>
        </div>
      </section>

      {/* Core Modules Grid */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink-900">Everything Your Business Needs in One Cloud OS</h2>
          <p className="text-xs sm:text-sm text-ink-600 mt-1">No bloated menus, no desktop lock-in, no surprise add-on fees.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { tag: "Sales & POS", title: "GST Invoices, Quotes & 80mm Thermal", desc: "Auto CGST/SGST vs IGST split, barcode quick-scan, A4 & 80mm thermal receipts, 1-click Quotation-to-Bill, and WhatsApp UPI pay links." },
            { tag: "Purchases & ITC", title: "Purchase Bills & Auto Stock-In", desc: "Record supplier bills with GSTIN auto-fetch, automatically increase stock quantities, track payables (To Pay), and claim full Input Tax Credit." },
            { tag: "Rule 138 Ready", title: "Integrated E-Way Bill Center", desc: "Automatic ₹50,000 / state threshold detection, 180-day GSTN age check, 200 km/day validity calculator, Form GST EWB-01 print, and NIC Bulk JSON." },
            { tag: "Cash & Khata", title: "Daily Expenses, Cashbook & Party Khata", desc: "Track Cash-in-Hand vs Bank/UPI balance, daily expenses by category, party-wise debit/credit statements, and overdue receivables aging reminders." },
            { tag: "CA Ready", title: "1-Click CA Monthly GST Pack", desc: "Export GSTR-1 Sales, Purchase ITC, HSN Table 12, GSTR-3B Net Tax Payable, Day Book, and live Profit & Loss statement in one click." },
            { tag: "Owner Control", title: "Staff Privacy Mode & Tally Shortcuts", desc: "Hide total revenue, purchase margins, and settings when billing staff use the counter. Full keyboard shortcuts (Alt+N, Alt+P, Alt+X) for rapid billing." },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border border-ink-200 p-6 bg-ink-50/50 space-y-2">
              <div className="text-[11px] font-bold uppercase text-indigoBrand-600">{f.tag}</div>
              <h3 className="text-base font-extrabold text-ink-900">{f.title}</h3>
              <p className="text-xs text-ink-600 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Competitor Comparison Table (High-Intent SEO Section) */}
      <section id="compare" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink-900">Why Indian Businesses Switch to Ledgerfy</h2>
          <p className="text-xs sm:text-sm text-ink-600 mt-1">Transparent pricing with zero hidden charges — built for speed and owner privacy.</p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-ink-200 shadow-sm">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-[#0b162c] text-white uppercase">
              <tr>
                <th className="p-4">Feature</th>
                <th className="p-4 text-brand-400 font-extrabold">Ledgerfy.in</th>
                <th className="p-4">Vyapar</th>
                <th className="p-4">myBillBook</th>
                <th className="p-4">Zoho Books</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100 bg-white">
              <tr><td className="p-4 font-bold">Annual Starting Price</td><td className="p-4 font-extrabold text-brand-700">₹999/yr (or ₹0 Free)</td><td className="p-4">~₹1,999/yr</td><td className="p-4">~₹1,499–2,499/yr</td><td className="p-4">₹8,988/yr</td></tr>
              <tr><td className="p-4 font-bold">Works on Mac, Windows &amp; Mobile Web</td><td className="p-4 font-bold text-brand-700">Yes (Cloud Native)</td><td className="p-4">Windows / App only</td><td className="p-4">Yes</td><td className="p-4">Yes</td></tr>
              <tr><td className="p-4 font-bold">Owner vs. Staff Privacy Mode</td><td className="p-4 font-bold text-brand-700">1-Click Built-in</td><td className="p-4">Limited on iOS</td><td className="p-4">Paid Higher Tier</td><td className="p-4">Complex Roles</td></tr>
              <tr><td className="p-4 font-bold">Sales + Purchases (ITC) + Cashbook</td><td className="p-4 font-bold text-brand-700">Included</td><td className="p-4">Included</td><td className="p-4">Included</td><td className="p-4">Included</td></tr>
              <tr><td className="p-4 font-bold">Public Invoice + UPI Pay Link &amp; CA Pack</td><td className="p-4 font-bold text-brand-700">1-Click Included</td><td className="p-4">Partial</td><td className="p-4">Higher Plan</td><td className="p-4">Included</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Market-Calculated Affordable Pricing */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink-900">Honest Pricing — Built for Indian SMEs</h2>
          <p className="text-xs sm:text-sm text-ink-600 mt-1">Start free forever. Upgrade only when your business grows.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-ink-200 p-6 space-y-4">
            <div className="text-sm font-bold text-ink-900">Free Forever</div>
            <div className="text-3xl font-extrabold text-ink-900">₹0<span className="text-xs font-medium text-ink-400"> / year</span></div>
            <ul className="text-xs text-ink-600 space-y-2">
              <li>• Up to 50 GST Invoices / month</li>
              <li>• A4 GST &amp; 80mm Thermal POS Print</li>
              <li>• Party Khata &amp; HSN Rate Finder</li>
              <li>• WhatsApp Share &amp; UPI QR</li>
            </ul>
            <Link href="/login" className="block text-center py-2.5 rounded-xl border border-ink-200 hover:bg-ink-50 text-xs font-bold">Start Free Forever</Link>
          </div>

          <div className="rounded-2xl border-2 border-indigoBrand-600 p-6 space-y-4 bg-indigoBrand-50/30 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-ink-900">Starter (Best Value)</span>
              <span className="px-2.5 py-0.5 rounded-full bg-ledgerfy-gradient text-white text-[10px] font-bold">Save 50%</span>
            </div>
            <div>
              <div className="text-3xl font-extrabold text-ink-900">₹99<span className="text-xs font-medium text-ink-400"> / month</span></div>
              <div className="text-[11px] text-brand-700 font-bold mt-0.5">or ₹999/year (vs ₹1,999+ on competitors)</div>
            </div>
            <ul className="text-xs text-ink-600 space-y-2">
              <li>• Unlimited Sales, Quotes &amp; Purchases (ITC)</li>
              <li>• Live GSTIN Portal Auto-Fetch</li>
              <li>• Inventory, Daily Cashbook &amp; Expenses</li>
              <li>• GSTR-1, GSTR-3B &amp; 1-Click CA Monthly Pack</li>
            </ul>
            <Link href="/login" className="block text-center py-2.5 rounded-xl bg-ledgerfy-gradient bg-ledgerfy-gradient-hover text-white text-xs font-bold">Start Starter Plan</Link>
          </div>

          <div className="rounded-2xl border border-ink-200 p-6 space-y-4">
            <div className="text-sm font-bold text-ink-900">Business Pro</div>
            <div>
              <div className="text-3xl font-extrabold text-ink-900">₹249<span className="text-xs font-medium text-ink-400"> / month</span></div>
              <div className="text-[11px] text-ink-400 font-semibold mt-0.5">or ₹2,499/year (72% cheaper than Zoho)</div>
            </div>
            <ul className="text-xs text-ink-600 space-y-2">
              <li>• Everything in Starter</li>
              <li>• Direct NIC E-Way Bill Generation &amp; Part-B</li>
              <li>• Multi-User Staff Privacy Mode</li>
              <li>• Overdue Aging Reminders &amp; Priority Support</li>
            </ul>
            <Link href="/login" className="block text-center py-2.5 rounded-xl bg-[#0b162c] hover:bg-ink-800 text-white text-xs font-bold">Start Pro Plan</Link>
          </div>
        </div>
      </section>

      {/* SEO FAQ Section */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-extrabold text-ink-900">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="rounded-2xl border border-ink-200 bg-ink-50/40 p-4 group">
              <summary className="text-sm font-bold text-ink-900 cursor-pointer list-none flex justify-between items-center">
                <span>{f.q}</span>
                <span className="text-indigoBrand-600 font-extrabold ml-3">+</span>
              </summary>
              <p className="text-xs text-ink-600 mt-2.5 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-ink-200 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <LedgerfyLogo variant="light" size="sm" showTagline />
          <div className="text-xs text-ink-400">&copy; {new Date().getFullYear()} Ledgerfy (ledgerfy.in) · Simple GST Billing, E-Way Bill &amp; Accounting Software India</div>
        </div>
      </footer>
    </div>
  );
}
