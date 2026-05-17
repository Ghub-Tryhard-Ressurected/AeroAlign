# AeroAlign

## Problem
In large manufacturing companies, strategic planning processes often suffer from disconnects between high-level company objectives and individual employee execution. Traditional OKR tracking can be manual, disjointed, and lacks real-time risk forecasting, leading to misaligned efforts and delayed corrective actions.

## Solution
AeroAlign is a comprehensive Objective Engine and Performance Dashboard that bridges the gap between organizational strategy and individual goals. It provides real-time trajectory forecasting, dependency mapping, and an immutable audit trail, ensuring every team member is aligned and accountable.

## Features
- **Hierarchical Goal Management**: Employees set OKRs that align with organizational targets.
- **Risk Forecasting Engine**: Real-time evaluation of goal trajectories (Green, Yellow, Red) based on time elapsed vs. progress.
- **Manager Dashboard**: Actionable insights for team leaders, highlighting at-risk employees and dependencies.
- **Dependency Graph**: Visual mapping of cross-functional goal blockers and dependencies.
- **Immutable Audit Trail**: Administrative tracking of critical goal modifications for compliance.

## Tech Stack
- **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide React
- **Backend/Database**: Supabase (PostgreSQL), Supabase Auth
- **Visualizations**: React Flow, Dagre
- **Deployment**: Vercel

## Project Structure
```text
src/
├── app/
│   ├── (auth)/         # Login flows
│   ├── admin/          # Admin audit & org hierarchy
│   ├── employee/       # Employee goal setting & dashboard
│   ├── manager/        # Manager risk overview & check-ins
│   ├── api/            # Route handlers
├── components/         # Reusable UI components
├── lib/                # Utilities and Supabase clients
```

## Local Setup
1. Clone the repository.
2. Run `npm install` to install dependencies.
3. Configure your environment variables (see `.env.example`).
4. Apply Supabase migrations: `supabase migration up`.
5. Start the development server: `npm run dev`.

## Environment Variables
Refer to `.env.example` and set up your `.env.local` with the appropriate Supabase credentials:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## Deployment
This project is designed for seamless deployment on Vercel. See `DEPLOYMENT.md` for a detailed step-by-step guide.

## Demo Credentials
*To be provided during the presentation.*

## Screenshots
*[Placeholders for final screenshots]*

## Future Scope
- Integration with third-party HRIS systems.
- AI-driven OKR generation suggestions.
- Advanced sentiment analysis on manager check-ins.
