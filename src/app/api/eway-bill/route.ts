import { NextResponse } from 'next/server';
import { requireOrgContext } from '@/lib/supabase/server';

export async function GET() {
  try {
    const { supabase, orgId } = await requireOrgContext();
    const { data, error } = await supabase
      .from('eway_bills')
      .select('*')
      .eq('org_id', orgId)
      .order('generated_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ ewayBills: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 500 });
  }
}
