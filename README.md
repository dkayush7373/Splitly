# Splitly

Splitly tracks personal expenses and shared bills in USD. It uses React, TypeScript, Vite, and Three.js. The 3D balance explorer lets you rotate the ring and check how hypothetical repayments would affect your balance. Browsers without WebGL get a static chart.

## Run locally

Use Node 24. Run `npm ci`, then `npm run dev` and visit `http://localhost:3000`. Run `npm run build` to build the static site in `dist`. Serve it over HTTPS or localhost for browser clipboard and UUID support.

## Get started

Use the sample data, or open profile settings and choose **Clear groups and transactions**. You can also change your display name and monthly budget there. Add a group and its members, then record an expense with equal or custom shares. Choose **Just me** for personal purchases. Group summaries include each person's share and outstanding payments.

Splitly calculates in integer cents. For equal splits, it distributes leftover cents to the first participants selected. Balances are tracked directly between pairs within a group. Spending includes only your own share. Recording a payment adjusts the balance and does not transfer money. The preview in the balance explorer makes no changes.

Data stays in local storage for this browser and site. There are no user accounts, bank connections or automatic sync. Export activity to CSV before clearing storage. CSV exports are reports and cannot restore the app.

## Checks

Run `npm test` for the ledger tests. With the app running, use `npm run test:browser` for the Playwright flow. The browser test uses a separate browser context and needs Chromium. Set `CHROME_PATH` if the executable is outside `/usr/bin/chromium`.

Sample portraits are from Unsplash. The file names under `public/people` correspond to the photo IDs on images.unsplash.com. The group illustrations were generated for this project.

To check the production build, run `npm run build` followed by `node tests/production.mjs`. The test temporarily starts a Vite preview on the loopback interface at port 4173.
