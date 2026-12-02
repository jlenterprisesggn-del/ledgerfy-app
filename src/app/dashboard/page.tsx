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

  const [{ count: invCount }, { count: ewbCount }, { count: itemCount }] = await Promise.all([
    supabase.from('invoices').select('*', { count: 'exact', head: true }).eq('org_id', org.id),
    supabase.from('eway_bills').select('*', { count: 'exact', head: true }).eq('org_id', org.id),
    supabase.from('items').select('*', { count: 'exact', head: true }).eq('org_id', org.id),
  ]);

  return (
    <DashboardClient
      userEmail={user.email || ''}
      org={org}
      counts={{ invoices: invCount || 0, ewbs: ewbCount || 0, items: itemCount || 0 }}
    />
  );
}
