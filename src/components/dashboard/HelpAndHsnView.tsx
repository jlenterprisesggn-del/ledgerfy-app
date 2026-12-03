"use client";

import { useState } from "react";
import { Search, CheckCircle2, Circle, Plus, HelpCircle } from "lucide-react";

const HSN_CATALOG: { hsn: string; name: string; category: string; gst: 0 | 5 | 12 | 18 | 28 }[] = [
  { hsn: "4802", name: "A4 Copier Paper / Printing Paper", category: "Stationery", gst: 18 },
  { hsn: "9609", name: "Wooden Pencils, Crayons, Chalks", category: "Stationery", gst: 0 },
  { hsn: "9608", name: "Ballpoint Pens, Gel Pens, Markers", category: "Stationery", gst: 18 },
  { hsn: "4820", name: "Notebooks, Registers, Box Files, Diaries", category: "Stationery", gst: 12 },
  { hsn: "3808", name: "Floor Disinfectant, Phenyl, Sanitizers", category: "Housekeeping", gst: 18 },
  { hsn: "9603", name: "Brooms, Mops, Cleaning Brushes", category: "Housekeeping", gst: 5 },
  { hsn: "4818", name: "Toilet Tissue Rolls, Paper Napkins, Towels", category: "Housekeeping", gst: 18 },
  { hsn: "3401", name: "Liquid Handwash, Bathing Soap", category: "Housekeeping", gst: 18 },
  { hsn: "3402", name: "Dishwash Liquid, Glass Cleaner, Detergents", category: "Housekeeping", gst: 18 },
  { hsn: "3923", name: "Garbage Bags, Plastic Packing Containers", category: "Housekeeping", gst: 18 },
  { hsn: "998912", name: "Commercial Printing, Visiting Cards, Catalogues", category: "Printing Services", gst: 18 },
  { hsn: "4823", name: "Paper Coffee Cups, Disposable Plates", category: "Pantry & Disposables", gst: 18 },
  { hsn: "0902", name: "Tea & Tea Bags (Packaged)", category: "Pantry & Disposables", gst: 5 },
  { hsn: "1701", name: "Refined Sugar & Sugar Sachets", category: "Pantry & Disposables", gst: 5 },
  { hsn: "4819", name: "Corrugated Cardboard Dispatch Boxes", category: "Packing Material", gst: 18 },
  { hsn: "3919", name: "BOPP Self-Adhesive Packing Tape", category: "Packing Material", gst: 18 },
  { hsn: "8471", name: "Laptops, Computers, Keyboards, Mouse", category: "Computer & IT", gst: 18 },
  { hsn: "8443", name: "Printers, Toner Cartridges, Ink", category: "Computer & IT", gst: 18 },
  { hsn: "8517", name: "Smartphones, Routers, Telecom Gear", category: "Computer & IT", gst: 18 },
  { hsn: "9617", name: "Vacuum Insulated Steel Flasks / Bottles", category: "Corporate Gifts", gst: 18 },
  { hsn: "9965", name: "Goods Transport Agency / Freight Charges", category: "Logistics", gst: 18 },
  { hsn: "9983", name: "IT Consulting, Software & Professional Services", category: "Services", gst: 18 },
  { hsn: "2523", name: "Portland Cement", category: "Hardware & Construction", gst: 28 },
  { hsn: "7318", name: "Screws, Bolts, Nuts, Fasteners", category: "Hardware & Construction", gst: 18 },
  { hsn: "6109", name: "Cotton T-Shirts & Uniforms (below ₹1,000)", category: "Apparel", gst: 5 },
  { hsn: "3004", name: "Allopathic Medicines & Pharmaceuticals", category: "Healthcare", gst: 12 },
];

interface Props {
  org: Record<string, any>;
  counts: { parties: number; items: number; invoices: number; ewbs: number; purchases: number };
  onQuickAddItem: (hsnItem: { hsn: string; name: string; category: string; gst: 0 | 5 | 12 | 18 | 28 }) => void;
  onNavigate: (view: any) => void;
}

export default function HelpAndHsnView({ org, counts, onQuickAddItem, onNavigate }: Props) {
  const [query, setQuery] = useState("");

  const steps = [
    { label: "Configure Company GSTIN, Bank & UPI ID", done: Boolean(org.gstin && org.upi_id), action: "settings" },
    { label: "Add your first Customer or Supplier (with GSTIN Fetch)", done: counts.parties > 0, action: "parties" },
    { label: "Add Products / Services with HSN & GST Slabs", done: counts.items > 0, action: "inventory" },
    { label: "Create your first GST Tax Invoice & share on WhatsApp", done: counts.invoices > 0, action: "new-invoice" },
    { label: "Record a Purchase Bill to claim Input Tax Credit (ITC)", done: counts.purchases > 0, action: "purchases" },
    { label: "Generate a Rule 138 E-Way Bill (Form GST EWB-01)", done: counts.ewbs > 0, action: "eway-bills" },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  const filtered = HSN_CATALOG.filter(
    (h) =>
      !query ||
      h.name.toLowerCase().includes(query.toLowerCase()) ||
      h.hsn.includes(query) ||
      h.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-ink-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-indigoBrand-600" />
          <span>Help Center, Setup Checklist &amp; HSN/GST Rate Finder</span>
        </h1>
        <p className="text-xs text-slate-500">Everything a business owner needs to get started fast and look up Indian GST HSN/SAC slabs.</p>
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

      {/* HSN / SAC & GST Rate Finder */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-ink-900">Indian HSN / SAC &amp; GST Slab Finder</h2>
            <p className="text-xs text-slate-500">Search any product or service to check its standard CBIC HSN code &amp; add it straight to your inventory.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search paper, mop, laptop, 4802..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
              <tr><th className="p-3.5">HSN / SAC</th><th className="p-3.5">Goods / Service Description</th><th className="p-3.5">Category</th><th className="p-3.5 text-center">GST Slab</th><th className="p-3.5 text-right">Quick Add</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((h) => (
                <tr key={h.hsn} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-mono font-bold text-indigoBrand-700">{h.hsn}</td>
                  <td className="p-3.5 font-semibold text-ink-900">{h.name}</td>
                  <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold">{h.category}</span></td>
                  <td className="p-3.5 text-center"><span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 font-bold text-[10px]">{h.gst}%</span></td>
                  <td className="p-3.5 text-right">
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
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
