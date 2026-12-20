# GymSheet

A responsive React workout journal for an Upper, Lower, Push, Pull and Legs split. Weekends have an easy walking checklist.

## Getting started

Install Node.js 22.14 or newer and run `npm ci`, then `npm run dev`. Run `npm run build` to produce the static site in `dist`. Run `npm test` after building to test the preview using a local Chrome installation.

## Tracking

- Pick a date in Workout or Calendar. Enter weight in kg and reps for each set, then check it off. Only checked sets count toward the goal.
- Choose the start week and beginner or full set targets in Settings. Week one starts with one set per exercise. Weeks two through four use two sets. From week five, the plan uses all prescribed sets. Changing settings recalculates targets across dates and retains recorded entries.
- Weekend walk checks adjust the daily step total. Edit Steps to match a pedometer. Use Notes to record substitutions, assistance or technique.
- Use Settings to export a JSON backup. Restore replaces all local entries and settings after confirmation. Keep backups private.

## Implementation

- `src/plan.js` holds the exercise definitions, local calendar helpers and progress calculations.
- `src/main.jsx` manages navigation and browser storage.
- `src/Log.jsx` contains the exercise, walking, routine and measurement controls.
- `src/Tools.jsx` contains the rest timer, program guide, settings, backups and progress history.
- `src/Landscape.jsx` draws the banner in SVG.

The site has no backend or account. Logs stay in local storage for this browser and origin. Private browsing, clearing site data or switching domains can make them unavailable. Export regularly.

