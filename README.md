# APEX F1 Dashboard

**Live site** [Open the dashboard](https://takumi1421.github.io/f1-podium-predictor-site/)

The v5 interface covers the home dashboard, forecast, calendar, standings, drivers, teams, circuits and Ask. It uses the modular React interface and design from the uploaded v5 project.

## Hosting and data

GitHub Pages serves a static snapshot of the race data. Ask searches the published source passages in the browser. Live weather, model training and custom grid recalculation require the FastAPI backend. Forecasts can be unavailable between seasons.

The existing published data and image credits were retained. Portraits with ambiguous titles are hidden under the v5 photo gate. Photo attribution is in [img/credits.json](img/credits.json). Three-dimensional models are linked to their credited Sketchfab creators.

## Updating

Update the source project's race data and export a new snapshot, then copy the generated JSON files into `api/` in this repository. Keep the v5 HTML, CSS, JavaScript, and vendor files when refreshing data. Commit and push to `main` to publish through Pages.

## Credits

Race data comes from the Jolpica/Ergast-compatible API. Circuit outlines use OpenStreetMap data where available. Image attribution is in [img/credits.json](img/credits.json).

APEX F1 is an unofficial fan project and is not affiliated with Formula 1, the FIA or any team. Predictions are statistical estimates.
