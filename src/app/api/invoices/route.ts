import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';
import { getApplicableEwbLimit } from '@/lib/gst/validators';

const InvoiceItemSchema = z.object({
  itemId: z.string().uuid().optional().nullable(),
  description: z.string().min(1),
  hsnSac: z.string().min(2),
  qty: z.number().positive(),
  unit: z.string().default('PCS'),
  rate: z.number().nonnegative(),
  discountPct: z.number().min(0).max(100).default(0),
  gstRate: z.union([z.literal(0), z.literal(5), z.literal(12), z.literal(18), z.literal(28)]),
});

const CreateInvoiceSchema = z.object({
  docType: z.enum(['Tax Invoice', 'Bill of Supply', 'Delivery Challan', 'Proforma Invoice', 'Credit Note']).default('Tax Invoice'),
  invoiceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dueDate: z.string().optional().nullable(),
  poNumber: z.string().optional().default(''),
  reverseCharge: z.boolean().default(false),
  roundOffEnabled: z.boolean().default(true),
  partyId: z.string().uuid().optional().nullable(),
  buyerName: z.string().min(1),
  buyerGstin: z.string().optional().default(''),
  buyerStateCode: z.string().length(2),
  buyerAddress: z.string().min(1),
  buyerPincode: z.string().min(4).max(6),
  buyerPhone: z.string().optional().default(''),
  freightAmount: z.number().nonnegative().default(0),
  freightGstRate: z.number().min(0).max(28).default(18),
  paymentStatus: z.enum(['Unpaid', 'Partial', 'Paid']).optional().default('Unpaid'),
  paidAmount: z.number().nonnegative().optional().default(0),
  paymentRef: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  items: z.array(InvoiceItemSchema).min(1),
});

export async function GET() {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { data, error } = await supabase
      .from('invoices')
      .select('*, invoice_items(*)')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ invoices: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { supabase, orgId, org } = await requireOrgContext();
    const parsed = CreateInvoiceSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const body = parsed.data;
    const isInterState = org.state_code !== body.buyerStateCode;

    let taxableTotal = 0;
    let totalTax = 0;
    let taxableConsignmentWithGst = 0;

    const computedLines = body.items.map((item) => {
      const taxable = Number((item.qty * item.rate * (1 - item.discountPct / 100)).toFixed(2));
      const tax = Number((taxable * (item.gstRate / 100)).toFixed(2));
      taxableTotal += taxable;
      totalTax += tax;
      if (item.gstRate > 0) taxableConsignmentWithGst += taxable + tax;
      return {
        item_id: item.itemId || null,
        description: item.description,
        hsn_sac: item.hsnSac,
        qty: item.qty,
        unit: item.unit,
        rate: item.rate,
        discount_pct: item.discountPct,
        gst_rate: item.gstRate,
        taxable_value: taxable,
        tax_amount: tax,
        line_total: Number((taxable + tax).toFixed(2)),
      };
    });

    if (body.freightAmount > 0) {
      const fTax = Number((body.freightAmount * (body.freightGstRate / 100)).toFixed(2));
      taxableTotal += body.freightAmount;
      totalTax += fTax;
      if (body.freightGstRate > 0) taxableConsignmentWithGst += body.freightAmount + fTax;
    }

    const cgstTotal = isInterState ? 0 : Number((totalTax / 2).toFixed(2));
    const sgstTotal = isInterState ? 0 : Number((totalTax / 2).toFixed(2));
    const igstTotal = isInterState ? Number(totalTax.toFixed(2)) : 0;

    const rawGrand = taxableTotal + totalTax;
    const grandTotal = body.roundOffEnabled ? Math.round(rawGrand) : Number(rawGrand.toFixed(2));
    const roundOff = Number((grandTotal - rawGrand).toFixed(2));

    const ewbLimit = getApplicableEwbLimit(org.state_code, body.buyerStateCode);
    const ewbRequired = body.docType !== 'Proforma Invoice' && taxableConsignmentWithGst > ewbLimit;
    const invoiceNumber = `${org.invoice_prefix}${String(org.next_invoice_seq).padStart(4, '0')}`;

    const finalPaid = body.paymentStatus === 'Paid' ? grandTotal : body.paymentStatus === 'Unpaid' ? 0 : Math.min(grandTotal, body.paidAmount);

    const { data: invoice, error: invError } = await supabase
      .from('invoices')
      .insert({
        org_id: orgId,
        party_id: body.partyId || null,
        invoice_number: invoiceNumber,
        doc_type: body.docType,
        invoice_date: body.invoiceDate,
        due_date: body.dueDate || null,
        po_number: body.poNumber,
        reverse_charge: body.reverseCharge,
        buyer_name: body.buyerName,
        buyer_gstin: body.buyerGstin.toUpperCase(),
        buyer_state_code: body.buyerStateCode,
        buyer_address: body.buyerAddress,
        buyer_pincode: body.buyerPincode,
        buyer_phone: body.buyerPhone,
        is_inter_state: isInterState,
        freight_amount: body.freightAmount,
        freight_gst_rate: body.freightGstRate,
        taxable_total: Number(taxableTotal.toFixed(2)),
        cgst_total: cgstTotal,
        sgst_total: sgstTotal,
        igst_total: igstTotal,
        round_off: roundOff,
        grand_total: grandTotal,
        payment_status: body.paymentStatus,
        paid_amount: finalPaid,
        payment_ref: body.paymentRef,
        ewb_required: ewbRequired,
        notes: body.notes,
      })
      .select()
      .single();

    if (invError) throw invError;

    const { data: insertedLines, error: linesErr } = await supabase
      .from('invoice_items')
      .insert(computedLines.map((l) => ({ ...l, invoice_id: invoice.id })))
      .select();
    if (linesErr) throw linesErr;

    await supabase
      .from('organizations')
      .update({ next_invoice_seq: org.next_invoice_seq + 1 })
      .eq('id', orgId);

    return NextResponse.json({ invoice: { ...invoice, invoice_items: insertedLines }, ewbRequired, ewbLimit }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}
