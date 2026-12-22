# After Dark Studio

Two independent Vite, React and TypeScript applications. **Nocturne** is a fictional perfume house. **The Last Table** is a midnight restaurant with a five-course story, live reservations, downloadable tickets and a staff dashboard.

## Run locally

Use Node.js 22.12 or later. Open a terminal per app from this folder.

```sh
cd perfume
npm ci
npm run dev
```

```sh
cd restaurant
npm ci
npm run dev
```

Nocturne runs at [localhost:5173](http://localhost:5173). The Last Table runs at [localhost:5174](http://localhost:5174). Run `npm run build` and then `npm run preview` in either folder to serve its production build.

## Connect The Last Table to Supabase

1. Create a dedicated Supabase project. Run [restaurant/supabase/schema.sql](restaurant/supabase/schema.sql) once in its SQL editor or apply it as the initial migration. It seeds the 12 tables and enables Realtime for availability.
2. Disable public user sign-up in **Authentication → Sign In / Providers**. Leave email sign-in enabled. In **Authentication → Users**, create an email/password user with email confirmed.
3. Add the user’s ID to the admin roster with the Supabase SQL editor.

   ```sql
   insert into public.admins (user_id)
   values ('00000000-0000-0000-0000-000000000000');
   ```

   Replace the example UUID with the actual staff user ID. The staff member signs in at `/admin`. Public visitors reserve without accounts.

4. Copy [restaurant/.env.example](restaurant/.env.example) to `restaurant/.env.local` and set the following values from the project's Connect dialog. Use a publishable key or the legacy public anon key.

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_SUPABASE_KEY
   ```

   Restart local Vite or rebuild after changing either value. Keep account passwords, database credentials, and service-role keys out of the frontend and Git.

The date is the service night in UTC. The `00:30` and `01:30` sittings occur on the following calendar day. The database prevents simultaneous bookings for the same table, service night, and sitting. Ticket links work for anyone who has the full code. Treat them as private links.

## GitHub Pages

[Open After Dark Studio](https://mohamednavith.github.io/web-data-wrangler/) to reach both sites. [Nocturne](https://mohamednavith.github.io/web-data-wrangler/perfume/) and [The Last Table](https://mohamednavith.github.io/web-data-wrangler/restaurant/) are built separately and published together by the repository's GitHub Pages workflow.

The hosted restaurant uses hash URLs for [reservations](https://mohamednavith.github.io/web-data-wrangler/restaurant/#/reserve), tickets, and [staff sign-in](https://mohamednavith.github.io/web-data-wrangler/restaurant/#/admin) so direct links refresh on static hosting. Local and Vercel builds keep the regular routes.

The Pages workflow reads the repository variables `LAST_TABLE_SUPABASE_URL` and `LAST_TABLE_SUPABASE_PUBLISHABLE_KEY`. These supply the project's public browser credentials. The deployment artifact contains only the two compiled sites and their landing page.

## Deploy on Vercel

Import the repository into Vercel twice. For the `web-data-wrangler` repository, use **`after-dark-studio/perfume`** and **`after-dark-studio/restaurant`** as the respective Root Directories. If this folder becomes its own repository, use **`perfume`** and **`restaurant`**.

Use Vite's default install and build settings and the `dist` output. Set the two Supabase environment variables on the restaurant Vercel project. [restaurant/vercel.json](restaurant/vercel.json) handles direct visits to `/reserve`, `/ticket/:code`, and `/admin`.

## Verify booking

1. Open `/reserve` in two independent browser sessions. Select the same date, sitting, and table. Confirm from both sessions. Only one reservation can succeed. The other session refreshes availability and keeps the guest details.
2. Open the resulting ticket URL in a new session and download a PNG. Sign in at `/admin`, cancel the reservation, and check that the seat becomes available and its ticket expires.
3. Check that a signed-out client has no direct access to `bookings` and that an authenticated user outside `admins` cannot view or delete its rows.

See [CREDITS.md](CREDITS.md) for artwork and font sources.
