# APEX F1 Dashboard

A Formula 1 dashboard for exploring race calendars, results, championship standings, drivers, teams, circuits and podium forecasts.

**Live site:** [Open APEX F1 Dashboard](https://takumi1421.github.io/f1-podium-predictor-site/)

## Explore

- View the next race and season calendar.
- Browse driver and constructor standings and race results.
- Explore driver profiles, teams and circuit maps.
- Review published podium predictions and the last-race report card when available.
- Search the published race and team data with Ask.

## How this site is hosted

This repository contains the static site published with GitHub Pages. Its JSON files are snapshots generated from the [source project](https://github.com/Takumi1421/f1-podium-predictor). The source project is private.

GitHub Pages serves the published snapshot over HTTPS. Live weather, model training and custom grid recalculation require the FastAPI backend in the source project. Predictions are statistical estimates and may be unavailable between seasons.

## Updating the snapshot

1. Update the source project and its race data.
2. In the source repository's Actions tab, open the **Build dashboard snapshot** workflow and run it or use its latest successful run.
3. Download the `github-pages` artifact and extract `artifact.tar`.
4. Copy the extracted site files into this repository, preserving the directory structure and this README. Commit and push to `main`.
5. Check the Pages deployment in the repository's Actions or Settings → Pages view.

## Data and credits

Race data comes from the Jolpica/Ergast-compatible API. Image attribution is in [img/credits.json](img/credits.json). Circuit outlines use OpenStreetMap data where available. Third-party 3D models are provided by Sketchfab and credited in the dashboard.

APEX F1 is an unofficial fan project and is not affiliated with Formula 1, the FIA or any team.
