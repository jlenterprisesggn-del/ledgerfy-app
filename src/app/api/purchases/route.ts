import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';

const PurchaseLineSchema = z.object({
  itemId: z.string().uuid().optional().nullable(),
  description: z.string().min(1),
  hsnSac: z.string().default('4802'),
  qty: z.number().positive(),
  unit: z.string().default('PCS'),
  rate: z.number().nonnegative(),
  gstRate: z.union([z.literal(0), z.literal(5), z.literal(12), z.literal(18), z.literal(28)]),
});

const CreatePurchaseSchema = z.object({
  billNumber: z.string().min(1),
  billDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  supplierName: z.string().min(1),
  supplierGstin: z.string().optional().default(''),
  supplierStateCode: z.string().length(2),
  paymentStatus: z.enum(['Unpaid', 'Partial', 'Paid']).default('Unpaid'),
  paidAmount: z.number().nonnegative().default(0),
  paymentMode: z.string().default('Bank'),
  notes: z.string().optional().default(''),
  items: z.array(PurchaseLineSchema).min(1),
});

export async function GET() {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { data, error } = await supabase
      .from('purchases')
      .select('*, purchase_items(*)')
      .eq('org_id', orgId)
      .order('bill_date', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ purchases: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { supabase, orgId, org } = await requireOrgContext();
    const parsed = CreatePurchaseSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const b = parsed.data;
    const isInter = org.state_code !== b.supplierStateCode;
    let taxableTotal = 0;
    let totalTax = 0;

    const lines = b.items.map((it) => {
      const taxable = Number((it.qty * it.rate).toFixed(2));
      const tax = Number((taxable * (it.gstRate / 100)).toFixed(2));
      taxableTotal += taxable;
      totalTax += tax;
      return {
        item_id: it.itemId || null,
        description: it.description,
        hsn_sac: it.hsnSac,
        qty: it.qty,
        unit: it.unit,
        rate: it.rate,
        gst_rate: it.gstRate,
        taxable_value: taxable,
        tax_amount: tax,
        line_total: Number((taxable + tax).toFixed(2)),
      };
    });

    const cgst = isInter ? 0 : Number((totalTax / 2).toFixed(2));
    const sgst = isInter ? 0 : Number((totalTax / 2).toFixed(2));
    const igst = isInter ? Number(totalTax.toFixed(2)) : 0;
    const grand = Number((taxableTotal + totalTax).toFixed(2));
    const paid = b.paymentStatus === 'Paid' ? grand : b.paymentStatus === 'Unpaid' ? 0 : Math.min(grand, b.paidAmount);

    const { data: purchase, error: pErr } = await supabase
      .from('purchases')
      .insert({
        org_id: orgId,
        bill_number: b.billNumber.trim(),
        bill_date: b.billDate,
        supplier_name: b.supplierName.trim(),
        supplier_gstin: b.supplierGstin.trim().toUpperCase(),
        supplier_state_code: b.supplierStateCode,
        is_inter_state: isInter,
        taxable_total: Number(taxableTotal.toFixed(2)),
        cgst_itc: cgst,
        sgst_itc: sgst,
        igst_itc: igst,
        grand_total: grand,
        payment_status: b.paymentStatus,
        paid_amount: paid,
        payment_mode: b.paymentMode,
        notes: b.notes,
      })
      .select()
      .single();
    if (pErr) throw pErr;

    const { data: insertedLines, error: lErr } = await supabase
      .from('purchase_items')
      .insert(lines.map((l) => ({ ...l, purchase_id: purchase.id })))
      .select();
    if (lErr) throw lErr;

    // Auto Stock-In for linked catalog items
    for (const line of lines) {
      if (line.item_id) {
        const { data: cur } = await supabase.from('items').select('stock_qty').eq('id', line.item_id).single();
        if (cur) {
          await supabase
            .from('items')
            .update({ stock_qty: Number(cur.stock_qty || 0) + Number(line.qty), purchase_price: line.rate })
            .eq('id', line.item_id);
        }
      }
    }

    return NextResponse.json({ purchase: { ...purchase, purchase_items: insertedLines } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { id, paidAmount } = await req.json();
    const { data: cur } = await supabase.from('purchases').select('grand_total').eq('id', id).eq('org_id', orgId).single();
    if (!cur) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const paid = Math.min(Number(cur.grand_total), Number(paidAmount) || 0);
    const status = paid >= Number(cur.grand_total) - 0.5 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
    const { data, error } = await supabase
      .from('purchases')
      .update({ paid_amount: paid, payment_status: status })
      .eq('id', id)
      .eq('org_id', orgId)
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ purchase: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const { error } = await supabase.from('purchases').delete().eq('id', id).eq('org_id', orgId);
    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
