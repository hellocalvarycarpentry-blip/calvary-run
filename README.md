# Calvary Run – Minimal Next.js + Supabase

A lightweight punch-card app for weekly Friday runs.

## Quick Start

1. **Create a Supabase project** and get:
   - Project URL
   - anon key (for client)
   - service role key (for server actions)

2. **Apply database schema** (SQL) from `supabase/seed.sql` in the SQL editor.

3. **Create an admin profile**: sign up once via the app, then run in SQL:
```sql
insert into public.profiles (user_id, display_name, role)
select id, 'Admin', 'admin' from auth.users where email = '<your admin email>';
```

4. **Setup env**: copy `.env.example` to `.env.local` and fill values.

5. **Install & run**:

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Routes

- `/` – Login
- `/signup` – Signup
- `/dashboard` – Participant dashboard (requires auth)
- `/admin` – Admin dashboard (requires admin role)
- API:
  - `POST /api/punch` – record attendance
  - `POST /api/redeem` – create redemption request

## Notes

- Punch-in is allowed only during event time window (SGT) based on the `events` table.
- After the 5th punch, a redemption request is auto-created, the counter resets to 0, and a notification row is created.
- You can add geofencing or QR flow later in `app/api/punch/route.ts`.
