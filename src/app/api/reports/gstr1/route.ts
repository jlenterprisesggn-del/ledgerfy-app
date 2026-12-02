import { NextRequest, NextResponse } from 'next/server';
import { requireOrgContext } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  try {
    const { supabase, orgId, org } = await requireOrgContext();
    const from = req.nextUrl.searchParams.get('from');
    const to = req.nextUrl.searchParams.get('to');

    let query = supabase
      .from('invoices')
      .select('*, invoice_items(*)')
      .eq('org_id', orgId)
      .neq('doc_type', 'Proforma Invoice');

    if (from) query = query.gte('invoice_date', from);
    if (to) query = query.lte('invoice_date', to);

    const { data: invoices, error } = await query;
    if (error) throw error;

    const b2b = (invoices || []).filter((i) => Boolean(i.buyer_gstin)).map((i) => ({
      ctin: i.buyer_gstin,
      inv: [{
        inum: i.invoice_number,
        idt: i.invoice_date,
        val: Number(i.grand_total),
        pos: i.buyer_state_code,
        rchrg: i.reverse_charge ? 'Y' : 'N',
        txval: Number(i.taxable_total),
        camt: Number(i.cgst_total),
        samt: Number(i.sgst_total),
        iamt: Number(i.igst_total),
      }],
    }));

    const hsnMap: Record<string, any> = {};
    (invoices || []).forEach((inv) => {
      (inv.invoice_items || []).forEach((it: any) => {
        const key = `${it.hsn_sac}|${it.gst_rate}`;
        if (!hsnMap[key]) {
          hsnMap[key] = { hsn_sc: it.hsn_sac, rt: Number(it.gst_rate), qty: 0, txval: 0, camt: 0, samt: 0, iamt: 0 };
        }
        hsnMap[key].qty += Number(it.qty);
        hsnMap[key].txval += Number(it.taxable_value);
        if (inv.is_inter_state) hsnMap[key].iamt += Number(it.tax_amount);
        else {
          hsnMap[key].camt += Number(it.tax_amount) / 2;
          hsnMap[key].samt += Number(it.tax_amount) / 2;
        }
      });
    });

    return NextResponse.json({
      gstin: org.gstin,
      period: { from, to },
      b2b,
      hsn: { data: Object.values(hsnMap) },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}
