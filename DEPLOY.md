# Putting Webbora online

The company site is at `/` and the dashboard is at `/dashboard`. The dashboard needs a MongoDB database. Hosting is Vercel (the Cloudflare target cannot run the MongoDB driver).

## 1. Database
1. Create a free cluster at mongodb.com/atlas.
2. Database Access: add a user with a strong password.
3. Network Access: allow `0.0.0.0/0` (Vercel's addresses change).
4. Connect, Drivers: copy the `mongodb+srv://...` string and put your password in it.

## 2. Code
Push this folder to a GitHub repository you own.

## 3. Vercel
1. vercel.com, Add New, Project, import the repository.
2. Framework preset: Other. Leave the build command as `npm run build`.
3. Environment variables (all environments):
   - `NITRO_PRESET` = `vercel`
   - `MONGODB_URI` = your connection string
   - `MONGODB_DB` = `studio`
   - For phone/desktop push notifications (optional): run `npx web-push generate-vapid-keys` once, then set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (for example `mailto:you@yourdomain`). Without them the Notifications switch on the Security page says it is not set up and in-app alerts still work. Keep the private key secret.
4. Deploy.

A build with `NITRO_PRESET=vercel` was run and succeeds here, but it has not been deployed from this workspace.

## 4. First sign-in
Open `/dashboard/login`. The first account created becomes the owner. Create everyone else from Members; clients are invited from their client page (People and sign-in, Invite client) and sign in at the same address.

## 5. Afterwards
- Add your own domain under Vercel, Settings, Domains.
- Turn on two-step sign-in for the owner under Security.
- Back up the database: Atlas has scheduled backups on paid tiers; on the free tier run `mongodump --uri "$MONGODB_URI" --db studio` regularly and keep the files somewhere safe.
