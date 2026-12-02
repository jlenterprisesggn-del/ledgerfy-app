"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GST_STATES } from "@/lib/gst/validators";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fetchingGstin, setFetchingGstin] = useState(false);
  const [gstinMsg, setGstinMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    gstin: "",
    name: "",
    tagline: "",
    stateCode: "06",
    phone: "",
    email: "",
    dispatchAddress: "",
    dispatchPincode: "",
    bankName: "",
    bankAccountNo: "",
    bankIfsc: "",
    upiId: "",
    invoicePrefix: "LF/26-27/",
    nextInvoiceSeq: 1,
    seedSampleItems: true,
  });

  function updateField<K extends keyof typeof form>(key: K, val: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  async function handleFetchGstin() {
    const clean = form.gstin.trim().toUpperCase();
    if (clean.length !== 15) {
      setGstinMsg("Enter a valid 15-character GSTIN first.");
      return;
    }
    setFetchingGstin(true);
    setGstinMsg("Fetching company details from GST Portal...");
    try {
      const res = await fetch(`/api/gstin/lookup?gstin=${encodeURIComponent(clean)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Lookup failed");

      const d = json.data;
      setForm((prev) => ({
        ...prev,
        gstin: clean,
        name: d.tradeName || d.legalName || prev.name,
        stateCode: d.stateCode || clean.slice(0, 2),
        dispatchAddress: d.address || prev.dispatchAddress,
        dispatchPincode: d.pincode || prev.dispatchPincode,
      }));
      setGstinMsg(`Verified (${d.status || "Active"}) via ${json.source === "cache" ? "Cache" : "GST Portal"} — Auto-filled!`);
    } catch (err: any) {
      setGstinMsg(err.message || "Could not fetch GSTIN details.");
    } finally {
      setFetchingGstin(false);
    }
  }

  async function handleCompleteOnboarding() {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Please check all required fields.");
      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-ink-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-extrabold">L</div>
            <div>
              <div className="font-extrabold text-ink-900">Ledgerfy Business Setup</div>
              <div className="text-xs text-ink-600">Step {step} of 3 · Configure your GST workspace</div>
            </div>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3].map((s) => (
              <div key={s} className={`h-2 w-8 rounded-full ${s <= step ? "bg-brand-600" : "bg-ink-200"}`} />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-ink-200 shadow-sm p-6 sm:p-8 space-y-5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-xs font-semibold">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-ink-900">1. Business &amp; GST Registration</h2>
              <div className="rounded-xl bg-brand-50 border border-brand-200 p-4 space-y-2">
                <label className="block text-xs font-bold text-brand-900">Your 15-Digit Company GSTIN *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={15}
                    value={form.gstin}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      updateField("gstin", val);
                      if (val.length >= 2 && GST_STATES.some((s) => s.code === val.slice(0, 2))) {
                        updateField("stateCode", val.slice(0, 2));
                      }
                    }}
                    placeholder="06AABCT0000A1Z5"
                    className="flex-1 rounded-xl border border-brand-200 bg-white px-3 py-2 text-sm font-mono uppercase focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleFetchGstin}
                    disabled={fetchingGstin}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shrink-0"
                  >
                    {fetchingGstin ? "Fetching..." : "Fetch GSTIN"}
                  </button>
                </div>
                {gstinMsg && <p className="text-xs text-brand-800 font-medium">{gstinMsg}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Business Legal / Trade Name *</label>
                  <input type="text" value={form.name} onChange={(e) => updateField("name", e.target.value)} placeholder="e.g. Thevendor" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Home State *</label>
                  <select value={form.stateCode} onChange={(e) => updateField("stateCode", e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm">
                    {GST_STATES.map((s) => (
                      <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Dispatch Address *</label>
                  <input type="text" value={form.dispatchAddress} onChange={(e) => updateField("dispatchAddress", e.target.value)} placeholder="Office / Warehouse Address" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Dispatch Pincode *</label>
                  <input type="text" maxLength={6} value={form.dispatchPincode} onChange={(e) => updateField("dispatchPincode", e.target.value)} placeholder="122001" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Phone / WhatsApp</label>
                  <input type="text" value={form.phone} onChange={(e) => updateField("phone", e.target.value)} placeholder="9024065190" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Business Email</label>
                  <input type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} placeholder="sales@company.in" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!form.gstin || !form.name || !form.dispatchAddress || !form.dispatchPincode) {
                      setError("Please fill GSTIN, Business Name, Address, and Pincode.");
                      return;
                    }
                    setError("");
                    setStep(2);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                >
                  Next: Bank &amp; Invoice Series &rarr;
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-ink-900">2. Bank, UPI &amp; Invoice Numbering</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Bank Name</label>
                  <input type="text" value={form.bankName} onChange={(e) => updateField("bankName", e.target.value)} placeholder="HDFC Bank Ltd." className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Account Number</label>
                  <input type="text" value={form.bankAccountNo} onChange={(e) => updateField("bankAccountNo", e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">IFSC Code</label>
                  <input type="text" value={form.bankIfsc} onChange={(e) => updateField("bankIfsc", e.target.value.toUpperCase())} placeholder="HDFC0001234" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm font-mono uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">UPI ID (for Invoice QR)</label>
                  <input type="text" value={form.upiId} onChange={(e) => updateField("upiId", e.target.value)} placeholder="business@hdfcbank" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Invoice Prefix</label>
                  <input type="text" value={form.invoicePrefix} onChange={(e) => updateField("invoicePrefix", e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-600 mb-1">Starting Sequence #</label>
                  <input type="number" min={1} value={form.nextInvoiceSeq} onChange={(e) => updateField("nextInvoiceSeq", Number(e.target.value) || 1)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm font-mono" />
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(1)} className="px-4 py-2 rounded-xl border border-ink-200 text-xs font-semibold">&larr; Back</button>
                <button type="button" onClick={() => setStep(3)} className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">
                  Next: Review &amp; Launch &rarr;
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-ink-900">3. Review &amp; Launch Workspace</h2>
              <div className="rounded-xl bg-ink-50 border border-ink-200 p-4 text-xs space-y-1.5">
                <div><span className="text-ink-400">Business:</span> <strong className="text-ink-900">{form.name}</strong></div>
                <div><span className="text-ink-400">GSTIN:</span> <strong className="font-mono text-ink-900">{form.gstin}</strong> (State {form.stateCode})</div>
                <div><span className="text-ink-400">Dispatch:</span> {form.dispatchAddress} - {form.dispatchPincode}</div>
                <div><span className="text-ink-400">First Invoice:</span> <strong className="font-mono">{form.invoicePrefix}{String(form.nextInvoiceSeq).padStart(4, "0")}</strong></div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-ink-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.seedSampleItems}
                  onChange={(e) => updateField("seedSampleItems", e.target.checked)}
                  className="rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                />
                <span>Pre-load 4 sample B2B HSN/SAC items (0%, 5%, 18% GST slabs) so I can test billing immediately</span>
              </label>

              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(2)} className="px-4 py-2 rounded-xl border border-ink-200 text-xs font-semibold">&larr; Back</button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCompleteOnboarding}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm"
                >
                  {submitting ? "Creating Workspace..." : "Launch Ledgerfy Workspace"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
