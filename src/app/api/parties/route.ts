import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';

const PartySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1),
  partyType: z.enum(['customer', 'supplier', 'both']).optional().default('customer'),
  gstin: z.string().optional().default(''),
  stateCode: z.string().length(2),
  phone: z.string().optional().default(''),
  address: z.string().min(1),
  pincode: z.string().min(4).max(6),
});

export async function GET() {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { data, error } = await supabase.from('parties').select('*').eq('org_id', orgId).order('created_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ parties: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const parsed = PartySchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const b = parsed.data;
    const payload = {
      org_id: orgId,
      name: b.name.trim(),
      party_type: b.partyType,
      gstin: b.gstin.trim().toUpperCase(),
      state_code: b.stateCode,
      phone: b.phone.trim(),
      address: b.address.trim(),
      pincode: b.pincode.trim(),
    };
    const q = b.id
      ? supabase.from('parties').update(payload).eq('id', b.id).eq('org_id', orgId).select().single()
      : supabase.from('parties').insert(payload).select().single();
    const { data, error } = await q;
    if (error) throw error;
    return NextResponse.json({ party: data }, { status: b.id ? 200 : 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const { error } = await supabase.from('parties').delete().eq('id', id).eq('org_id', orgId);
    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
