import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { buildQrCells, fmtINR, getStateLabel, numberToIndianWords } from "@/lib/gst/formatters";
import LedgerfyLogo from "@/components/LedgerfyLogo";

export const dynamic = "force-dynamic";

export default async function PublicInvoicePage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const admin = createSupabaseAdminClient();

  const { data: inv, error } = await admin
    .from("invoices")
    .select("*, invoice_items(*), organizations(*)")
    .eq("id", id)
    .maybeSingle();

  if (error || !inv || !inv.organizations) {
    notFound();
  }

  const org = inv.organizations as Record<string, any>;
  const balance = Math.max(0, (Number(inv.grand_total) || 0) - (Number(inv.paid_amount) || 0));
  const upiUrl = org.upi_id
    ? `upi://pay?pa=${encodeURIComponent(org.upi_id)}&pn=${encodeURIComponent(org.name)}&am=${balance > 0 ? balance.toFixed(2) : Number(inv.grand_total).toFixed(2)}&tn=${encodeURIComponent(inv.invoice_number)}&cu=INR`
    : "";
  const qrCells = buildQrCells(upiUrl || `INV:${inv.invoice_number}|AMT:${inv.grand_total}`);

  return (
    <div className="min-h-screen bg-[#f4f6fb] py-6 px-3 sm:px-6 text-ink-900">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Top Action Strip */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm print:hidden">
          <LedgerfyLogo variant="light" size="sm" />
          <div className="flex flex-wrap items-center gap-2">
            {upiUrl && balance > 0.5 && (
              <a
                href={upiUrl}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm"
              >
                Pay {fmtINR(balance)} via UPI
              </a>
            )}
            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                inv.payment_status === "Paid"
                  ? "bg-brand-50 text-brand-700 border border-brand-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {inv.payment_status}
            </span>
          </div>
        </div>

        {/* Full GST Invoice Card */}
        <div id="print-area" className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-xs">
          <div className="bg-[#0b162c] text-white p-6 flex flex-col sm:flex-row sm:justify-between gap-4">
            <div>
              <div className="text-xl font-extrabold">{String(org.name || "").toUpperCase()}</div>
              <div className="text-[11px] text-brand-400 font-medium">{org.tagline || "Verified GST Invoice"}</div>
              <div className="text-[11px] text-slate-300 mt-1.5">
                {org.dispatch_address} - {org.dispatch_pincode}
                <br />
                Phone: {org.phone || "-"} | Email: {org.email || "-"}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-base font-extrabold text-brand-400 uppercase">{inv.doc_type}</div>
              <div className="mt-1.5 inline-block bg-white/10 px-2.5 py-1 rounded font-mono text-[11px]">
                GSTIN: <strong>{org.gstin}</strong>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Invoice #{inv.invoice_number}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-slate-200">
            <div className="p-4 sm:border-r border-slate-200 space-y-1">
              <div className="text-[10px] uppercase font-bold text-slate-400">Billed To</div>
              <div className="font-bold text-sm text-ink-900">{inv.buyer_name}</div>
              <div className="text-slate-600">{inv.buyer_address} - {inv.buyer_pincode}</div>
              <div><strong>GSTIN:</strong> <span className="font-mono">{inv.buyer_gstin || "Unregistered (B2C)"}</span></div>
              <div><strong>Place of Supply:</strong> {getStateLabel(inv.buyer_state_code)}</div>
            </div>
            <div className="p-4 grid grid-cols-2 gap-1.5">
              <div className="text-slate-400">Invoice No:</div><div className="font-mono font-bold">{inv.invoice_number}</div>
              <div className="text-slate-400">Invoice Date:</div><div className="font-semibold">{inv.invoice_date}</div>
              <div className="text-slate-400">Due Date:</div><div>{inv.due_date || "-"}</div>
              <div className="text-slate-400">E-Way Bill:</div><div className="font-mono font-bold text-brand-700">{inv.ewb_no || "N/A"}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-b border-slate-200">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px]">
                <tr>
                  <th className="p-2.5">#</th>
                  <th className="p-2.5">Description</th>
                  <th className="p-2.5 text-center">HSN</th>
                  <th className="p-2.5 text-right">Qty</th>
                  <th className="p-2.5 text-right">Rate</th>
                  <th className="p-2.5 text-center">GST</th>
                  <th className="p-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(inv.invoice_items || []).map((it: any, idx: number) => (
                  <tr key={it.id || idx}>
                    <td className="p-2.5 text-slate-400">{idx + 1}</td>
                    <td className="p-2.5 font-semibold">{it.description}</td>
                    <td className="p-2.5 text-center font-mono">{it.hsn_sac}</td>
                    <td className="p-2.5 text-right font-mono">{it.qty} {it.unit}</td>
                    <td className="p-2.5 text-right font-mono">{Number(it.rate).toFixed(2)}</td>
                    <td className="p-2.5 text-center font-mono">{it.gst_rate}%</td>
                    <td className="p-2.5 text-right font-mono font-bold">{fmtINR(it.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 p-4 gap-4">
            <div className="sm:col-span-7 space-y-2">
              <div className="font-bold text-ink-900">{numberToIndianWords(inv.grand_total)}</div>
              <div className="flex items-center gap-3 pt-1">
                <svg width="80" height="80" viewBox="0 0 84 84" className="border border-slate-200 p-1 rounded-lg bg-white shrink-0">
                  {qrCells.map((c, i) => <rect key={i} x={c.x} y={c.y} width="4" height="4" fill="#0b162c" />)}
                </svg>
                <div className="text-[11px] space-y-0.5 text-slate-600">
                  <div className="font-bold text-ink-900">Scan to Pay via UPI / Bank</div>
                  <div>Bank: {org.bank_name || "-"}</div>
                  <div>A/C: <span className="font-mono">{org.bank_account_no || "-"}</span> · IFSC: <span className="font-mono">{org.bank_ifsc || "-"}</span></div>
                  <div>UPI ID: <strong className="font-mono text-brand-700">{org.upi_id || "-"}</strong></div>
                </div>
              </div>
            </div>
            <div className="sm:col-span-5 space-y-1.5">
              <div className="flex justify-between"><span>Taxable Value</span><span className="font-mono">{fmtINR(inv.taxable_total)}</span></div>
              {inv.is_inter_state ? (
                <div className="flex justify-between"><span>IGST</span><span className="font-mono">{fmtINR(inv.igst_total)}</span></div>
              ) : (
                <>
                  <div className="flex justify-between"><span>CGST</span><span className="font-mono">{fmtINR(inv.cgst_total)}</span></div>
                  <div className="flex justify-between"><span>SGST</span><span className="font-mono">{fmtINR(inv.sgst_total)}</span></div>
                </>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-extrabold text-ink-900">
                <span>Grand Total</span>
                <span className="font-mono">{fmtINR(inv.grand_total)}</span>
              </div>
              {balance > 0.5 && (
                <div className="flex justify-between text-rose-600 font-bold">
                  <span>Balance Due</span>
                  <span className="font-mono">{fmtINR(balance)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="text-center text-[11px] text-slate-400 print:hidden">
          Generated securely on <strong>Ledgerfy.in</strong> — Simple GST Billing for Indian Businesses
        </div>
      </div>
    </div>
  );
}
