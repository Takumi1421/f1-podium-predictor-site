# APEX F1 Dashboard

[![Live Site](https://img.shields.io/badge/Live_Site-Open_Dashboard-e10600?style=for-the-badge)](https://takumi1421.github.io)

A modular React (v5) dashboard covering the home overview, race forecasts, calendar, standings, drivers, teams, circuits, and **Ask** search[span_6](start_span)[span_6](end_span).

![APEX F1 Home Dashboard]<img width="1680" height="1050" alt="Screenshot 2026-12-24 at 16 13 59" src="https://github.com/user-attachments/assets/084ede57-528a-487f-914d-0b036600c7a7" />

## Screenshots

| Race Forecast & Report Card | 2026 Drivers Grid |
| :---: | :---: |
| ![Forecast]<img width="1680" height="1050" alt="Screenshot 2026-12-24 at 16 14 06" src="https://github.com/user-attachments/assets/fc5d0188-c377-4270-bd97-6fc25a2985ac" />|
| ![Drivers]<img width="1680" height="1050" alt="Screenshot 2026-12-24 at 16 14 23" src="https://github.com/user-attachments/assets/ce4f4d99-3e7b-4572-8e44-a932f23c34a1" />
|
| Circuits Explorer | Ask Search (Source-Grounded) |
| :---: | :---: |
| ![Circuits]<img width="1680" height="1050" alt="Screenshot 2026-12-24 at 16 14 31" src="https://github.com/user-attachments/assets/a9cbc9cf-4567-4096-b211-e74410f85ffc" />|
| ![Ask]!<img width="1680" height="1050" alt="Screenshot 2026-12-24 at 16 14 39" src="https://github.com/user-attachments/assets/e15d0a4d-288b-4f03-94f0-29f44c355b47" />|


## Features
- **Home Dashboard** — Snapshot overview of the current season and featured race centre[span_7](start_span)[span_7](end_span)[span_8](start_span)[span_8](end_span)
- **Forecast & Report Card** — Statistical race predictions compared against actual finishes[span_9](start_span)[span_9](end_span)[span_10](start_span)[span_10](end_span)
- **Calendar & Circuits** — Schedule and track outlines with circuit search[span_11](start_span)[span_11](end_span)[span_12](start_span)[span_12](end_span)
- **Drivers & Teams** — Profiles, media, and 3D model links[span_13](start_span)[span_13](end_span)[span_14](start_span)[span_14](end_span)
- **Ask** — In-browser search over published source passages[span_15](start_span)[span_15](end_span)[span_16](start_span)[span_16](end_span)

## Authorship & AI Disclosure
- **Page Design & Direction** — Page layouts and visual direction were designed by the author.
- **Frontend Implementation** — All frontend code was generated with **Claude**, and the broader codebase was written with AI assistance.
- **Data Pipeline & ML Modeling** — API fetching, dataset preparation, and ML model training/tuning were handled by the author.

## Hosting & Data
- **GitHub Pages** serves a static snapshot of the race data, and **Ask** searches the published source passages in the browser[span_17](start_span)[span_17](end_span).
- **FastAPI Backend** is required for live weather, model training, and custom grid recalculation[span_18](start_span)[span_18](end_span).
- Forecasts may be unavailable between seasons[span_19](start_span)[span_19](end_span).
- Existing published data and image credits are retained; portraits with ambiguous titles are hidden under the v5 photo gate[span_20](start_span)[span_20](end_span). Full attribution is in [`img/credits.json`](img/credits.json), and 3D models are linked to their credited Sketchfab creators[span_21](start_span)[span_21](end_span).

## Updating the Snapshot
1. Update the source project's race data and export a new snapshot[span_22](start_span)[span_22](end_span).
2. Copy the generated JSON files into `api/` in this repository[span_23](start_span)[span_23](end_span).
3. Keep the v5 HTML, CSS, JavaScript, and vendor files when refreshing data[span_24](start_span)[span_24](end_span).
4. Commit and push to `main` to publish through GitHub Pages[span_25](start_span)[span_25](end_span).

## Credits & Disclaimer
- Race data: [Jolpica / Ergast-compatible API](https://api.jolpi.ca/)[span_26](start_span)[span_26](end_span)
- Circuit outlines: OpenStreetMap data where available[span_27](start_span)[span_27](end_span)
- Image attribution: [`img/credits.json`](img/credits.json)[span_28](start_span)[span_28](end_span)

> APEX F1 is an unofficial fan project and is not affiliated with Formula 1, the FIA, or any team[span_29](start_span)[span_29](end_span). Predictions are statistical estimates[span_30](start_span)[span_30](end_span).
