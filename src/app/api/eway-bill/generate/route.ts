import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';
import { isWithin180DayEwbWindow } from '@/lib/gst/validators';
import { generateLiveEwb } from '@/lib/gst/gsp-client';

const GenerateEwbSchema = z.object({
  invoiceId: z.string().uuid(),
  transMode: z.enum(['1', '2', '3', '4']).default('1'),
  vehicleType: z.enum(['R', 'O']).default('R'),
  vehicleNo: z.string().min(6).max(15),
  distanceKm: z.number().int().min(1).max(4000),
  transporterName: z.string().optional().default(''),
  transporterId: z.string().optional().default(''),
  lrNo: z.string().optional().default(''),
  lrDate: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const { supabase, orgId, org } = await requireOrgContext();
    const parsed = GenerateEwbSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const body = parsed.data;
    const { data: inv, error: invErr } = await supabase
      .from('invoices')
      .select('*, invoice_items(*)')
      .eq('id', body.invoiceId)
      .eq('org_id', orgId)
      .single();

    if (invErr || !inv) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }
    if (inv.ewb_no) {
      return NextResponse.json({ error: `E-Way Bill ${inv.ewb_no} already exists for this invoice` }, { status: 409 });
    }
    if (!isWithin180DayEwbWindow(inv.invoice_date)) {
      return NextResponse.json(
        { error: 'Blocked by GSTN Rule: E-Way Bill cannot be generated for invoices older than 180 days.' },
        { status: 422 }
      );
    }

    const mainHsn = inv.invoice_items?.[0]?.hsn_sac || '4802';
    const ewbResult = await generateLiveEwb({
      supplierGstin: org.gstin,
      supplyType: 'O',
      subSupplyType: 'Supply',
      docType: inv.doc_type === 'Delivery Challan' ? 'CHL' : 'INV',
      docNo: inv.invoice_number,
      docDate: inv.invoice_date,
      fromPincode: org.dispatch_pincode || '122001',
      fromStateCode: org.state_code,
      toGstin: inv.buyer_gstin || 'URP',
      toName: inv.buyer_name,
      toPincode: inv.buyer_pincode,
      toStateCode: inv.buyer_state_code,
      mainHsn,
      taxableValue: Number(inv.taxable_total),
      cgstValue: Number(inv.cgst_total),
      sgstValue: Number(inv.sgst_total),
      igstValue: Number(inv.igst_total),
      totalValue: Number(inv.grand_total),
      transMode: body.transMode,
      vehicleType: body.vehicleType,
      vehicleNo: body.vehicleNo.toUpperCase(),
      distanceKm: body.distanceKm,
      transporterName: body.transporterName,
      transporterId: body.transporterId.toUpperCase(),
      lrNo: body.lrNo,
      lrDate: body.lrDate || undefined,
    });

    const { data: ewbRow, error: ewbErr } = await supabase
      .from('eway_bills')
      .insert({
        org_id: orgId,
        invoice_id: inv.id,
        ewb_no: ewbResult.ewbNo,
        doc_no: inv.invoice_number,
        doc_date: inv.invoice_date,
        from_pincode: org.dispatch_pincode || '122001',
        to_pincode: inv.buyer_pincode,
        to_gstin: inv.buyer_gstin || 'URP',
        to_name: inv.buyer_name,
        to_state_code: inv.buyer_state_code,
        main_hsn: mainHsn,
        taxable_value: inv.taxable_total,
        cgst_value: inv.cgst_total,
        sgst_value: inv.sgst_total,
        igst_value: inv.igst_total,
        total_value: inv.grand_total,
        trans_mode: body.transMode,
        vehicle_type: body.vehicleType,
        vehicle_no: body.vehicleNo.toUpperCase(),
        distance_km: body.distanceKm,
        transporter_name: body.transporterName,
        transporter_id: body.transporterId.toUpperCase(),
        lr_no: body.lrNo,
        lr_date: body.lrDate || null,
        valid_days: ewbResult.validDays,
        valid_until: ewbResult.validUntilIso,
        nic_raw_response: ewbResult.nicRawResponse,
        audit_history: [{ at: new Date().toISOString(), note: `Generated EWB ${ewbResult.ewbNo}` }],
      })
      .select()
      .single();

    if (ewbErr) throw ewbErr;

    await supabase.from('invoices').update({ ewb_no: ewbResult.ewbNo }).eq('id', inv.id);

    return NextResponse.json({ ewayBill: ewbRow }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}
