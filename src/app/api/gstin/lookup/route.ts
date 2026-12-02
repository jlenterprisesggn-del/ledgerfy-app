import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';
import { validateGstinFormat } from '@/lib/gst/validators';
import { fetchGstinFromGsp } from '@/lib/gst/gsp-client';

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const gstin = (req.nextUrl.searchParams.get('gstin') || '').trim().toUpperCase();
    if (!validateGstinFormat(gstin)) {
      return NextResponse.json({ error: 'Invalid 15-digit GSTIN format' }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();

    // 1. Check 7-day Supabase cache first
    const { data: cached } = await admin
      .from('gstin_lookup_cache')
      .select('*')
      .eq('gstin', gstin)
      .maybeSingle();

    if (cached && Date.now() - new Date(cached.fetched_at).getTime() < CACHE_TTL_MS) {
      return NextResponse.json({
        source: 'cache',
        data: {
          gstin: cached.gstin,
          legalName: cached.legal_name,
          tradeName: cached.trade_name,
          status: cached.status,
          taxpayerType: cached.taxpayer_type,
          stateCode: cached.state_code,
          address: cached.address,
          pincode: cached.pincode,
        },
      });
    }

    // 2. Call live GSP API
    const profile = await fetchGstinFromGsp(gstin);

    // 3. Upsert into cache
    await admin.from('gstin_lookup_cache').upsert({
      gstin: profile.gstin,
      legal_name: profile.legalName,
      trade_name: profile.tradeName,
      status: profile.status,
      taxpayer_type: profile.taxpayerType,
      state_code: profile.stateCode,
      address: profile.address,
      pincode: profile.pincode,
      raw_payload: profile.raw || {},
      fetched_at: new Date().toISOString(),
    });

    return NextResponse.json({ source: 'live', data: profile });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'GSTIN lookup failed' }, { status: 500 });
  }
}
