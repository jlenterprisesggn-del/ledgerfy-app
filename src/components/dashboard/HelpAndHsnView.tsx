"use client";

import { useMemo, useState } from "react";
import { Search, CheckCircle2, Circle, Plus, HelpCircle, Copy, Check } from "lucide-react";
import { HSN_SAC_CATALOG, HSN_CATEGORIES, type HsnSacEntry } from "@/lib/gst/hsn-catalog";

interface Props {
  org: Record<string, any>;
  counts: { parties: number; items: number; invoices: number; ewbs: number; purchases: number };
  onQuickAddItem: (hsnItem: { hsn: string; name: string; category: string; gst: 0 | 5 | 12 | 18 | 28 }) => void;
  onNavigate: (view: any) => void;
}

export default function HelpAndHsnView({ org, counts, onQuickAddItem, onNavigate }: Props) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "Goods" | "Services">("ALL");
  const [gstFilter, setGstFilter] = useState<"ALL" | number>("ALL");
  const [catFilter, setCatFilter] = useState("ALL");
  const [copiedCode, setCopiedCode] = useState("");
  const [limit, setLimit] = useState(40);

  const steps = [
    { label: "Configure Company GSTIN, Bank & UPI ID", done: Boolean(org.gstin && org.upi_id), action: "settings" },
    { label: "Add your first Customer or Supplier (with GSTIN Fetch)", done: counts.parties > 0, action: "parties" },
    { label: "Add Products / Services with HSN & GST Slabs", done: counts.items > 0, action: "inventory" },
    { label: "Create your first GST Tax Invoice & share on WhatsApp", done: counts.invoices > 0, action: "new-invoice" },
    { label: "Record a Purchase Bill to claim Input Tax Credit (ITC)", done: counts.purchases > 0, action: "purchases" },
    { label: "Generate a Rule 138 E-Way Bill (Form GST EWB-01)", done: counts.ewbs > 0, action: "eway-bills" },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HSN_SAC_CATALOG.filter((h) => {
      if (typeFilter !== "ALL" && h.type !== typeFilter) return false;
      if (gstFilter !== "ALL" && h.gst !== gstFilter) return false;
      if (catFilter !== "ALL" && h.category !== catFilter) return false;
      if (!q) return true;
      return (
        h.hsn.toLowerCase().includes(q) ||
        h.name.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q) ||
        (h.note || "").toLowerCase().includes(q)
      );
    });
  }, [query, typeFilter, gstFilter, catFilter]);

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 1800);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-ink-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-indigoBrand-600" />
          <span>Indian HSN / SAC Directory &amp; Setup Guide</span>
        </h1>
        <p className="text-xs text-slate-500">
          Search {HSN_SAC_CATALOG.length}+ standard Indian CBIC HSN (Goods) &amp; SAC (Services) codes with GST slabs — 100% free, instant, and offline-ready.
        </p>
      </div>

      {/* HSN / SAC & GST Rate Finder */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-ink-900">
                Indian CBIC HSN / SAC &amp; GST Rate Finder{" "}
                <span className="ml-1.5 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                  {filtered.length} matches
                </span>
              </h2>
              <p className="text-xs text-slate-500">Search by product name, service, chapter, or HSN/SAC code and add straight to your inventory.</p>
            </div>
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setLimit(40); }}
                placeholder="Search cement, laptop, 4802, 9983, tea..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Filter Pills Row */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
              {(["ALL", "Goods", "Services"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1 rounded-lg font-bold transition ${
                    typeFilter === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {t === "ALL" ? "All Types" : t === "Goods" ? "Goods (HSN)" : "Services (SAC)"}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
              {(["ALL", 0, 5, 12, 18, 28] as const).map((g) => (
                <button
                  key={String(g)}
                  type="button"
                  onClick={() => setGstFilter(g)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    gstFilter === g ? "bg-brand-500 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {g === "ALL" ? "All Slabs" : `${g}%`}
                </button>
              ))}
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Sectors ({HSN_CATEGORIES.length})</option>
              {HSN_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">HSN / SAC</th>
                <th className="p-3.5">Goods / Service Description</th>
                <th className="p-3.5">Sector</th>
                <th className="p-3.5 text-center">GST Slab</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice(0, limit).map((h: HsnSacEntry) => (
                <tr key={h.hsn} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-mono font-bold text-indigoBrand-700 whitespace-nowrap">
                    <div>{h.hsn}</div>
                    <span className={`text-[9px] font-sans font-bold px-1.5 py-0.5 rounded ${h.type === "Services" ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
                      {h.type === "Services" ? "SAC" : "HSN"}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold text-ink-900">{h.name}</div>
                    {h.note && <div className="text-[10px] text-amber-700 font-medium mt-0.5">{h.note}</div>}
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold whitespace-nowrap">{h.category}</span>
                  </td>
                  <td className="p-3.5 text-center">
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 font-bold text-[10px]">{h.gst}%</span>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => copyCode(h.hsn)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold text-[11px]"
                    >
                      {copiedCode === h.hsn ? <Check className="w-3 h-3 text-brand-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCode === h.hsn ? "Copied" : "Copy"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickAddItem(h)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigoBrand-50 hover:bg-indigoBrand-100 text-indigoBrand-700 font-bold text-[11px]"
                    >
                      <Plus className="w-3 h-3" /> Add to Stock
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No matching HSN/SAC code found. Try searching a broader keyword like &ldquo;paper&rdquo;, &ldquo;steel&rdquo;, &ldquo;transport&rdquo;, or &ldquo;software&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > limit && (
          <div className="p-3.5 border-t border-slate-100 text-center bg-slate-50/50">
            <button
              type="button"
              onClick={() => setLimit((n) => n + 50)}
              className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
            >
              Load More ({filtered.length - limit} remaining)
            </button>
          </div>
        )}
      </div>

      {/* Interactive Setup Checklist */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-ink-900">Quick Setup Checklist ({doneCount}/{steps.length} Complete)</h2>
            <p className="text-xs text-slate-500">Complete these 6 steps to run your entire business on Ledgerfy.</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold">{Math.round((doneCount / steps.length) * 100)}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full bg-ledgerfy-gradient transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {steps.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onNavigate(s.action)}
              className={`flex items-center justify-between p-3 rounded-xl border text-left text-xs transition ${
                s.done ? "bg-brand-50/50 border-brand-200 text-brand-900" : "bg-white border-slate-200 hover:bg-slate-50 text-ink-900"
              }`}
            >
              <span className="flex items-center gap-2.5 font-semibold">
                {s.done ? <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" /> : <Circle className="w-4 h-4 text-slate-300 shrink-0" />}
                <span>{s.label}</span>
              </span>
              {!s.done && <span className="text-[11px] font-bold text-indigoBrand-600 shrink-0 ml-2">Go &rarr;</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
