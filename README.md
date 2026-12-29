# RenshuVerse

RenshuVerse is a React (Vite) frontend with a FastAPI Python backend.

## Prerequisites

Install these before setup:

- [Python 3.10 or newer](https://www.python.org/downloads/)
  - On Windows, select **Add Python to PATH** during installation.
- [Node.js LTS](https://nodejs.org/) (includes npm)
  - Node.js 20.19 or newer, or 22.12 or newer
  - npm 9 or newer
- [Git](https://git-scm.com/download/win)

Verify the installations in Command Prompt or PowerShell:

```bat
python --version
node --version
npm --version
git --version
```

## First-time setup

Clone the project, open Command Prompt or PowerShell in the project folder, and run:

Command:
.\setup.bat

This creates `backend\venv`, installs the Python packages from
`backend\requirements.txt`, and installs the exact frontend dependencies from
`frontend\package-lock.json`.

Do not commit `backend\venv`, `frontend\node_modules`, or environment files.

## Start the app

From the project root:

Command: 
.\start.bat

This opens separate terminal windows for the frontend and backend:

- Frontend: http://localhost:5173
- Backend: http://127.0.0.1:8000
- Interactive API documentation: http://127.0.0.1:8000/docs

To stop both servers, close the two terminal windows.

## Start the servers manually

Backend:

```bat
backend\venv\Scripts\activate.bat
cd backend
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Frontend (in a second terminal):

```bat
cd frontend
npm run dev
```

## Common commands

Frontend:

```bat
cd frontend
npm run dev
npm run build
npm run lint
npm ci
```

Backend:

```bat
backend\venv\Scripts\activate.bat
python -m pip install -r backend\requirements.txt
python -m pip freeze
```

## Supabase authentication

The frontend includes email/password sign-up and login using Supabase Auth.
Local configuration is in `frontend\.env.local`, which is ignored by Git.

### Manually create `frontend\.env.local`

`frontend\.env.local` is not included when you clone the repository because
`*.local` is ignored by Git. Create it manually in the `frontend` folder:

1. Open the `frontend` folder in File Explorer.
2. Create a new file named `.env.local`.
3. Add the shared Supabase public project settings:

```env
VITE_SUPABASE_URL=https://aibdbneeqhiinhhhhxvs.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SHARED_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Replace `YOUR_SHARED_PUBLIC_ANON_OR_PUBLISHABLE_KEY` with the public
anon/publishable key supplied by the project owner. This is the key shown in
Supabase under **Project Settings → API**, not the `service_role` key.

If the key has changed, ask the project owner for the current public
anon/publishable key rather than using a key from another Supabase project.

After creating or changing `.env.local`, stop and restart the Vite server:

```bat
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:5173`.

Run these files in the Supabase SQL Editor, in order:

1. `supabase\profiles.sql` creates `profiles`, defaults new accounts to the
   `user` role, and installs the role-check helper and RLS policies.
2. Replace `admin@example.com` with the exact email of a trusted existing
   account in the promotion statement at the end of `profiles.sql`, then run
   that statement to promote the account to `admin`. Do not let users choose
   their own role during sign-up.
3. `supabase\shared_library.sql` creates the shared study-materials table and
   lets authenticated users read it while restricting writes to admins.
4. `supabase\library.sql` creates the per-user library table.

The frontend looks up `profiles.role` after sign-in. Admins are sent to
`/admin`; users go to `/`. This is a client-side route guard because the
frontend is a Vite SPA, not a server-rendered app with middleware. Supabase
RLS remains the security boundary and rejects unauthorized direct database
writes regardless of the route.

Quick verification:

1. Sign in as the promoted admin, add a material in **Admin Library**, and
   confirm it appears in the shared library.
2. Sign in as a normal account and confirm the material appears in **Library**.
3. As the normal account, open `/admin` and confirm it returns to the user
   dashboard. Also try inserting, updating, or deleting a
   `shared_study_materials` row directly through the Supabase client. The
   insert should return an RLS error; updates and deletes should affect zero
   rows. Verify the row remains unchanged.

In Supabase Authentication settings, configure the local redirect URL
`http://localhost:5173` and disable email confirmation if you do not want
users to confirm their email before signing in.

Only the public Supabase URL and public anon/publishable key belong in the
frontend. Never place the `service_role` key in `frontend\.env.local` or any
browser application.

## AI practice questions (GroqCloud)

The Mock Generator creates JLPT N5/N4 vocabulary, kanji, or grammar questions
using GroqCloud. The backend verifies the signed-in user's Supabase session
before calling Groq.

1. Copy `backend\.env.example` to `backend\.env`.
2. Set `GROQ_API_KEY` to a newly generated GroqCloud key. Do not use a key that
   has been shared in chat, committed, or otherwise exposed; revoke exposed keys.
3. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the same Supabase project URL
   and public anon/publishable key used by the frontend. Never use the
   `service_role` key.
4. `GROQ_MODEL` defaults to `openai/gpt-oss-20b`; change it in `backend\.env`
   to another model currently available to your GroqCloud account if needed.
5. In `frontend\.env.local`, set `VITE_API_BASE_URL=http://127.0.0.1:8000`.
   Restart the backend and Vite after changing environment files.

The Groq key belongs only in `backend\.env`, never in the frontend or source
control. The generator returns the answers to the browser so it can score the
quiz; this first version does not save quiz results or personalize questions
from a student's history.

## Troubleshooting

- **`python` is not recognized:** Reinstall Python and enable **Add Python to PATH**, or reinstall and use the Python Launcher.
- **`node` or `npm` is not recognized:** Install the Node.js LTS release and reopen the terminal.
- **Windows reports an `EPERM` error while installing frontend packages:** Close all running Vite/Node terminals, then run `setup.bat` again.
- **Port 5173 or 8000 is already in use:** Close the existing server or change the port. If the backend port changes, update `VITE_API_BASE_URL` in `frontend\.env.local`.
- **PowerShell blocks `activate.ps1`:** Use the `.bat` commands in this guide or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- **Frontend cannot reach the backend:** Confirm both servers are running and that the backend is available at http://127.0.0.1:8000.
- **AI practice is not configured:** Confirm `backend\.env` contains the Groq key and Supabase URL/public key, then restart the backend.
- **Dependencies changed after a pull:** Run `setup.bat` again.
