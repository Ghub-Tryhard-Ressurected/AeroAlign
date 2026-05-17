# AeroAlign Deployment Guide

This guide outlines the steps required to deploy AeroAlign to production via Vercel.

## 1. Push to GitHub
Ensure all local changes are committed and pushed to your remote GitHub repository.
```bash
git add .
git commit -m "chore: prepare for production deployment"
git push origin main
```

## 2. Import into Vercel
1. Log in to [Vercel](https://vercel.com).
2. Click **Add New...** -> **Project**.
3. Select your GitHub repository for AeroAlign.
4. Leave the Framework Preset as **Next.js**.

## 3. Add Environment Variables
In the Vercel deployment configuration step, expand the **Environment Variables** section and add your production Supabase credentials (found in your Supabase project settings):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (Required for admin operations/bypassing RLS where applicable)

## 4. Deploy
Click the **Deploy** button. Vercel will automatically build the Next.js application. The build step executes `npm run build`.

## 5. Verify Login
Once the deployment finishes, click **Continue to Dashboard** and visit your production URL.
1. Attempt to log in with a test Employee account.
2. Attempt to log in with a test Manager account.
3. Verify that Supabase Auth correctly handles the session cookies in the production environment.

## 6. Verify Dashboards
- Navigate to the **Employee Dashboard** and verify that goal creation works.
- Navigate to the **Manager Dashboard** and verify that the Risk Overview and Dependency Graph load correctly without hydration errors.
- Navigate to the **Admin Dashboard** and verify the Audit Trail and Org Hierarchy.

## Important Note regarding Supabase
Ensure that your production Supabase instance is properly configured:
- Your Vercel production URL must be added to the **Redirect URLs** in your Supabase Authentication settings.
- Ensure the production database is seeded with necessary baseline data (users, cycles) or that your migrations have been applied.
