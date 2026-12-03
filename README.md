# Gadi Bajar (vehicles) + Kitab Bajar (books) — one platform, two Next.js apps

1. Supabase: create a project, run `supabase/schema.sql` in the SQL editor (PostGIS is enabled by the script).
2. Auth > Providers: enable Google and Facebook (one OAuth app per domain). Add each site URL under Auth > URL Configuration.
3. `cp apps/books/.env.example apps/books/.env.local` and `apps/vehicles/.env.example apps/vehicles/.env.local`, fill in the values.
4. `npm install` at the root, then `npm run dev:books` (port 3001) and `npm run dev:vehicles` (port 3002).
5. Without SPARROW_TOKEN the OTP code is printed in the server console (dev mode).
6. Deploy as two Vercel projects (root directory apps/books and apps/vehicles).
