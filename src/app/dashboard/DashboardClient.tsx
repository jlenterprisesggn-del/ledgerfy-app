"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GST_STATES } from "@/lib/gst/validators";

interface Props {
  userEmail: string;
  org: Record<string, any>;
  counts: { invoices: number; ewbs: number; items: number };
}

export default function DashboardClient({ userEmail, org, counts }: Props) {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [tab, setTab] = useState<"overview" | "new-invoice" | "invoices">("overview");
  const [gstinQuery, setGstinQuery] = useState("06AAACT2727Q1ZW");
  const [lookupResult, setLookupResult] = useState("");
  const [loadingLookup, setLoadingLookup] = useState(false);

  // Invoice List State
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loadingInvs, setLoadingInvs] = useState(false);

  // New Invoice Form State
  const [buyerGstin, setBuyerGstin] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [buyerState, setBuyerState] = useState(org.state_code || "06");
  const [buyerAddr, setBuyerAddr] = useState("");
  const [buyerPin, setBuyerPin] = useState("122001");
  const [itemDesc, setItemDesc] = useState("A4 Copier Paper 75 GSM");
  const [itemHsn, setItemHsn] = useState("4802");
  const [itemQty, setItemQty] = useState(10);
  const [itemRate, setItemRate] = useState(265);
  const [itemGst, setItemGst] = useState<0 | 5 | 12 | 18 | 28>(18);
  const [savingInv, setSavingInv] = useState(false);
  const [invMessage, setInvMessage] = useState("");

  async function loadInvoices() {
    setLoadingInvs(true);
    try {
      const res = await fetch("/api/invoices");
      const json = await res.json();
      if (res.ok) setInvoices(json.invoices || []);
    } finally {
      setLoadingInvs(false);
    }
  }

  useEffect(() => {
    if (tab === "invoices") loadInvoices();
  }, [tab]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function testGstinLookup() {
    setLoadingLookup(true);
    setLookupResult("");
    try {
      const res = await fetch(`/api/gstin/lookup?gstin=${encodeURIComponent(gstinQuery)}`);
      const json = await res.json();
      setLookupResult(JSON.stringify(json, null, 2));
    } catch (err: any) {
      setLookupResult(err.message);
    } finally {
      setLoadingLookup(false);
    }
  }

  async function fetchBuyerForInvoice() {
    if (buyerGstin.trim().length !== 15) return;
    const res = await fetch(`/api/gstin/lookup?gstin=${encodeURIComponent(buyerGstin.trim().toUpperCase())}`);
    const json = await res.json();
    if (res.ok && json.data) {
      setBuyerName(json.data.tradeName || json.data.legalName || buyerName);
      setBuyerState(json.data.stateCode || buyerGstin.slice(0, 2));
      setBuyerAddr(json.data.address || buyerAddr);
      setBuyerPin(json.data.pincode || buyerPin);
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setSavingInv(true);
    setInvMessage("");
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: "Tax Invoice",
          invoiceDate: new Date().toISOString().slice(0, 10),
          buyerName,
          buyerGstin,
          buyerStateCode: buyerState,
          buyerAddress: buyerAddr,
          buyerPincode: buyerPin,
          items: [
            {
              description: itemDesc,
              hsnSac: itemHsn,
              qty: Number(itemQty),
              unit: "PCS",
              rate: Number(itemRate),
              discountPct: 0,
              gstRate: itemGst,
            },
          ],
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Failed to save invoice");
      setInvMessage(`Created ${json.invoice.invoice_number} (Total: ₹${json.invoice.grand_total})${json.ewbRequired ? " — E-Way Bill Required!" : ""}`);
      setTab("invoices");
      loadInvoices();
    } catch (err: any) {
      setInvMessage("Error: " + err.message);
    } finally {
      setSavingInv(false);
    }
  }

  async function handleGenerateEwb(invoiceId: string) {
    const res = await fetch("/api/eway-bill/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId,
        transMode: "1",
        vehicleType: "R",
        vehicleNo: "HR26DK4521",
        distanceKm: 45,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setInvMessage(`Generated E-Way Bill: ${json.ewayBill.ewb_no}`);
      loadInvoices();
    } else {
      setInvMessage("EWB Error: " + (json.error || "Failed"));
    }
  }

  const lineTaxable = Number(itemQty) * Number(itemRate);
  const lineTotal = lineTaxable * (1 + Number(itemGst) / 100);

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="bg-white border-b border-ink-200 px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center font-extrabold">L</div>
          <div>
            <div className="font-extrabold text-sm text-ink-900">Ledgerfy · {org.name}</div>
            <div className="text-[11px] text-ink-400 font-mono">GSTIN: {org.gstin} · State {org.state_code}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-600 hidden sm:inline">{userEmail}</span>
          <button
            type="button"
            onClick={handleSignOut}
            className="px-3 py-1.5 rounded-xl border border-ink-200 hover:bg-ink-100 text-xs font-bold text-ink-800"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-ink-200/70 p-1">
            <button type="button" onClick={() => setTab("overview")} className={`px-4 py-1.5 rounded-lg text-xs font-bold ${tab === "overview" ? "bg-white text-ink-900 shadow-sm" : "text-ink-600"}`}>
              Overview
            </button>
            <button type="button" onClick={() => setTab("new-invoice")} className={`px-4 py-1.5 rounded-lg text-xs font-bold ${tab === "new-invoice" ? "bg-white text-ink-900 shadow-sm" : "text-ink-600"}`}>
              + Create GST Invoice
            </button>
            <button type="button" onClick={() => setTab("invoices")} className={`px-4 py-1.5 rounded-lg text-xs font-bold ${tab === "invoices" ? "bg-white text-ink-900 shadow-sm" : "text-ink-600"}`}>
              Invoices &amp; E-Way Bills
            </button>
          </div>
        </div>

        {invMessage && (
          <div className="rounded-xl bg-brand-50 border border-brand-200 text-brand-900 px-4 py-3 text-xs font-semibold">
            {invMessage}
          </div>
        )}

        {tab === "overview" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-ink-200 p-5">
                <div className="text-xs font-semibold text-ink-400">Invoices</div>
                <div className="text-2xl font-extrabold text-ink-900 mt-1">{counts.invoices}</div>
              </div>
              <div className="bg-white rounded-2xl border border-ink-200 p-5">
                <div className="text-xs font-semibold text-ink-400">E-Way Bills</div>
                <div className="text-2xl font-extrabold text-brand-700 mt-1">{counts.ewbs}</div>
              </div>
              <div className="bg-white rounded-2xl border border-ink-200 p-5">
                <div className="text-xs font-semibold text-ink-400">Catalog Items</div>
                <div className="text-2xl font-extrabold text-ink-900 mt-1">{counts.items}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-ink-900">Live GSTIN Portal Lookup</h2>
                <p className="text-xs text-ink-600">Tests <code className="bg-ink-100 px-1.5 py-0.5 rounded">/api/gstin/lookup</code> with 7-day Supabase caching.</p>
              </div>
              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  maxLength={15}
                  value={gstinQuery}
                  onChange={(e) => setGstinQuery(e.target.value.toUpperCase())}
                  className="flex-1 rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono uppercase"
                />
                <button
                  type="button"
                  onClick={testGstinLookup}
                  disabled={loadingLookup}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                >
                  {loadingLookup ? "Fetching..." : "Test Lookup"}
                </button>
              </div>
              {lookupResult && (
                <pre className="bg-ink-900 text-brand-200 rounded-xl p-4 text-xs overflow-x-auto font-mono">
                  {lookupResult}
                </pre>
              )}
            </div>
          </>
        )}

        {tab === "new-invoice" && (
          <form onSubmit={handleCreateInvoice} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
            <h2 className="text-sm font-bold text-ink-900">Create GST Tax Invoice (Saved to Supabase)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">Buyer GSTIN (Auto-Fetch)</label>
                <div className="flex gap-1.5">
                  <input type="text" maxLength={15} value={buyerGstin} onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())} placeholder="07AAACI8921D1Z2" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono uppercase" />
                  <button type="button" onClick={fetchBuyerForInvoice} className="px-3 py-2 rounded-xl bg-ink-900 text-white text-xs font-bold">Fetch</button>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">Buyer Name *</label>
                <input type="text" required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">Place of Supply *</label>
                <select value={buyerState} onChange={(e) => setBuyerState(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs">
                  {GST_STATES.map((s) => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">Address *</label>
                <input type="text" required value={buyerAddr} onChange={(e) => setBuyerAddr(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">Pincode *</label>
                <input type="text" required maxLength={6} value={buyerPin} onChange={(e) => setBuyerPin(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-ink-100">
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">Item Description *</label>
                <input type="text" required value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">HSN *</label>
                <input type="text" required value={itemHsn} onChange={(e) => setItemHsn(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">Qty &times; Rate (₹)</label>
                <div className="flex gap-1">
                  <input type="number" min={1} value={itemQty} onChange={(e) => setItemQty(Number(e.target.value))} className="w-16 rounded-xl border border-ink-200 px-2 py-2 text-xs font-mono" />
                  <input type="number" min={0} value={itemRate} onChange={(e) => setItemRate(Number(e.target.value))} className="w-full rounded-xl border border-ink-200 px-2 py-2 text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-600 mb-1">GST %</label>
                <select value={itemGst} onChange={(e) => setItemGst(Number(e.target.value) as any)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono">
                  {[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-ink-100">
              <div className="text-xs text-ink-600">
                Estimated Total: <strong className="text-base text-ink-900 font-mono">₹{lineTotal.toFixed(2)}</strong>
                <span className="ml-2 text-[11px]">({buyerState === org.state_code ? "CGST + SGST" : "IGST"})</span>
              </div>
              <button type="submit" disabled={savingInv} className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">
                {savingInv ? "Saving..." : "Save GST Invoice"}
              </button>
            </div>
          </form>
        )}

        {tab === "invoices" && (
          <div className="bg-white rounded-2xl border border-ink-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200">
                  <tr>
                    <th className="px-4 py-3">Invoice #</th>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">E-Way Bill</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {loadingInvs ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-400">Loading invoices...</td></tr>
                  ) : invoices.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-400">No invoices yet. Create one!</td></tr>
                  ) : (
                    invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="px-4 py-3 font-mono font-bold">{inv.invoice_number}<div className="text-[10px] text-ink-400 font-sans">{inv.invoice_date}</div></td>
                        <td className="px-4 py-3">{inv.buyer_name}<div className="text-[10px] font-mono text-ink-400">{inv.buyer_gstin || "B2C"}</div></td>
                        <td className="px-4 py-3 text-right font-mono font-bold">₹{Number(inv.grand_total).toFixed(2)}</td>
                        <td className="px-4 py-3">
                          {inv.ewb_no ? (
                            <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-mono font-bold">{inv.ewb_no}</span>
                          ) : (
                            <button type="button" onClick={() => handleGenerateEwb(inv.id)} className="px-2.5 py-1 rounded-lg bg-ink-900 text-white text-[11px] font-bold">
                              Generate EWB
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
