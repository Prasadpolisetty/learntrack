# LearnTrack accounts with your local MySQL

The website can use MySQL on your computer without Supabase. A small LearnTrack API runs beside MySQL and keeps the database private on `127.0.0.1`. To sync from the public GitHub Pages site across the internet, expose **only the API** through a stable HTTPS tunnel. Keep your computer, MySQL, API, and tunnel running while you want remote sync to work. Other devices do not need access to MySQL or to Tailscale.

## 1. Create a dedicated local MySQL database and user

In MySQL Workbench or the MySQL command line, run these statements. Replace the example password with a long, unique password you keep private.

```sql
CREATE DATABASE learntrack
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'learntrack_app'@'127.0.0.1'
  IDENTIFIED BY 'replace-with-a-long-unique-password';

GRANT SELECT, INSERT, UPDATE, CREATE
  ON learntrack.*
  TO 'learntrack_app'@'127.0.0.1';
```

The API creates the two tables when it first starts. It stores password hashes and account progress; it never stores raw passwords.

## 2. Start the API on your computer

From a local checkout of the LearnTrack repository:

```powershell
cd api
Copy-Item .env.example .env
npm install
```

Edit `api/.env` with the password you set above and a new random JWT secret of at least 32 characters. Keep `.env` private; it is ignored by Git.

Start the API:

```powershell
npm start
```

Leave it running. It listens only on `127.0.0.1:10000`. Check it locally at `http://127.0.0.1:10000/api/health`.

## 3. Give the API a stable HTTPS address

GitHub Pages is a public website, so remote browsers need an internet-reachable address for the API. One option is [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel):

1. Install Tailscale on the computer running MySQL and sign in.
2. Enable MagicDNS, HTTPS certificates, and Funnel for your tailnet.
3. With the API still running, open another terminal and run:

   ```powershell
   tailscale funnel 10000
   ```

4. Copy the HTTPS URL it prints, such as `https://your-computer.your-tailnet.ts.net`.

Funnel exposes the API to the public internet; app routes still require a LearnTrack account. Keep MySQL bound to localhost and do not expose port 3306. Anyone with the Funnel URL can reach the API's public registration and login endpoints. Tailscale's [Funnel guide](https://tailscale.com/docs/use-cases/application-testing/share-local-dev-server-with-internet) explains its access and availability behavior.

## 4. Connect the live website to the API

In GitHub, open **Prasadpolisetty/learntrack → Settings → Secrets and variables → Actions → Variables**. Add:

| Name | Value |
| --- | --- |
| `VITE_LEARNTRACK_API_URL` | The HTTPS Funnel URL from step 3, without a trailing slash |

Then run **Actions → Deploy LearnTrack → Run workflow**. After deployment, use **Log in** on the site to create a LearnTrack account or sign in.

## Availability and recovery

- Internet sync works only while your computer is awake, online, and running MySQL, the API, and the tunnel.
- Your account data stays in local MySQL. Back up the `learntrack` database regularly; the API does not create cloud backups.
- If the tunnel URL changes, update the GitHub Actions variable and redeploy the website.
- Closing the browser tab signs that browser out. The app keeps a separate local progress copy and can export/import a JSON backup.
