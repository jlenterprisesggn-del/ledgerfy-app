import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';

const ExpenseSchema = z.object({
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.string().min(1),
  title: z.string().min(1),
  vendorName: z.string().optional().default(''),
  amount: z.number().positive(),
  gstAmount: z.number().nonnegative().default(0),
  paymentMode: z.enum(['Cash', 'UPI', 'Bank', 'Card']).default('Cash'),
  referenceNo: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});

export async function GET() {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('org_id', orgId)
      .order('expense_date', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ expenses: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const parsed = ExpenseSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const b = parsed.data;
    const { data, error } = await supabase
      .from('expenses')
      .insert({
        org_id: orgId,
        expense_date: b.expenseDate,
        category: b.category,
        title: b.title.trim(),
        vendor_name: b.vendorName.trim(),
        amount: b.amount,
        gst_amount: b.gstAmount,
        payment_mode: b.paymentMode,
        reference_no: b.referenceNo.trim(),
        notes: b.notes.trim(),
      })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ expense: data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const { error } = await supabase.from('expenses').delete().eq('id', id).eq('org_id', orgId);
    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
