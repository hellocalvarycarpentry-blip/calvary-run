import StampCard from '@/components/StampCard';
import { getSupabaseServer } from '@/lib/supabaseServer';
import { getSessionUser } from '@/lib/auth';
import Link from 'next/link';

async function getData(uid: string) {
  const supabase = getSupabaseServer();
  const { data: counter } = await supabase.from('stamp_counters').select('stamps').eq('user_id', uid).single();
  const { data: events } = await supabase.from('events').select('id, event_date, start_time, end_time').order('event_date', { ascending: false }).limit(5);
  const { data: attendance } = await supabase.from('attendance').select('event_id').eq('user_id', uid);
  return { stamps: counter?.stamps ?? 0, events: events ?? [], attendance: attendance ?? [] };
}

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    return <div className="card">Please <Link href="/">login</Link>.</div>;
  }
  const data = await getData(user.id);
  const today = new Date().toLocaleDateString('en-SG', { timeZone: 'Asia/Singapore' });

  return (
    <div className="grid">
      <h1>Welcome, {user.email}</h1>
      <div className="card">
        <h3>Your Stamp Card</h3>
        <StampCard stamps={data.stamps} />
        <form action="/api/redeem" method="post" style={{marginTop:12}}>
          <button className="btn" type="submit">Redeem (after 5)</button>
        </form>
      </div>

      <div className="card">
        <h3>Today: {today}</h3>
        <form action="/api/punch" method="post" className="grid">
          <label>Event ID to punch</label>
          <input className="input" name="eventId" placeholder="e.g. 1" />
          <button className="btn" type="submit">Punch In</button>
        </form>
      </div>
    </div>
  );
}
