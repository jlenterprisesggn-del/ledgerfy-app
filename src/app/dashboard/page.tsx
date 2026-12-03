import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import DashboardClient from './DashboardClient';

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: membership } = await supabase
    .from('organization_members')
    .select('role, organizations(*)')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.organizations) {
    redirect('/onboarding');
  }

  const org = membership.organizations as Record<string, any>;

  const [invRes, ewbRes, itemRes, partyRes, purRes, expRes] = await Promise.all([
    supabase.from('invoices').select('*, invoice_items(*)').eq('org_id', org.id).order('created_at', { ascending: false }),
    supabase.from('eway_bills').select('*').eq('org_id', org.id).order('generated_at', { ascending: false }),
    supabase.from('items').select('*').eq('org_id', org.id).order('created_at', { ascending: false }),
    supabase.from('parties').select('*').eq('org_id', org.id).order('created_at', { ascending: false }),
    supabase.from('purchases').select('*, purchase_items(*)').eq('org_id', org.id).order('bill_date', { ascending: false }),
    supabase.from('expenses').select('*').eq('org_id', org.id).order('expense_date', { ascending: false }),
  ]);

  const needsMigration002 = Boolean(purRes.error || expRes.error);

  return (
    <DashboardClient
      userEmail={user.email || ''}
      initialOrg={org}
      initialInvoices={invRes.data || []}
      initialEwbs={ewbRes.data || []}
      initialItems={itemRes.data || []}
      initialParties={partyRes.data || []}
      initialPurchases={purRes.data || []}
      initialExpenses={expRes.data || []}
      needsMigration002={needsMigration002}
    />
  );
}
