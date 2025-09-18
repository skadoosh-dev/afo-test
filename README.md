Advani Family Office – Next.js 15 + PostgreSQL
================================================

**Primary Developer:** [skadoosh-dev](https://github.com/skadoosh-dev) (tushartapadia@gmail.com)

Getting Started
---------------

1) Set up your PostgreSQL database and configure connection.

Create `.env.local` with:

```
DATABASE_URL=postgresql://username:password@localhost:5432/database_name
```

2) Initialize database schema

Run the SQL in `supabase/schema.sql` in your PostgreSQL database.

3) Run locally

```
npm install
npm run dev
```

Project Structure
-----------------

- `app/(dashboard)` – Sidebar layout and dashboard page
- `lib/db.ts` – PostgreSQL database connection helper
- `supabase/schema.sql` – Database schema and seed data

Deploy to Vercel
----------------

1) Push this directory to a Git repo
2) Import to Vercel
3) Set env var `DATABASE_URL` with your PostgreSQL connection string
4) Deploy
# afo-test
