import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';

const PaymentSchema = z.object({
  paidAmount: z.number().nonnegative(),
  paymentRef: z.string().optional().default(''),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { id } = await context.params;
    const parsed = PaymentSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const { data: inv, error: findErr } = await supabase
      .from('invoices')
      .select('grand_total, paid_amount')
      .eq('id', id)
      .eq('org_id', orgId)
      .single();
    if (findErr || !inv) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });

    const total = Number(inv.grand_total);
    const newPaid = Math.min(total, parsed.data.paidAmount);
    const status = newPaid >= total - 0.5 ? 'Paid' : newPaid > 0 ? 'Partial' : 'Unpaid';

    const { data, error } = await supabase
      .from('invoices')
      .update({
        paid_amount: newPaid,
        payment_status: status,
        payment_ref: parsed.data.paymentRef,
      })
      .eq('id', id)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ invoice: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { id } = await context.params;
    const { error } = await supabase.from('invoices').delete().eq('id', id).eq('org_id', orgId);
    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
