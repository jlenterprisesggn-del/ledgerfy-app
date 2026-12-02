import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOrgContext } from '@/lib/supabase/server';
import { calculateEwbValidity } from '@/lib/gst/validators';

const EwbActionSchema = z.object({
  ewbId: z.string().uuid(),
  action: z.enum(['update_vehicle', 'extend_validity', 'cancel']),
  vehicleNo: z.string().optional(),
  remainingDistanceKm: z.number().int().min(1).max(4000).optional(),
  currentPlace: z.string().optional(),
  reason: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const parsed = EwbActionSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const body = parsed.data;
    const { data: ewb, error } = await supabase
      .from('eway_bills')
      .select('*')
      .eq('id', body.ewbId)
      .eq('org_id', orgId)
      .single();

    if (error || !ewb) return NextResponse.json({ error: 'E-Way Bill not found' }, { status: 404 });
    if (ewb.status !== 'Active') return NextResponse.json({ error: 'Only Active E-Way Bills can be modified' }, { status: 400 });

    const history = Array.isArray(ewb.audit_history) ? [...ewb.audit_history] : [];

    if (body.action === 'cancel') {
      const hoursElapsed = (Date.now() - new Date(ewb.generated_at).getTime()) / (1000 * 60 * 60);
      if (hoursElapsed > 24) {
        return NextResponse.json({ error: 'Cancellation window expired (GSTN allows cancellation only within 24 hours).' }, { status: 422 });
      }
      history.push({ at: new Date().toISOString(), note: `Cancelled: ${body.reason || 'Order cancelled'}` });
      await supabase.from('eway_bills').update({ status: 'Cancelled', audit_history: history }).eq('id', ewb.id);
      if (ewb.invoice_id) await supabase.from('invoices').update({ ewb_no: '' }).eq('id', ewb.invoice_id);
      return NextResponse.json({ status: 'Cancelled' });
    }

    if (body.action === 'update_vehicle') {
      if (!body.vehicleNo) return NextResponse.json({ error: 'vehicleNo required' }, { status: 400 });
      const veh = body.vehicleNo.toUpperCase();
      history.push({ at: new Date().toISOString(), note: `Part-B updated to ${veh} at ${body.currentPlace || 'Transit'} (${body.reason || 'Update'})` });
      await supabase.from('eway_bills').update({ vehicle_no: veh, audit_history: history }).eq('id', ewb.id);
      return NextResponse.json({ status: 'VehicleUpdated', vehicleNo: veh });
    }

    // extend_validity
    const { validDays, validUntilIso } = calculateEwbValidity(body.remainingDistanceKm || 150, ewb.vehicle_type);
    history.push({ at: new Date().toISOString(), note: `Extended +${validDays}d until ${validUntilIso}` });
    await supabase.from('eway_bills').update({ valid_until: validUntilIso, audit_history: history }).eq('id', ewb.id);
    return NextResponse.json({ status: 'Extended', validUntil: validUntilIso });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}
