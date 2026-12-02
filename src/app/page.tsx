import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function LandingPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-white text-ink-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-ink-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-brand-900 text-white flex items-center justify-center font-extrabold text-base">
              L
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-ink-900">Ledgerfy</span>
              <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                ledgerfy.in
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition"
              >
                Open Dashboard &rarr;
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-xs font-bold text-ink-600 hover:text-ink-900 px-3 py-2">
                  Sign In
                </Link>
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition"
                >
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-14 text-center space-y-6">
        <span className="inline-block px-3.5 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-800 text-xs font-bold">
          Made for Indian B2B &amp; SMEs · GST + E-Way Bill Ready
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ink-900 max-w-3xl mx-auto leading-tight">
          GST Billing, Live GSTIN Fetch &amp; E-Way Bills in One Fast Workspace.
        </h1>
        <p className="text-base text-ink-600 max-w-2xl mx-auto">
          Auto-split CGST/SGST vs IGST, fetch party details directly from the GST Portal using a 15-digit GSTIN, and generate Rule 138 Form GST EWB-01 with GSTR-1 JSON exports.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-md transition"
          >
            {user ? "Go to Workspace" : "Create Free GST Account"}
          </Link>
          <a
            href="#pricing"
            className="px-6 py-3 rounded-xl border border-ink-200 hover:bg-ink-50 text-ink-800 text-sm font-bold transition"
          >
            View Pricing
          </a>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-ink-200 p-6 bg-ink-50/50 space-y-2">
          <div className="text-xs font-bold uppercase text-brand-700">1. Live GSTIN Lookup</div>
          <h3 className="text-base font-extrabold text-ink-900">Auto-Fill Party Details</h3>
          <p className="text-xs text-ink-600 leading-relaxed">
            Enter any 15-digit GSTIN to auto-populate legal name, trade name, state code, address, and pincode with 7-day smart caching.
          </p>
        </div>
        <div className="rounded-2xl border border-ink-200 p-6 bg-ink-50/50 space-y-2">
          <div className="text-xs font-bold uppercase text-brand-700">2. Smart Tax Engine</div>
          <h3 className="text-base font-extrabold text-ink-900">CGST/SGST &amp; IGST Split</h3>
          <p className="text-xs text-ink-600 leading-relaxed">
            Supports 0%, 5%, 12%, 18%, and 28% HSN/SAC slabs, automatic round-off, A4 print invoices with UPI QR, and GSTR-1 JSON exports.
          </p>
        </div>
        <div className="rounded-2xl border border-ink-200 p-6 bg-ink-50/50 space-y-2">
          <div className="text-xs font-bold uppercase text-brand-700">3. Rule 138 Compliance</div>
          <h3 className="text-base font-extrabold text-ink-900">Integrated E-Way Bills</h3>
          <p className="text-xs text-ink-600 leading-relaxed">
            Detects ₹50,000 inter-state &amp; state-specific intra-state thresholds, enforces the 180-day invoice rule, and calculates 200 km/day validity.
          </p>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-extrabold text-ink-900">Simple, Transparent Pricing</h2>
          <p className="text-xs text-ink-600 mt-1">Start free and upgrade as your billing volume grows.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-ink-200 p-6 space-y-4">
            <div className="text-sm font-bold text-ink-900">Free Trial</div>
            <div className="text-3xl font-extrabold text-ink-900">₹0<span className="text-xs font-medium text-ink-400"> / mo</span></div>
            <ul className="text-xs text-ink-600 space-y-2">
              <li>• Up to 25 GST Invoices / month</li>
              <li>• A4 Tax Invoice &amp; UPI QR</li>
              <li>• HSN Summary &amp; CSV Export</li>
            </ul>
            <Link href="/login" className="block text-center py-2.5 rounded-xl border border-ink-200 hover:bg-ink-50 text-xs font-bold">
              Get Started Free
            </Link>
          </div>

          <div className="rounded-2xl border-2 border-brand-600 p-6 space-y-4 bg-brand-50/30 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-ink-900">Starter</span>
              <span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-bold">Popular</span>
            </div>
            <div className="text-3xl font-extrabold text-ink-900">₹299<span className="text-xs font-medium text-ink-400"> / mo</span></div>
            <ul className="text-xs text-ink-600 space-y-2">
              <li>• Unlimited GST Invoices</li>
              <li>• Live GSTIN Portal Auto-Fetch</li>
              <li>• GSTR-1 JSON &amp; HSN Table 12</li>
            </ul>
            <Link href="/login" className="block text-center py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">
              Start Starter Plan
            </Link>
          </div>

          <div className="rounded-2xl border border-ink-200 p-6 space-y-4">
            <div className="text-sm font-bold text-ink-900">Pro (E-Way + Multi-User)</div>
            <div className="text-3xl font-extrabold text-ink-900">₹799<span className="text-xs font-medium text-ink-400"> / mo</span></div>
            <ul className="text-xs text-ink-600 space-y-2">
              <li>• Everything in Starter</li>
              <li>• Direct NIC E-Way Bill Generation</li>
              <li>• Part-B Updates &amp; Extensions</li>
            </ul>
            <Link href="/login" className="block text-center py-2.5 rounded-xl bg-ink-900 hover:bg-ink-800 text-white text-xs font-bold">
              Start Pro Plan
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-200 py-8 text-center text-xs text-ink-400">
        &copy; {new Date().getFullYear()} Ledgerfy (ledgerfy.in) · Built on Next.js &amp; Supabase
      </footer>
    </div>
  );
}
