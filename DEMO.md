# SkillGraph — Demo walkthrough

This guide is for **live demos and first-time tryouts**. It uses a **separate fictional account** so your real accounts and SQLite progress stay untouched.

## Before you start

| Item | Value |
|------|--------|
| **UI** | `http://localhost:5174` |
| **API health** | `http://localhost:3001/api/health` |
| **Demo account (create new — do not reuse your personal login)** | See [Demo account](#demo-account) below |

**Important:** SkillGraph stores data in `server/data/` (default: `skillgraph.db`). Register the demo email only as a **new** user. Do **not** use “Reset workspace” on your main account, and do **not** delete the database file if others already use this machine.

---

## 1. Start the API (port 3001)

**Windows Command Prompt (CMD) — Terminal 1:**

```cmd
E:
cd E:\Projects\skillgraph\server
set CORS_ORIGIN=http://localhost:5174
set PORT=3001
npm.cmd run dev
```

Wait until you see: `SkillGraph API listening on http://localhost:3001`

Quick check: open `http://localhost:3001/api/health` in a browser — you should get a JSON OK response.

---

## 2. Start the client (port 5174)

**Windows Command Prompt (CMD) — Terminal 2:**

```cmd
E:
cd E:\Projects\skillgraph\client
npm.cmd run dev -- --port 5174 --strictPort
```

Open **`http://localhost:5174`** in your browser. The client proxies `/api` to port 3001 in dev, so you usually do **not** need `VITE_API_URL` for this setup.

---

## Demo account

Use these credentials **only** for this walkthrough. **Register** them (do not change passwords on existing users).

| Field | Fictional demo value |
|--------|----------------------|
| Display name | Jordan Demo |
| Email | `jordan.demo@skillgraph.walkthrough` |
| Password | `SkillGraphDemo1` |

1. Go to **Create account** (`http://localhost:5174/register`).
2. Enter the table above and submit.
3. You land on the dashboard as a signed-in user; progress saves to **your account workspace** in SQLite, not someone else’s.

To exit the demo without affecting your main account: **Sign out** (header), then sign in with your usual email.

### Give the demo profile fictional details

The account display name and the editable profile name are separate. Registration imports existing guest/browser progress, including its profile, so **Welcome back** may initially show the old guest profile name.

While the header email is `jordan.demo@skillgraph.walkthrough`:

1. Open **My Profile** and click **Edit profile**.
2. Set **Full name** to **Jordan Demo** and **Email** to `jordan.demo@skillgraph.walkthrough`.
3. Use fictional details, such as **Example City** for location and **Fictional profile for the SkillGraph demo.** for the bio. Clear personal LinkedIn and GitHub links.
4. Click **Save profile**. The welcome name should now show **Jordan Demo**.

Use the demo account for the remaining walkthrough steps.

---

## 3. Sign in (and why it matters)

**Path:** `/login` or header **Sign in**

- **Guest mode** works without an account (anonymous workspace).
- **Sign in** loads **your** saved profile, skills, roadmap tasks, projects, and certificates.
- If you already registered **Jordan Demo**, use the demo email and password on `/login`.

After signing in, check the **email at the top-right** to identify the active account. The welcome name comes from the editable profile. Sign-in restores the saved account workspace without importing guest details, and other open tabs reload when the account changes.

**Talking point:** Logout reloads a guest workspace so switching users does not copy another person’s cached data into the next login.

---

## 4. Skills & résumé import

**Path:** **Skills Assessment** (`/skills`) → link to **Résumé Import** (`/resume-import`)

### Skills (manual)

1. Open **Skills Assessment**.
2. Choose a **target career** (e.g. Full-Stack Developer).
3. Toggle a few skills you “already have.”

### Résumé import (PDF or TXT)

1. Open **Résumé Import**.
2. Upload a file:
   - Sample text: `E:\Projects\skillgraph\samples\sample-resume.txt`
   - Or sample PDF: `E:\Projects\skillgraph\samples\sample-resume.pdf`
3. Text is extracted **in the browser**; suggestions are **rule-based** (catalog keywords), not AI.
4. Review suggestions, tick the ones you want, then **Confirm selected skills**.

**Talking point:** Nothing is auto-saved until you confirm. Skills feed gap analysis and the roadmap.

---

## 5. Gap analysis

**Path:** **Gap Analysis** (`/gap-analysis`)

1. With a target career and some skills selected, open **Gap Analysis**.
2. Show **coverage %**, **matched** vs **missing** skills.
3. Optional: edit the **career checklist** (toggle required skills) or **Reset checklist to defaults**.

**Talking point:** Checklists are example templates; your edits are your data. Example careers are labelled in the UI.

---

## 6. Roadmap

**Path:** **Roadmap** (`/roadmap`)

1. Open **Roadmap** for the same target career.
2. **Mark tasks complete** as you talk through learning steps.
3. Note rule-based ordering (tasks that cover more missing skills tend to appear earlier).

Progress syncs to the account when signed in (watch sync status under **Settings**).

---

## 7. Projects (example briefs + your tracking)

**Path:** **Recommended Projects** (`/projects`)

1. Each card is an **example brief** (badge on the card).
2. Under **Your tracking**, set status, notes, optional GitHub and demo URLs.
3. Changes save per account in SQLite.

**Talking point:** Brief text is curated example content; status and links are the demo user’s real tracking data.

---

## 8. Certificates

**Path:** **Certificates** (`/certificates`)

### Your certificates (top section)

1. Click **Add certificate**.
2. Fill **name**, **issuer**, **issue date**, optional **credential link**.
3. Save, then **edit** or **delete** to show CRUD.

### Example certificates (bottom section)

- Cards are labelled **Example** — practice “marked earned” only; they are not verified credentials.
- Personal entries stay in the top section and in backups.

---

## 9. Backups (export & import)

**Path:** **Settings** (`/settings`) → **Sync & storage**

### Export

1. Click **Export JSON**.
2. You get a versioned file (`skillgraph-export.json`) with profile, skills, tasks, **personal certificates**, and **project progress**.

### Import (safe replace)

1. Click **Import JSON & sync**.
2. Choose a file — the app **validates** before anything changes.
3. Read the **confirmation** dialog (counts of certs, projects, tasks).
4. Confirm to replace the **current signed-in workspace** with the backup.

If validation or sync fails, **existing data is kept** and an error message is shown.

**Demo tip:** Export before import when experimenting on the **Jordan Demo** account only.

---

## 10. Quick demo script (5–8 minutes)

| Step | Page | What to show |
|------|------|----------------|
| 1 | Register / Login | Fictional **Jordan Demo** account |
| 2 | Skills + Résumé | Career + sample résumé file + confirm skills |
| 3 | Gap Analysis | Coverage and missing skills |
| 4 | Roadmap | Complete one task |
| 5 | Projects | Set one project to In progress + note |
| 6 | Certificates | Add one personal certificate |
| 7 | Settings | Export JSON (optional: import on a throwaway copy) |

---

## Troubleshooting

| Issue | Fix |
|--------|-----|
| UI cannot reach API | Ensure API on **3001**, `CORS_ORIGIN=http://localhost:5174`, client on **5174** |
| CORS error in browser console | Restart API after setting `CORS_ORIGIN` |
| Wrong user’s data after switch | Sign out, then sign in; do not import another user’s JSON while signed in as someone else |
| Missing client dependencies | In `client/`, run `npm.cmd install --cache E:\Projects\skillgraph\.npm-cache` |

---

## Preserving existing data

- Use the **Jordan Demo** email only via **new registration**, or a dedicated test DB:

```cmd
set SKILLGRAPH_DB_PATH=E:\Projects\skillgraph\server\data\skillgraph-demo.db
```

(start API in Terminal 1 with that variable set **before** `npm run dev`)

Your default `skillgraph.db` and all current accounts remain on disk; this guide does not modify them.
