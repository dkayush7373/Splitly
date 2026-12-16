<div align="center">

# Splitly

**Personal spending and shared expense tracker — fast, private, and built with an interactive 3D balance ring.**

### 🌐 Live App: [https://splitly-for-everyone.netlify.app/](https://splitly-for-everyone.netlify.app/)

[![React](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20Ring-000000?style=flat-square&logo=threedotjs)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Python](https://img.shields.io/badge/Python-3.x-3776ab?style=flat-square&logo=python&logoColor=white)](scripts/)
[![GitHub Stars](https://img.shields.io/github/stars/dkayush7373/Splitly?style=flat-square&color=f59e0b)](https://github.com/dkayush7373/Splitly/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/dkayush7373/Splitly?style=flat-square&color=10b981)](https://github.com/dkayush7373/Splitly/commits/main)
[![License](https://img.shields.io/github/license/dkayush7373/Splitly?style=flat-square&color=6366f1)](LICENSE)

<br />

<img src="docs/screenshots/dashboard.png" alt="Splitly Dashboard" width="100%" />

</div>

---

## ✨ Features

- **Interactive 3D Balance Ring:** Rotate the Three.js balance ring to inspect what you're owed vs. what you owe, and test hypothetical repayments in **Preview repayments** without changing your records. Browsers without WebGL automatically get a crisp static chart.
- **Flexible Expense Splitting:**
  - **Equally** — distributes odd cents fairly to the first participants selected.
  - **Split rest** — assign a fixed amount to one or more people and automatically split the remaining balance equally among the rest.
  - **Custom** — enter exact amounts per person.
  - **Just me** — log personal purchases without affecting group balances.
- **18+ Global Currencies:** Switch anytime between `USD ($)`, `INR (₹)`, `EUR (€)`, `GBP (£)`, `JPY (¥)`, `CAD`, `AUD`, `CHF`, `SGD`, `AED`, `CNY`, `KRW`, `BRL`, `MXN`, `ZAR`, `SEK`, `NZD`, and `HKD`.
- **Custom Profile Avatars:** Pick from preset cartoon avatars, generate a **Random cartoon** character, or upload your own photo (auto-cropped and compressed locally).
- **8 3D Clay Group Covers:** Choose from `Island`, `House`, `Burger`, `Suitcase`, `Coffee`, `Movies`, `Roadtrip`, and `Gifts` when creating or editing groups.
- **Monthly Budget & Insights:** Track your personal share of spending by day (7 / 14 / 30-day trend) and by category against your monthly budget.
- **Shareable Group Summaries & CSV Export:** Copy clean per-group breakdowns and remaining payments, or export filtered activity to CSV.
- **100% Local & Private:** Data stays in `localStorage` for your browser—no accounts, no tracking, no bank connections.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <b>Groups & 3D Covers</b><br /><br />
      <img src="docs/screenshots/groups.png" alt="Splitly Groups Page" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>3D Balance Explorer & Repayment Preview</b><br /><br />
      <img src="docs/screenshots/explorer.png" alt="3D Balance Explorer" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Split Rest & Custom Shares</b><br /><br />
      <img src="docs/screenshots/split-rest.png" alt="Split Rest Expense Form" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>Settings: Cartoon/Photo Avatars & Currencies</b><br /><br />
      <img src="docs/screenshots/settings.png" alt="Settings Modal" width="100%" />
    </td>
  </tr>
</table>

---

## 🚀 Run Locally

Requires **Node.js 24+** (uses native TypeScript stripping for unit tests).

```bash
git clone https://github.com/dkayush7373/Splitly.git
cd Splitly
npm ci
npm run dev
```

Visit `http://localhost:3000` (or the local port printed by Vite). Serve over `https://` or `localhost` for clipboard and `crypto.randomUUID()` support.

### Build & Checks

```bash
npm test          # Run ledger & currency unit tests
npm run build     # Type-check with tsc and build static bundle into dist/
```

For the Playwright end-to-end flow (`npm run test:browser`), set `CHROME_PATH` if Chromium is outside `/usr/bin/chromium`. To verify the production bundle locally, run `npm run build` followed by `node tests/production.mjs`.

---

## 🧮 How Splitly Calculates

- All amounts are stored and calculated in **integer minor units** (e.g., cents/paise) to avoid floating-point rounding drift.
- Balances are tracked directly between pairs within each group.
- **Spending** counts only your own share of expenses; recording a **payment** adjusts balances without counting as spending.

## 📄 Credits

Sample portraits in `public/people` are from Unsplash (file names correspond to photo IDs on `images.unsplash.com`). Group cover illustrations were generated for this project.
