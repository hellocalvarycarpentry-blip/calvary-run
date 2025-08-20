import { getSessionUser, isAdmin } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabaseServer';
import Link from 'next/link';

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) return <div className="card">Please <Link href="/">login</Link>.</div>;
  const admin = await isAdmin(user.id);
  if (!admin) return <div className="card">Unauthorized</div>;

  const supabase = getSupabaseServer();
  const { data: participants } = await supabase.from('profiles').select('user_id, display_name, role').order('created_at', { ascending: false });
  const { data: redemptions } = await supabase.from('redemptions').select('id, user_id, status, requested_at').order('requested_at', { ascending: false }).limit(20);

  return (
    <div className="grid">
      <h1>Admin Dashboard</h1>
      <div className="card">
        <h3>Participants</h3>
        <table className="table">
          <thead><tr><th>User</th><th>Role</th></tr></thead>
          <tbody>
            {(participants ?? []).map(p => (
              <tr key={p.user_id}><td>{p.display_name || p.user_id}</td><td>{p.role}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h3>Redemptions</h3>
        <table className="table">
          <thead><tr><th>ID</th><th>User</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {(redemptions ?? []).map(r => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td>{r.user_id}</td>
                <td>{r.status}</td>
                <td>
                  <form action="/api/redeem" method="post" style={{display:'inline-block'}}>
                    <input type="hidden" name="approveId" value={r.id} />
                    <input type="hidden" name="action" value="approve" />
                    <button className="btn" type="submit">Approve</button>
                  </form>
                  <form action="/api/redeem" method="post" style={{display:'inline-block', marginLeft:8}}>
                    <input type="hidden" name="approveId" value={r.id} />
                    <input type="hidden" name="action" value="decline" />
                    <button className="btn" type="submit">Decline</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
