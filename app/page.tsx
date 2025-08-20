'use client';
import { useState } from 'react';
import { getSupabaseBrowser } from '@/lib/supabaseClient';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string|null>(null);
  const supabase = getSupabaseBrowser();

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    else window.location.href = '/dashboard';
  }

  return (
    <div className="grid" style={{maxWidth: 420}}>
      <h1>Calvary Run</h1>
      <div className="card">
        <form onSubmit={onLogin} className="grid">
          <input className="input" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} />
          <input className="input" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
          {error && <div className="badge" style={{color:'#b91c1c'}}>Error: {error}</div>}
          <button className="btn" type="submit">Login</button>
        </form>
        <div style={{marginTop:8, fontSize:14}}>
          No account? <Link href="/signup">Sign up</Link>
        </div>
        <div style={{marginTop:8, fontSize:12, opacity:.7}}>
          Admins can access <Link href="/admin">Admin Portal</Link>
        </div>
      </div>
    </div>
  );
}
