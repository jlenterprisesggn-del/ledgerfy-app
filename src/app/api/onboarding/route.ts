import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';
import { validateGstinFormat } from '@/lib/gst/validators';

const OnboardingSchema = z.object({
  name: z.string().min(2),
  tagline: z.string().optional().default(''),
  gstin: z.string().length(15),
  stateCode: z.string().length(2),
  phone: z.string().optional().default(''),
  email: z.string().email().optional().or(z.literal('')).default(''),
  dispatchAddress: z.string().min(5),
  dispatchPincode: z.string().length(6),
  bankName: z.string().optional().default(''),
  bankAccountNo: z.string().optional().default(''),
  bankIfsc: z.string().optional().default(''),
  upiId: z.string().optional().default(''),
  invoicePrefix: z.string().min(1).default('LF/26-27/'),
  nextInvoiceSeq: z.number().int().min(1).default(1),
  seedSampleItems: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = OnboardingSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const body = parsed.data;
    const cleanGstin = body.gstin.trim().toUpperCase();
    if (!validateGstinFormat(cleanGstin)) {
      return NextResponse.json({ error: 'Invalid 15-digit GSTIN format' }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();

    // Prevent duplicate workspace creation if user already has one
    const { data: existing } = await admin
      .from('organization_members')
      .select('org_id')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ orgId: existing.org_id, alreadyOnboarded: true });
    }

    // 1. Create Organization
    const { data: org, error: orgErr } = await admin
      .from('organizations')
      .insert({
        name: body.name.trim(),
        tagline: body.tagline.trim(),
        gstin: cleanGstin,
        state_code: body.stateCode,
        phone: body.phone.trim(),
        email: body.email.trim() || user.email || '',
        dispatch_address: body.dispatchAddress.trim(),
        registered_address: body.dispatchAddress.trim(),
        dispatch_pincode: body.dispatchPincode.trim(),
        bank_name: body.bankName.trim(),
        bank_account_no: body.bankAccountNo.trim(),
        bank_ifsc: body.bankIfsc.trim().toUpperCase(),
        upi_id: body.upiId.trim(),
        invoice_prefix: body.invoicePrefix.trim(),
        next_invoice_seq: body.nextInvoiceSeq,
      })
      .select()
      .single();

    if (orgErr) throw orgErr;

    // 2. Link User as Owner
    const { error: memErr } = await admin.from('organization_members').insert({
      org_id: org.id,
      user_id: user.id,
      role: 'owner',
    });
    if (memErr) throw memErr;

    // 3. Optionally seed starter HSN/SAC catalog
    if (body.seedSampleItems) {
      await admin.from('items').insert([
        { org_id: org.id, name: 'A4 Copier Paper 75 GSM (500 Sheets)', category: 'Stationery', hsn_sac: '4802', unit: 'REAM', rate: 265, gst_rate: 18, stock_qty: 200 },
        { org_id: org.id, name: 'HB Wooden Pencils (Box of 10)', category: 'Stationery', hsn_sac: '9609', unit: 'BOX', rate: 48, gst_rate: 0, stock_qty: 150 },
        { org_id: org.id, name: 'Pine Floor Disinfectant (5L Can)', category: 'Housekeeping', hsn_sac: '3808', unit: 'CAN', rate: 420, gst_rate: 18, stock_qty: 80 },
        { org_id: org.id, name: 'Microfiber Spin Mop Set', category: 'Housekeeping', hsn_sac: '9603', unit: 'SET', rate: 780, gst_rate: 5, stock_qty: 40 },
      ]);
    }

    return NextResponse.json({ org }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Onboarding failed' }, { status: 500 });
  }
}
