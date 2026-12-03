"use client";

import { fmtINR } from "@/lib/gst/formatters";
import { MessageCircle, Printer, X } from "lucide-react";

interface Props {
  party: any;
  org: Record<string, any>;
  invoices: any[];
  purchases: any[];
  onClose: () => void;
}

export default function PartyStatementModal({ party, org, invoices, purchases, onClose }: Props) {
  if (!party) return null;

  const pName = (party.name || "").trim().toLowerCase();
  const pGstin = (party.gstin || "").trim().toUpperCase();

  const entries: { date: string; type: string; ref: string; debit: number; credit: number }[] = [];

  invoices.forEach((inv) => {
    const match =
      (pGstin && inv.buyer_gstin && inv.buyer_gstin.toUpperCase() === pGstin) ||
      (pName && inv.buyer_name && inv.buyer_name.toLowerCase() === pName);
    if (match && inv.doc_type !== "Proforma Invoice") {
      entries.push({ date: inv.invoice_date, type: inv.doc_type, ref: inv.invoice_number, debit: Number(inv.grand_total) || 0, credit: 0 });
      if (Number(inv.paid_amount) > 0) {
        entries.push({ date: inv.invoice_date, type: "Payment Received", ref: inv.payment_ref || inv.invoice_number, debit: 0, credit: Number(inv.paid_amount) });
      }
    }
  });

  purchases.forEach((pur) => {
    const match =
      (pGstin && pur.supplier_gstin && pur.supplier_gstin.toUpperCase() === pGstin) ||
      (pName && pur.supplier_name && pur.supplier_name.toLowerCase() === pName);
    if (match) {
      entries.push({ date: pur.bill_date, type: "Purchase Bill", ref: pur.bill_number, debit: 0, credit: Number(pur.grand_total) || 0 });
      if (Number(pur.paid_amount) > 0) {
        entries.push({ date: pur.bill_date, type: "Payment Paid", ref: pur.bill_number, debit: Number(pur.paid_amount), credit: 0 });
      }
    }
  });

  entries.sort((a, b) => a.date.localeCompare(b.date));

  let running = 0;
  const ledgerRows = entries.map((e) => {
    running += e.debit - e.credit;
    return { ...e, balance: running };
  });

  function shareStatementOnWhatsApp() {
    const lines = [
      `*Account Statement — ${org.name}*`,
      `Party: *${party.name}*`,
      party.gstin ? `GSTIN: ${party.gstin}` : null,
      `Total Entries: ${ledgerRows.length}`,
      running > 0.5
        ? `Closing Receivable (To Pay Us): *${fmtINR(running)}*`
        : running < -0.5
        ? `Closing Payable: *${fmtINR(Math.abs(running))}*`
        : `Closing Balance: *₹0.00 (Settled)*`,
      org.upi_id && running > 0.5 ? `UPI ID: ${org.upi_id}` : null,
      `Generated via Ledgerfy.in`,
    ].filter(Boolean).join("\n");
    const raw = String(party.phone || "").replace(/\D/g, "");
    const phone = raw.length === 10 ? "91" + raw : raw;
    window.open(phone ? `https://wa.me/${phone}?text=${encodeURIComponent(lines)}` : `https://wa.me/?text=${encodeURIComponent(lines)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0b162c] text-white flex items-center justify-between print:hidden">
          <div>
            <div className="font-bold text-sm">Party Khata Statement — {party.name}</div>
            <div className="text-[11px] text-slate-300 font-mono">{party.gstin || "Unregistered"} · {party.phone || "No phone"}</div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={shareStatementOnWhatsApp} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div id="print-area" className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="flex justify-between items-start border-b border-slate-200 pb-3">
            <div>
              <div className="font-extrabold text-base text-ink-900">{org.name}</div>
              <div className="text-slate-500">Party Ledger Statement for <strong>{party.name}</strong></div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-400">Closing Balance</div>
              <div className={`text-lg font-extrabold font-mono ${running > 0 ? "text-rose-600" : "text-brand-700"}`}>
                {fmtINR(Math.abs(running))} {running > 0.5 ? "(Dr)" : running < -0.5 ? "(Cr)" : ""}
              </div>
            </div>
          </div>

          <table className="w-full text-left border border-slate-200">
            <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200 text-[10px]">
              <tr>
                <th className="p-2.5">Date</th>
                <th className="p-2.5">Particulars</th>
                <th className="p-2.5">Ref #</th>
                <th className="p-2.5 text-right">Debit (₹)</th>
                <th className="p-2.5 text-right">Credit (₹)</th>
                <th className="p-2.5 text-right">Running Bal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledgerRows.map((r, i) => (
                <tr key={i}>
                  <td className="p-2.5 font-mono text-slate-500">{r.date}</td>
                  <td className="p-2.5 font-semibold">{r.type}</td>
                  <td className="p-2.5 font-mono">{r.ref}</td>
                  <td className="p-2.5 text-right font-mono">{r.debit > 0 ? fmtINR(r.debit) : "-"}</td>
                  <td className="p-2.5 text-right font-mono text-brand-700">{r.credit > 0 ? fmtINR(r.credit) : "-"}</td>
                  <td className="p-2.5 text-right font-mono font-bold">{fmtINR(Math.abs(r.balance))} {r.balance >= 0 ? "Dr" : "Cr"}</td>
                </tr>
              ))}
              {ledgerRows.length === 0 && (
                <tr><td colSpan={6} className="p-6 text-center text-slate-400">No transactions recorded with this party yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
