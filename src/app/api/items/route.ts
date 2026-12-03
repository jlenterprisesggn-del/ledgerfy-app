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
  purchasePrice: z.number().nonnegative().optional().default(0),
  gstRate: z.union([z.literal(0), z.literal(5), z.literal(12), z.literal(18), z.literal(28)]),
  stockQty: z.number().nonnegative().default(0),
  lowStockAlert: z.number().nonnegative().optional().default(10),
});

export async function GET() {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { data, error } = await supabase.from('items').select('*').eq('org_id', orgId).order('created_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ items: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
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
      purchase_price: b.purchasePrice,
      gst_rate: b.gstRate,
      stock_qty: b.stockQty,
      low_stock_alert: b.lowStockAlert,
    };
    const q = b.id
      ? supabase.from('items').update(payload).eq('id', b.id).eq('org_id', orgId).select().single()
      : supabase.from('items').insert(payload).select().single();
    const { data, error } = await q;
    if (error) throw error;
    return NextResponse.json({ item: data }, { status: b.id ? 200 : 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { id, delta } = await req.json();
    const { data: cur } = await supabase.from('items').select('stock_qty').eq('id', id).eq('org_id', orgId).single();
    if (!cur) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const nextQty = Math.max(0, Number(cur.stock_qty || 0) + Number(delta || 0));
    const { data, error } = await supabase.from('items').update({ stock_qty: nextQty }).eq('id', id).eq('org_id', orgId).select().single();
    if (error) throw error;
    return NextResponse.json({ item: data });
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
