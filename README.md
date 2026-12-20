# GymSheet

A responsive React workout journal for an Upper, Lower, Push, Pull and Legs split. Weekends have an easy walking checklist.

## Getting started

Install Node.js 22.14 or newer and run `npm ci`, then `npm run dev`. Run `npm run build` to produce the static site in `dist`. Run `npm test` after building to test the preview using a local Chrome installation.

## Optional cloud sync

The main page works without login. Use Sign in to load Google Identity Services. The Vercel function in `api/account.js` verifies the Google ID token and creates a 30-day HTTP-only session backed by MongoDB Atlas. Only the session owner can read or update that journal. The server checks revisions to prevent stale overwrites. Active tabs refresh on focus and every 12 seconds. Wait for Synced before closing a device. Unsent changes are in memory only. Large journals are limited to 3 MB.

Set `MONGODB_URI` and `GOOGLE_CLIENT_ID` as server environment variables on Vercel. Keep local copies in ignored `.env.local`. In Google Cloud add the production HTTPS origin to the Web application client's authorized JavaScript origins. Vite preview alone provides guest mode. Run `node --env-file=.env.local tests/account.mjs` for the Atlas integration test with simulated Google identities.

## Tracking

- Edit workout lets you add, edit, reorder and delete exercises, change the workout name and duration, or clear a date. Apply to one date or repeat from that weekday onward. A later weekly template supersedes an earlier one. Explicit date edits take priority. Custom set targets override beginner defaults.

- Pick a date in Workout or Calendar. Enter weight in kg and reps for each set, then check it off. Only checked sets count toward the goal.
- Choose the start week and beginner or full set targets in Settings. Week one starts with one set per exercise. Weeks two through four use two sets. From week five, the plan uses all prescribed sets. Changing settings recalculates targets across dates and retains recorded entries.
- Weekend walk checks adjust the daily step total. Edit Steps to match a pedometer. Use Notes to record substitutions, assistance or technique.
- Use Settings to export a JSON backup. Restore replaces all current entries and settings after confirmation. Keep backups private.

## Implementation

- `src/plan.js` holds the exercise definitions, local calendar helpers and progress calculations.
- `src/main.jsx` manages navigation and browser storage.
- `src/Log.jsx` contains the exercise, walking, routine and measurement controls.
- `src/Tools.jsx` contains the rest timer, program guide, settings, backups and progress history.
- `src/Landscape.jsx` draws the banner in SVG.

Guest logs use browser local storage. Signing in offers to copy guest records into your account. Existing cloud dates take precedence. Guest originals remain accessible on that browser after logout. Signed-in records are stored separately in Atlas. Export backups regularly and keep them private.

