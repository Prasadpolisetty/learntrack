# Deploy LearnTrack accounts and progress sync

LearnTrack accounts are handled by the small Express API in `api/`, which you own and deploy separately from the GitHub Pages website. Passwords are hashed with bcrypt; session tokens are short-lived; progress is stored in PostgreSQL and scoped to the signed-in account. The API creates its tables automatically on first start.

## Deploy the API on Render

1. Create a PostgreSQL database in the Render Dashboard. Keep it in the same region as the API service.
2. Create a **Web Service** from the LearnTrack GitHub repository.
3. Set **Root Directory** to `api`, **Build Command** to `npm install`, and **Start Command** to `npm start`.
4. Add these environment variables to the Render service:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | The database's **Internal Database URL** from Render |
| `JWT_SECRET` | A randomly generated secret with at least 32 characters |
| `CLIENT_ORIGIN` | `https://prasadpolisetty.github.io` |

5. Deploy the service. Confirm that `https://YOUR-SERVICE.onrender.com/api/health` returns JSON containing `"ok":true`.

Render services in the same region can connect to Postgres through its internal URL. The API listens on Render's assigned `PORT`. See Render's [Express deployment guide](https://render.com/docs/deploy-node-express-app) and [Postgres connection guide](https://render.com/docs/postgresql-creating-connecting).

## Connect the LearnTrack website

In GitHub, open **Prasadpolisetty/learntrack → Settings → Secrets and variables → Actions → Variables**. Add:

| Name | Value |
| --- | --- |
| `VITE_LEARNTRACK_API_URL` | Your API base URL, for example `https://your-service.onrender.com` (no trailing slash) |

Then run **Actions → Deploy LearnTrack → Run workflow**. Once the Pages deployment completes, use **Set up login** / **Log in** in the site header to create a LearnTrack account or sign in.

The website sends account requests only to the API URL configured above. If it is not configured, lessons and progress still work locally and the login dialog links back to this guide.

## Local API development

From the repository's `api/` directory, install dependencies with `npm install`, set `DATABASE_URL`, `JWT_SECRET`, and `CLIENT_ORIGIN=http://localhost:5173`, then run `npm start`. Run the frontend with `npm run dev` and set `VITE_LEARNTRACK_API_URL` in its local Vite environment.

## Account notes

- The API stores password hashes, not raw passwords, and limits repeated login or registration attempts.
- The browser keeps its short-lived session token in session storage. Closing that browser tab signs the learner out.
- Password reset, email verification, and social sign-in are not included yet.
- Export and Import remain available as a portable progress backup.
