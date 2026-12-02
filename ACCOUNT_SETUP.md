# LearnTrack local accounts

LearnTrack has its own email and password accounts. The API stores bcrypt password hashes and progress in MySQL on this computer. It does not use Supabase or a third-party sign-in provider. The API listens on `127.0.0.1`; account login and cross-device sync are available only while using the local app on this computer.

## 1. Start MySQL

Start the local MySQL service, then create the LearnTrack database and app account once in MySQL Workbench:

```sql
CREATE DATABASE IF NOT EXISTS learntrack
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'learntrack_app'@'127.0.0.1'
  IDENTIFIED BY 'choose-a-long-unique-password';

GRANT SELECT, INSERT, UPDATE, CREATE, REFERENCES
  ON learntrack.* TO 'learntrack_app'@'127.0.0.1';
```

## 2. Configure and run the API

Open a terminal in `D:\LearnTrack\app\api`:

```powershell
Copy-Item .env.example .env
npm install
```

Set `MYSQL_PASSWORD` to the password chosen above and set `JWT_SECRET` to a random secret of at least 32 characters in `api/.env`. Keep that file private; it is ignored by Git.

Run the API and leave the terminal open:

```powershell
npm start
```

The API binds to `127.0.0.1:10000`. The first start creates its account and progress tables.

## 3. Run the app locally

Open a second terminal in `D:\LearnTrack\app`:

```powershell
npm install
npm run dev
```

Open the local address printed by Vite, normally `http://127.0.0.1:3000/`. The Vite development server forwards `/api` requests to the local API. Use **Log in** to create a LearnTrack account or sign in.

The GitHub Pages copy remains available for the course and keeps progress in that browser. Its account form explains that account login is available in the local app. To log in, use the local address above while MySQL and the API are running.

## Data and availability

- Account records and synced progress are stored in the local `learntrack` MySQL database.
- The local app and API work only while this computer is on and the services are running.
- Accounts do not sync to other devices while the API is private on this computer.
- Use LearnTrack's export/import controls to move progress backups manually.
- Back up the `learntrack` database regularly.
