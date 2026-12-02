import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';

const ItemSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1),
  category: z.string().default('Stationery'),
  hsnSac: z.string().min(2),
  unit: z.string().default('PCS'),
  rate: z.number().nonnegative(),
  gstRate: z.union([z.literal(0), z.literal(5), z.literal(12), z.literal(18), z.literal(28)]),
  stockQty: z.number().nonnegative().default(0),
});

export async function GET() {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ items: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const parsed = ItemSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const b = parsed.data;
    const payload = {
      org_id: orgId,
      name: b.name.trim(),
      category: b.category.trim(),
      hsn_sac: b.hsnSac.trim(),
      unit: b.unit.trim().toUpperCase(),
      rate: b.rate,
      gst_rate: b.gstRate,
      stock_qty: b.stockQty,
    };
    const query = b.id
      ? supabase.from('items').update(payload).eq('id', b.id).eq('org_id', orgId).select().single()
      : supabase.from('items').insert(payload).select().single();
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ item: data }, { status: b.id ? 200 : 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const { error } = await supabase.from('items').delete().eq('id', id).eq('org_id', orgId);
    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
