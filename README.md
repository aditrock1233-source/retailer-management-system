# Retailer Ledger

Personal app to track retailers, purchase orders, payments and remaining balances in rupees.
React + Vite front end, Supabase (Postgres + auth) back end. Spec: see the SRS (Phase 2 scope).

## What works today
- Sign in (email + password); each account sees only its own data (row-level security)
- Retailers with contact details, Call and WhatsApp buttons, search
- Orders (delivered / pending / cancelled) and payments, edit and delete
- Remaining payment per retailer, ledger with running balance
- Interactive charts per retailer (3 / 6 / 12 months / all time, tap a month to filter the ledger)
- Today view (entries, pending orders, undo last entry) and Monthly report
- Money stored as integer paise, shown in Indian format (₹12,34,567)
- Unit tests for the balance and monthly maths (`npm test`)

## 1. Set up Supabase (free tier is enough)
1. Create a project at https://supabase.com
2. SQL Editor > New query > paste `supabase/schema.sql` > Run
3. Project Settings > API: copy the **Project URL** and the **anon public key**
4. Authentication > Providers > Email: for personal use you can turn off "Confirm email"
5. After you have created your own account in the app, go to Authentication > Sign In / Providers and
   **turn off "Allow new users to sign up"** so nobody else can register

## 2. Run locally in VS Code
```bash
npm install
cp .env.example .env.local     # then paste your URL and anon key into .env.local
npm run dev                    # http://localhost:5173
npm test
```

## 3. Put it on GitHub
```bash
git init
git add .
git commit -m "Retailer Ledger v0.2"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/retailer-ledger.git
git push -u origin main
```
`.env.local` is git-ignored, so your keys are not pushed.

## 4. Deploy (Vercel shown; Netlify or Cloudflare Pages work the same way)
1. Import the GitHub repo in Vercel; framework preset = Vite
2. Build command `npm run build`, output directory `dist`
3. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
4. Deploy. Every push to `main` redeploys automatically; other branches get preview URLs.
5. In Supabase > Authentication > URL Configuration, set the Site URL to your deployed address.

The anon key is safe to expose in a front-end app because row-level security restricts every query to the signed-in user.

## Project layout
```
supabase/schema.sql      tables + security policies
src/lib/calc.js          balance and monthly maths (tested)
src/lib/money.js         paise <-> rupees, Indian formatting
src/ledger.jsx           loads and saves data via Supabase
src/pages/               Home, Retailer, Today, Monthly, Login
src/components/          forms, modal, charts
```

## Next (from the SRS)
CSV/JSON export and import, PDF statements, ageing of dues, archive retailers,
installable PWA, average days to pay, product line items, reminders.
