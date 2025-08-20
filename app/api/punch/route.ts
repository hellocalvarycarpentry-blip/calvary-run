import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseServer();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const form = await req.formData();
    const eventIdStr = form.get('eventId')?.toString();
    if (!eventIdStr) return NextResponse.json({ error: 'Missing eventId' }, { status: 400 });
    const eventId = parseInt(eventIdStr, 10);

    const { data: event } = await supabase.from('events').select('*').eq('id', eventId).single();
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    // Enforce SGT window
    const now = new Date();
    const sgtNow = new Date(now.toLocaleString('en-SG', { timeZone: 'Asia/Singapore' }));
    const start = new Date(`${event.event_date}T${event.start_time}+08:00`);
    const end = new Date(`${event.event_date}T${event.end_time}+08:00`);
    if (sgtNow < start || sgtNow > end) {
      return NextResponse.json({ error: 'Punch-in only allowed during event window' }, { status: 400 });
    }

    const { error } = await supabase.from('attendance').insert({ user_id: user.id, event_id: eventId, method: 'self' });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.redirect(new URL('/dashboard', req.url));
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Server error' }, { status: 500 });
  }
}
