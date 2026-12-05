# SkillGraph

Career development platform: React client, Node.js API, SQLite, and accounts with session cookies.

## Stack

| Layer | Tech |
|-------|------|
| Client | React 19, TypeScript, Vite, Tailwind CSS v4, pdfjs (résumé import) |
| Server | Node.js 22.13+, Express, TypeScript, `node:sqlite` |
| Shared | `shared/curriculum/` — careers, tasks, resources, roadmap rules, validation |
| Auth | scrypt passwords, HTTP-only session cookies |

## Features

- Nine app pages + **Résumé import** (PDF/TXT, local text extraction, rule-based skill suggestions)
- **Seven careers** with editable checklists
- **Expanded curated roadmaps** — every default checklist skill has learning tasks and resources
- **Rule-based prioritization** — roadmaps and resource lists favor missing skills (not AI)
- **Project tracking** — Not started / In progress / Completed, notes, optional GitHub & demo links (SQLite per account)
- **Personal certificates** — add, edit, and delete your own certs (name, issuer, issue date, optional link); example certs stay clearly labelled
- **JSON backup import** — Settings validates exports (including personal certificates & project progress), asks for confirmation, and keeps existing data if validation or sync fails
- Gap analysis, curated project briefs, certificates, charts
- Guest workspace or **register / sign in** — progress in SQLite per account
- Browser `localStorage` cache + API sync (existing `completedTaskIds` preserved)
- **Account switching** — sign-in loads the saved account workspace without importing guest data. Browser caches are scoped to their owner; only a newer cache explicitly owned by the same account can restore offline edits. Other tabs reload when the account changes, and the API rejects saves from tabs displaying a different account.

**Not included:** AI recommendations, automated CV scoring beyond keyword rules.

## Project layout

```
skillgraph/
├── client/
├── server/
├── shared/curriculum/   # Single source for tasks, resources, checklists
│   ├── learningTasks.ts
│   ├── resources.ts
│   ├── careers.ts
│   ├── roadmap.ts
│   └── validate.ts
└── README.md
```

## Clone the project

```cmd
git clone https://github.com/KidistZewdu/skillgraph.git
cd skillgraph
```

The Windows examples below use `E:\Projects\skillgraph`. If you clone elsewhere, substitute your clone path. The client and server have separate dependency installs and terminals.

## Windows CMD — development

**Terminal 1 — API**

```cmd
E:
cd E:\Projects\skillgraph\server
set PORT=3001
set CORS_ORIGIN=http://localhost:5174
npm.cmd install
npm.cmd run dev
```

**Terminal 2 — Client**

```cmd
E:
cd E:\Projects\skillgraph\client
npm.cmd install
npm.cmd run dev -- --port 5174 --strictPort
```

- UI: `http://localhost:5174`
- API: `http://localhost:3001/api/health`
- Register: `http://localhost:5174/register` (merges guest + browser data)

Optional:

```cmd
set CORS_ORIGIN=http://localhost:5174
set SKILLGRAPH_DB_PATH=E:\Projects\skillgraph\server\data\skillgraph.db
```

## Tests

```cmd
E:
cd E:\Projects\skillgraph\server
npm test
```

```cmd
E:
cd E:\Projects\skillgraph\client
npm test
```

Server suite includes **JSON backup validation** (`tests/stateBackup.test.ts`), **account switching**, **personal certificates** (`tests/personalCertificates.test.ts`), curriculum coverage, roadmap prioritization, project tracking save & account isolation, auth, merge, résumé limits, skill matcher. Server database tests use in-memory SQLite.

Client cache-rule tests live in `client/tests/accountSession.test.ts`. The client test command type-checks them with `tsconfig.tests.json`, then uses Node.js's built-in test runner with isolated in-memory browser storage. This avoids the native Rollup module blocked by Windows Application Control on this computer. The tests do not read or change your saved account data.

**Manual account-switch check:** use an isolated DB (`set SKILLGRAPH_DB_PATH=E:\Projects\skillgraph\server\data\skillgraph-test.db`), register two throwaway accounts, personalize each, sign out of A, sign into B — B must not show A’s profile, skills, tasks, or project notes.

## Production build

```cmd
E:
cd E:\Projects\skillgraph\server
npm run build
set NODE_ENV=production
set PORT=3001
set CORS_ORIGIN=http://localhost:4173
npm start
```

```cmd
E:
cd E:\Projects\skillgraph\client
npm run build
npm run preview
```

Split deploy: `set VITE_API_URL=http://localhost:3001` before `npm run build`.

## Curriculum rules

- Default checklists live in `shared/curriculum/careers.ts`
- Each career has **≥1 learning task** per checklist skill in `learningTasks.ts`
- Each career has **≥1 resource** per checklist skill in `resources.ts`
- `generateRoadmap()` sorts incomplete tasks by count of **missing** related skills
- Résumé skill suggestions use **rule-based** phrase matching only

## API (summary)

Account state reads can send `X-SkillGraph-User-Id` to verify the active session. Writes to `/api/v1/auth/me/state` and `/api/v1/auth/me/migrate` require that header to match the signed-in user. Missing context returns 428; a changed account returns 409 without writing data. Guest progress migrates during new registration, not when signing into an existing account.

| Method | Path |
|--------|------|
| GET | `/api/health` |
| POST | `/api/v1/auth/register` · `/login` · `/logout` |
| GET / PUT | `/api/v1/auth/me/state` |
| GET / PUT / POST | `/api/v1/workspaces/:clientId/*` (guest) |
