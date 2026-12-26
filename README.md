# A company’s story
React, TypeScript, Vite and Tailwind. All data is made up.

Run: `npm install`, `npm run dev`. Check: `npm test` (Node 22.18+), `npm run build`.

## Deploy on Vercel
1. Push this folder to a GitHub repository.
2. In Vercel: Add New, Project, import the repository.
3. Keep the Vite preset (build `npm run build`, output `dist`) and click Deploy.

## Data decisions
- Money is held in rupees. Dates in DD/MM/YYYY are converted.
- The duplicate S1081 is counted once. Revised S1171 replaces S1166, which stays visible.
- FY 2020-21 has no accounts: blank, not zero, and no growth across it.
- S1239 is shown as filed and marked: its unit may be wrong. The other reading is opt-in.
- S1190 (repaid) predates S1102 (registered). Left unresolved.
- FY 2016-17 is a part year. Annual returns are missing for most years.

## Limits
The unit check only catches one isolated year that is about 100 times too small.
