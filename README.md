# mtgmeal-backend
MtgMeal — A Capstone Thesis Project built with the MERN stack. An online ordering system for the MTG Meal Plan that enables customers to browse, order, and manage meal plans seamlessly through a web application.

Stack: Node + Express 5 + TypeScript, MongoDB (Mongoose), Agenda jobs, Resend, PayMongo, Cloudinary, Gemini, Puppeteer (PDF reports).

## Local setup

### 1. Prerequisites
- **Node.js 20.19+ or 22+** (`.nvmrc` says 18.18.2, which is outdated for the current dependencies)
- **MongoDB** — either a free MongoDB Atlas cluster, or a local install **configured as a replica set** (the app uses transactions, which a standalone mongod doesn't support). See below.
- Accounts/keys for: Resend, PayMongo (test mode), Google AI Studio (Gemini), Cloudinary

### Local MongoDB on Windows
1. Install (or use the MSI from mongodb.com/try/download/community, "Install as a Service" checked):
   ```powershell
   winget install MongoDB.Server
   winget install MongoDB.Shell
   winget install MongoDB.Compass.Full   # optional GUI
   ```
2. Enable a replica set: open **Notepad as Administrator**, edit
   `C:\Program Files\MongoDB\Server\<version>\bin\mongod.cfg`, and add at the end:
   ```yaml
   replication:
     replSetName: rs0
   ```
3. Restart the service in an **Administrator** PowerShell: `Restart-Service MongoDB`
4. Initialize the replica set once (normal terminal):
   ```bash
   mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})"
   ```
   Check with `mongosh --eval "rs.status().ok"` → `1`.
5. Use `MONGO_URL=mongodb://127.0.0.1:27017/mtgmeal?directConnection=true`

### 2. Install
```bash
npm install
```
(Puppeteer downloads Chromium during install — this can take a minute.)

### 3. Configure environment
```bash
cp .env.example .env.development
```
Fill in the values — `.env.example` explains where to get each one. Generate the three secrets with:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
All variables marked REQUIRED must be set or the server exits on startup.

### 4. Seed initial data (optional, run once)
```bash
npm run seed:items
npm run seed:meals
npm run seed:weekly
```

### 5. Run
```bash
npm run server        # dev server with auto-reload on http://localhost:3000
```
Health check: open http://localhost:3000/ → `{"status":"Good"}`. The Agenda dashboard is at http://localhost:3000/dash (development only).

Then set up the frontend (`mtgmeal-frontend`) and point its `VITE_API_URL` to `http://localhost:3000`.

## Scripts
| Script | What it does |
|---|---|
| `npm run server` | Dev server (ts-node-dev, `NODE_ENV=development`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled build (`NODE_ENV=production`) |
| `npm run seed:items` / `seed:meals` / `seed:weekly` | Seed the database |

## Deploying to Render
- **Build command:** `npm install --include=dev && npm run build`
  (`--include=dev` is required: with `NODE_ENV=production` npm skips devDependencies, but the build needs `typescript`/`tsc-alias` and `npm start` needs `cross-env`.)
- **Start command:** `npm start`
- **Health check path:** `/`
- **Node version:** taken from `.nvmrc` (22).
- **Environment:** add every variable from `.env.example` in the Render dashboard with `NODE_ENV=production`. Leave `PORT` unset. Set `APP_ORIGIN` to your Vercel URL (single URL, no trailing slash).
- **MongoDB Atlas:** Network Access must allow Render (`0.0.0.0/0`).
- **Puppeteer (PDF reports):** add `PUPPETEER_CACHE_DIR=/opt/render/project/src/.cache/puppeteer` so Chrome is downloaded inside the project folder during the build and is still there at runtime. The `postinstall` script downloads Chrome on every install if it is missing, because Render reuses `node_modules` and Puppeteer's own download is then skipped.
- **PayMongo:** register a webhook pointing to `https://<render-host>/api/payment/webhooks/paymongo` and put its signing secret in `PAYMONGO_WEBHOOK_SECRET_KEY`.
