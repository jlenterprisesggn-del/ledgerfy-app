import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';

const OrgUpdateSchema = z.object({
  name: z.string().min(2),
  tagline: z.string().optional().default(''),
  gstin: z.string().length(15),
  state_code: z.string().length(2),
  phone: z.string().optional().default(''),
  email: z.string().optional().default(''),
  dispatch_address: z.string().optional().default(''),
  dispatch_pincode: z.string().optional().default('122001'),
  bank_name: z.string().optional().default(''),
  bank_account_no: z.string().optional().default(''),
  bank_ifsc: z.string().optional().default(''),
  upi_id: z.string().optional().default(''),
  invoice_prefix: z.string().min(1),
  next_invoice_seq: z.number().int().min(1),
  default_terms: z.string().optional().default(''),
});

export async function PATCH(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const parsed = OrgUpdateSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const { data, error } = await supabase
      .from('organizations')
      .update({ ...parsed.data, gstin: parsed.data.gstin.toUpperCase(), updated_at: new Date().toISOString() })
      .eq('id', orgId)
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ org: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
