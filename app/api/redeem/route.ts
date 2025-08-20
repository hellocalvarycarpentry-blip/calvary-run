import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

export async function POST(req: NextRequest) {
  const supabase = getSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const form = await req.formData();
  const approveId = form.get('approveId')?.toString();
  const action = form.get('action')?.toString();

  if (approveId && action) {
    // admin action
    const id = parseInt(approveId, 10);
    const { data: profile } = await supabase.from('profiles').select('role').eq('user_id', user.id).single();
    if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const update = action === 'approve'
      ? { status: 'approved', approved_by: user.id, approved_at: new Date().toISOString() }
      : { status: 'declined', approved_by: user.id, approved_at: new Date().toISOString() };
    const { error } = await supabase.from('redemptions').update(update).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.redirect(new URL('/admin', req.url));
  }

  // participant request (only allowed if stamps >= 5; DB trigger will handle auto-create too)
  const { data: counter } = await supabase.from('stamp_counters').select('stamps').eq('user_id', user.id).single();
  if ((counter?.stamps ?? 0) < 5) {
    return NextResponse.json({ error: 'You need 5 stamps to redeem' }, { status: 400 });
  }
  const { error } = await supabase.from('redemptions').insert({ user_id: user.id, status: 'pending' });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.redirect(new URL('/dashboard', req.url));
}
