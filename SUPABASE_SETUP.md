# Enable LearnTrack accounts and synced progress

LearnTrack uses Supabase Auth for email/password accounts and a private row in Supabase for each user's progress. You can finish the setup without sharing project keys in chat.

## 1. Create a Supabase project

Create a project at [supabase.com/dashboard](https://supabase.com/dashboard). Keep the project URL and a public **publishable** key (or legacy `anon` key) handy. Do not use a service-role or secret key in the website.

## 2. Create the progress table

In Supabase, open **SQL Editor**, create a query, paste the contents of [supabase/user_progress.sql](supabase/user_progress.sql), and run it. The table has row-level security so each signed-in account can only read and change its own progress.

## 3. Configure email sign-in

In **Authentication → URL Configuration**, set the Site URL to:

`https://prasadpolisetty.github.io/learntrack/`

Add the same URL under the allowed Redirect URLs. Email/password sign-up is enabled by default. New accounts may need to confirm their email before their first login.

## 4. Add the public project settings to GitHub

In the LearnTrack repository, open **Settings → Secrets and variables → Actions → Variables** and add these repository variables:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | The Project URL shown in Supabase project settings |
| `VITE_SUPABASE_ANON_KEY` | The public publishable key (or legacy `anon` key) |

These are frontend configuration values. Never put a Supabase service-role or secret key in a `VITE_*` variable.

## 5. Publish and sign in

Open **Actions → Deploy LearnTrack → Run workflow** and run it on `main`. After the deployment succeeds, open LearnTrack and choose **Log in** in the top right. Create an account or sign in.

On the first sign-in, LearnTrack merges checked tasks from this browser and your cloud account. Later changes sync automatically. Progress from different accounts is kept separate in this browser.

## If login or syncing does not work

- A missing project URL or key leaves the site in local-only mode and shows a link to this guide.
- Check that the SQL setup ran successfully and both repository variables are spelled exactly as shown.
- After changing either variable, run the Pages workflow again so Vite can embed the updated configuration in the published site.
- Supabase **Authentication → Logs** can show rejected sign-in attempts. The site continues to keep a local progress copy if a sync request fails.
