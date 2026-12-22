# CERIA: Health Screening for Village Health Workers

**CERIA** (*Cek kEsehatan Remaja dan lansIA*, "health checks for teens and the elderly") replaces paper screening forms at community health posts (*posyandu*) in Karanganom, Klaten, Indonesia. I built it during my KKN-PPM UGM community service in 2026.

The users are volunteer health workers aged 40 to 65 with little IT experience, so the app is designed for them: big buttons, a three-step form, works on a phone, and costs Rp 0 to run.

## The problem

Each posyandu recorded screening results (weight, height, waist, blood pressure, blood sugar, cholesterol) on paper. Results were hard to total, history per resident was lost between visits, and the health center (*puskesmas*) received recaps late.

## What CERIA does

| Feature | Details |
|---|---|
| **3-step screening form** | Identity → measurements → automatic health classification and save |
| **Automatic classification** | Blood pressure, blood sugar, cholesterol and BMI mapped to health categories, so volunteers don't have to memorize thresholds |
| **Resident list & history** | Search, filter by age, status or date; full screening history per resident |
| **Recap dashboard** | Age distribution, health status, monthly trends for the puskesmas |
| **CSV import** | Bulk-load past paper records, with row-by-row validation and error messages |
| **Multi-posyandu** | Five posyandu share one app; each volunteer edits only their own posyandu's data |
| **Recycle bin & activity log** | Deleted records can be restored; every change is logged |

## How it's built

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS v4
- **Backend:** Supabase (PostgreSQL, Auth, **Row Level Security**)
- **Database:** 12 versioned SQL migrations, with access rules enforced in the database, not only in the UI
- **Tests:** Vitest unit tests for classification, validation, CSV parsing, formatting and the activity log
- **Hosting:** Vercel free tier

## Documentation I wrote

Product requirements ([PRD](docs/PRD-CERIA.md)), technical design ([TRD](docs/TRD-CERIA.md)), [implementation plan](docs/IMPLEMENTATION-PLAN.md), [deployment guide](docs/DEPLOYMENT-GUIDE.md), user guides for volunteers and the posyandu head (in Indonesian), and a [handover checklist](docs/CHECKLIST-SERAH-TERIMA.md) so the village can keep running it after the program ended.

## Run locally

```bash
cp .env.example .env.local     # add your own Supabase project URL and keys
npm install
npm run dev                    # http://localhost:3000
npm test
```

Apply the SQL files in `supabase/migrations/` to your Supabase project in order. Sample files in `public/dummy-*.csv` contain **made-up** residents for testing the import.

## Privacy

This public repository contains no real resident data. Real screening records live only in the production database, protected by authentication and row-level security.

---
Built by [Muhammad Yusuf Ramadhan](https://github.com/Ramo2theSky) for KKN-PPM UGM Swarya Karanganom 2026.
