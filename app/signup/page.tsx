'use client';
import { useState } from 'react';
import { getSupabaseBrowser } from '@/lib/supabaseClient';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState<string|null>(null);
  const [err, setErr] = useState<string|null>(null);
  const supabase = getSupabaseBrowser();

  async function onSignup(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null); setErr(null);
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) { setErr(error.message); return; }
    // create profile row
    const uid = data.user?.id;
    if (uid) {
      const { error: pErr } = await supabase.from('profiles').insert({ user_id: uid, display_name: name });
      if (pErr) setErr(pErr.message);
    }
    setMsg('Account created. You can log in now.');
  }

  return (
    <div className="grid" style={{maxWidth: 420}}>
      <h1>Sign up</h1>
      <div className="card">
        <form onSubmit={onSignup} className="grid">
          <input className="input" placeholder="Display name" value={name} onChange={e=>setName(e.target.value)} />
          <input className="input" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} />
          <input className="input" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
          {err && <div className="badge" style={{color:'#b91c1c'}}>Error: {err}</div>}
          {msg && <div className="badge" style={{color:'#047857'}}>{msg}</div>}
          <button className="btn" type="submit">Create account</button>
        </form>
      </div>
    </div>
  );
}
