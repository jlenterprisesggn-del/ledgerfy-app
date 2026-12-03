"use client";

import { useState } from "react";
import { buildQrCells, fmtINR, getStateLabel, numberToIndianWords } from "@/lib/gst/formatters";

interface Props {
  mode: "invoice" | "ewb" | null;
  data: any;
  org: Record<string, any>;
  onClose: () => void;
}

export default function PrintPreviewModal({ mode, data, org, onClose }: Props) {
  const [paperSize, setPaperSize] = useState<"a4" | "thermal">("a4");

  if (!mode || !data) return null;

  const qrSeed =
    mode === "invoice"
      ? `upi://pay?pa=${org.upi_id || ""}&pn=${org.name}&am=${data.grand_total}&tn=${data.invoice_number}`
      : `EWB:${data.ewb_no}|GSTIN:${org.gstin}|DOC:${data.doc_no}|VEH:${data.vehicle_no}`;
  const qrCells = buildQrCells(qrSeed);

  const renderHsnRows = () => {
    const map: Record<string, { hsn: string; rate: number; taxable: number; cgst: number; sgst: number; igst: number }> = {};
    (data.invoice_items || []).forEach((it: any) => {
      const key = `${it.hsn_sac}|${it.gst_rate}`;
      if (!map[key]) map[key] = { hsn: it.hsn_sac, rate: Number(it.gst_rate), taxable: 0, cgst: 0, sgst: 0, igst: 0 };
      map[key].taxable += Number(it.taxable_value);
      if (data.is_inter_state) map[key].igst += Number(it.tax_amount);
      else {
        map[key].cgst += Number(it.tax_amount) / 2;
        map[key].sgst += Number(it.tax_amount) / 2;
      }
    });
    return Object.values(map);
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink-900/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0b162c] text-white flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="font-bold text-sm">
            {mode === "invoice" ? `Tax Invoice — ${data.invoice_number}` : `Form GST EWB-01 — ${data.ewb_no}`}
          </div>
          <div className="flex items-center gap-2">
            {mode === "invoice" && (
              <div className="inline-flex rounded-xl bg-white/10 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPaperSize("a4")}
                  className={`px-2.5 py-1 rounded-lg font-bold ${paperSize === "a4" ? "bg-white text-ink-900" : "text-slate-300"}`}
                >
                  A4 GST
                </button>
                <button
                  type="button"
                  onClick={() => setPaperSize("thermal")}
                  className={`px-2.5 py-1 rounded-lg font-bold ${paperSize === "thermal" ? "bg-white text-ink-900" : "text-slate-300"}`}
                >
                  80mm Thermal POS
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-ledgerfy-gradient text-white font-bold text-xs"
            >
              Print / Save PDF
            </button>
            <button type="button" onClick={onClose} className="px-2.5 py-1 rounded-lg hover:bg-white/10 text-slate-300 text-xs font-bold">
              Close
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 sm:p-8 bg-slate-100 flex-1">
          {mode === "invoice" && paperSize === "thermal" ? (
            /* 80mm Thermal POS Receipt Layout */
            <div id="print-area" className="bg-white w-[310px] mx-auto p-4 shadow border border-slate-200 text-ink-900 font-mono text-[11px] space-y-2.5">
              <div className="text-center border-b border-dashed border-slate-400 pb-2">
                <div className="text-sm font-extrabold">{String(org.name || "").toUpperCase()}</div>
                <div className="text-[10px]">{org.dispatch_address}</div>
                <div className="text-[10px]">GSTIN: {org.gstin}</div>
                <div className="text-[10px]">Ph: {org.phone || "-"}</div>
              </div>
              <div className="border-b border-dashed border-slate-400 pb-2 text-[10px] space-y-0.5">
                <div className="flex justify-between"><span>Bill: {data.invoice_number}</span><span>{data.invoice_date}</span></div>
                <div>Buyer: {data.buyer_name}</div>
                {data.buyer_gstin && <div>GSTIN: {data.buyer_gstin}</div>}
              </div>
              <table className="w-full text-[10px] border-b border-dashed border-slate-400 pb-2">
                <thead>
                  <tr className="border-b border-dashed border-slate-300">
                    <th className="py-1 text-left">Item</th>
                    <th className="py-1 text-right">Qty</th>
                    <th className="py-1 text-right">Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.invoice_items || []).map((it: any, i: number) => (
                    <tr key={i}>
                      <td className="py-1 pr-1">{it.description} <span className="text-[9px]">({it.gst_rate}%)</span></td>
                      <td className="py-1 text-right">{it.qty}</td>
                      <td className="py-1 text-right">{Number(it.line_total).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="space-y-1 text-[10px] border-b border-dashed border-slate-400 pb-2">
                <div className="flex justify-between"><span>Taxable:</span><span>{fmtINR(data.taxable_total)}</span></div>
                {data.is_inter_state ? (
                  <div className="flex justify-between"><span>IGST:</span><span>{fmtINR(data.igst_total)}</span></div>
                ) : (
                  <>
                    <div className="flex justify-between"><span>CGST:</span><span>{fmtINR(data.cgst_total)}</span></div>
                    <div className="flex justify-between"><span>SGST:</span><span>{fmtINR(data.sgst_total)}</span></div>
                  </>
                )}
                <div className="flex justify-between text-xs font-extrabold pt-1 border-t border-dashed border-slate-300">
                  <span>TOTAL:</span><span>{fmtINR(data.grand_total)}</span>
                </div>
              </div>
              <div className="flex flex-col items-center pt-1 space-y-1 text-center text-[10px]">
                <svg width="72" height="72" viewBox="0 0 84 84" className="border border-slate-200 p-1">
                  {qrCells.map((c, idx) => <rect key={idx} x={c.x} y={c.y} width="4" height="4" fill="#0b162c" />)}
                </svg>
                {org.upi_id && <div>UPI: {org.upi_id}</div>}
                <div className="font-bold pt-1">Thank You! Visit Again</div>
                <div className="text-[9px] text-slate-400">Powered by Ledgerfy.in</div>
              </div>
            </div>
          ) : (
            /* A4 Standard GST Tax Invoice or EWB-01 */
            <div id="print-area" className="bg-white max-w-[794px] mx-auto p-6 sm:p-8 shadow border border-slate-200 text-ink-900 text-xs">
              {mode === "invoice" ? (
                <div className="border-2 border-ink-900 rounded-sm overflow-hidden">
                  <div className="bg-[#0b162c] text-white px-5 py-4 flex justify-between gap-4">
                    <div>
                      <div className="text-xl font-extrabold">{String(org.name || "").toUpperCase()}</div>
                      <div className="text-[11px] text-brand-400 font-medium">{org.tagline || "Ledgerfy.in Verified"}</div>
                      <div className="text-[10px] text-slate-300 mt-1.5">
                        {org.dispatch_address} - {org.dispatch_pincode}
                        <br />
                        Phone: {org.phone || "-"} | Email: {org.email || "-"}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-base font-extrabold text-brand-400 uppercase">{data.doc_type}</div>
                      <div className="mt-1.5 bg-white/10 px-2.5 py-1 rounded font-mono text-[11px]">
                        GSTIN: <strong>{org.gstin}</strong>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">Powered by Ledgerfy.in</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 border-b border-slate-200 text-[11px]">
                    <div className="p-3.5 border-r border-slate-200 space-y-1">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Billed &amp; Shipped To</div>
                      <div className="font-bold text-sm text-ink-900">{data.buyer_name}</div>
                      <div>{data.buyer_address} - {data.buyer_pincode}</div>
                      <div><strong>GSTIN:</strong> <span className="font-mono">{data.buyer_gstin || "Unregistered (B2C)"}</span></div>
                      <div><strong>Place of Supply:</strong> {getStateLabel(data.buyer_state_code)}</div>
                    </div>
                    <div className="p-3.5 grid grid-cols-2 gap-1.5">
                      <div className="text-slate-400">Invoice No:</div><div className="font-mono font-bold">{data.invoice_number}</div>
                      <div className="text-slate-400">Date:</div><div className="font-semibold">{data.invoice_date}</div>
                      <div className="text-slate-400">PO No:</div><div>{data.po_number || "-"}</div>
                      <div className="text-slate-400">E-Way Bill:</div><div className="font-mono font-bold text-brand-700">{data.ewb_no || "N/A"}</div>
                    </div>
                  </div>

                  <table className="w-full text-[11px] border-b border-slate-200">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="p-2 text-left">#</th><th className="p-2 text-left">Item</th><th className="p-2 text-center">HSN/SAC</th>
                        <th className="p-2 text-right">Qty</th><th className="p-2 text-right">Rate</th><th className="p-2 text-right">Taxable</th>
                        <th className="p-2 text-center">GST</th><th className="p-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.invoice_items || []).map((it: any, i: number) => (
                        <tr key={it.id || i}>
                          <td className="p-2">{i + 1}</td>
                          <td className="p-2 font-medium">{it.description}</td>
                          <td className="p-2 text-center font-mono">{it.hsn_sac}</td>
                          <td className="p-2 text-right font-mono">{it.qty} {it.unit}</td>
                          <td className="p-2 text-right font-mono">{Number(it.rate).toFixed(2)}</td>
                          <td className="p-2 text-right font-mono">{Number(it.taxable_value).toFixed(2)}</td>
                          <td className="p-2 text-center font-mono">{it.gst_rate}%</td>
                          <td className="p-2 text-right font-mono font-semibold">{Number(it.line_total).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="grid grid-cols-12 border-b border-slate-200 text-[11px]">
                    <div className="col-span-7 p-3.5 border-r border-slate-200 space-y-2">
                      <div className="font-bold text-ink-900">{numberToIndianWords(data.grand_total)}</div>
                      <div className="flex items-center gap-3 pt-1">
                        <svg width="76" height="76" viewBox="0 0 84 84" className="border border-slate-200 p-1 rounded">
                          {qrCells.map((c, idx) => <rect key={idx} x={c.x} y={c.y} width="4" height="4" fill="#0b162c" />)}
                        </svg>
                        <div className="text-[10px] space-y-0.5">
                          <div><strong>{org.bank_name || "Bank Details"}</strong></div>
                          <div>A/C: <span className="font-mono">{org.bank_account_no || "-"}</span> | IFSC: <span className="font-mono">{org.bank_ifsc || "-"}</span></div>
                          <div>UPI: <span className="font-mono">{org.upi_id || "-"}</span></div>
                        </div>
                      </div>
                    </div>
                    <div className="col-span-5 p-3.5 space-y-1">
                      <div className="flex justify-between"><span>Taxable</span><span className="font-mono">{fmtINR(data.taxable_total)}</span></div>
                      {data.is_inter_state ? (
                        <div className="flex justify-between"><span>IGST</span><span className="font-mono">{fmtINR(data.igst_total)}</span></div>
                      ) : (
                        <>
                          <div className="flex justify-between"><span>CGST</span><span className="font-mono">{fmtINR(data.cgst_total)}</span></div>
                          <div className="flex justify-between"><span>SGST</span><span className="font-mono">{fmtINR(data.sgst_total)}</span></div>
                        </>
                      )}
                      <div className="flex justify-between text-slate-400"><span>Round Off</span><span className="font-mono">{Number(data.round_off).toFixed(2)}</span></div>
                      <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold">
                        <span>Grand Total</span><span className="font-mono">{fmtINR(data.grand_total)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 text-[10px]">
                    <div className="font-bold uppercase text-slate-400 mb-1">HSN / SAC Tax Summary</div>
                    <table className="w-full border border-slate-200">
                      <thead className="bg-slate-50">
                        <tr><th className="p-1.5 text-left">HSN/SAC</th><th className="p-1.5 text-right">Taxable</th><th className="p-1.5 text-center">Rate</th><th className="p-1.5 text-right">Total Tax</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {renderHsnRows().map((h) => (
                          <tr key={`${h.hsn}-${h.rate}`}>
                            <td className="p-1.5 font-mono">{h.hsn}</td>
                            <td className="p-1.5 text-right font-mono">{h.taxable.toFixed(2)}</td>
                            <td className="p-1.5 text-center">{h.rate}%</td>
                            <td className="p-1.5 text-right font-mono font-bold">{(h.cgst + h.sgst + h.igst).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="border-2 border-ink-900 rounded-sm overflow-hidden text-[11px]">
                  <div className="bg-[#0b162c] text-white px-5 py-3.5 flex justify-between items-center">
                    <div>
                      <div className="text-base font-extrabold text-brand-400">FORM GST EWB-01 · E-WAY BILL</div>
                      <div className="text-[10px] text-slate-300">Generated on Ledgerfy.in · {org.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400">EWB No</div>
                      <div className="text-lg font-mono font-extrabold">{data.ewb_no}</div>
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center gap-4">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 flex-1">
                      <div>Supplier GSTIN: <strong className="font-mono">{org.gstin}</strong></div>
                      <div>Valid Until: <strong className="text-brand-700 font-mono">{new Date(data.valid_until).toLocaleString("en-IN")}</strong></div>
                      <div>Recipient GSTIN: <strong className="font-mono">{data.to_gstin}</strong></div>
                      <div>Status: <strong>{data.status}</strong></div>
                    </div>
                    <svg width="76" height="76" viewBox="0 0 84 84" className="border border-slate-200 p-1 bg-white rounded">
                      {qrCells.map((c, idx) => <rect key={idx} x={c.x} y={c.y} width="4" height="4" fill="#0b162c" />)}
                    </svg>
                  </div>
                  <div className="p-4 grid grid-cols-2 gap-2">
                    <div>Doc No: <strong className="font-mono">{data.doc_no}</strong> ({data.doc_date})</div>
                    <div>Main HSN: <strong className="font-mono">{data.main_hsn}</strong></div>
                    <div>Dispatch Pin: <strong>{data.from_pincode}</strong> &rarr; Delivery Pin: <strong>{data.to_pincode}</strong></div>
                    <div>Distance: <strong>{data.distance_km} km</strong></div>
                    <div>Vehicle No (Part-B): <strong className="font-mono">{data.vehicle_no}</strong></div>
                    <div>Total Value: <strong className="font-mono">{fmtINR(data.total_value)}</strong></div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
