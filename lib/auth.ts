import { getSupabaseServer } from './supabaseServer';

export async function getSessionUser() {
  const supabase = getSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  return user ?? null;
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    throw new Error('UNAUTHORIZED');
  }
  return user;
}

export async function isAdmin(uid: string) {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase.from('profiles')
    .select('role')
    .eq('user_id', uid)
    .single();
  if (error) return false;
  return data?.role === 'admin';
}
