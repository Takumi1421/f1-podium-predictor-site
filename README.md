# APEX F1 Dashboard

[![Live Site](https://img.shields.io/badge/Live_Site-Open_Dashboard-e10600?style=for-the-badge)](YOUR_GITHUB_PAGES_URL)

A modular React (v5) dashboard covering the home overview, race forecasts, calendar, standings, drivers, teams, circuits, and **Ask** search.

![APEX F1 Home Dashboard](img/preview-home.png)

## Screenshots

| Race Forecast & Standings | Drivers & Teams | Circuits & Ask |
| :---: | :---: | :---: |
| ![Forecast and Standings](img/preview-forecast.png) | ![Drivers and Teams](img/preview-drivers.png) | ![Circuits and Ask](img/preview-circuits.png) |

*(Tip: Replace the `img/preview-*.png` paths above by uploading screenshots to your `img/` folder or dragging them straight into the GitHub editor.)*

## Features
- **Home Dashboard** — Snapshot overview of the current season
- **Forecast & Standings** — Statistical race predictions, driver & constructor tables
- **Calendar & Circuits** — Schedule and track outlines
- **Drivers & Teams** — Profiles, media, and 3D model links
- **Ask** — In-browser search over published source passages

## Hosting & Data
- **GitHub Pages** serves a static snapshot of the race data, and **Ask** searches the published source passages in the browser.
- **FastAPI Backend** is required for live weather, model training, and custom grid recalculation.
- Forecasts may be unavailable between seasons.
- Existing published data and image credits are retained; portraits with ambiguous titles are hidden under the v5 photo gate. Full attribution is in [`img/credits.json`](img/credits.json), and 3D models are linked to their credited Sketchfab creators.

## Updating the Snapshot
1. Update the source project's race data and export a new snapshot.
2. Copy the generated JSON files into `api/` in this repository.
3. Keep the v5 HTML, CSS, JavaScript, and vendor files when refreshing data.
4. Commit and push to `main` to publish through GitHub Pages.

## Credits & Disclaimer
- Race data: [Jolpica / Ergast-compatible API](https://api.jolpi.ca/)
- Circuit outlines: OpenStreetMap data where available
- Image attribution: [`img/credits.json`](img/credits.json)

> APEX F1 is an unofficial fan project and is not affiliated with Formula 1, the FIA, or any team. Predictions are statistical estimates.
