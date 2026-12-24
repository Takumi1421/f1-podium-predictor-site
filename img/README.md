# Images

The site looks for photos here and falls back automatically (real photo -> built-in illustration -> badge).

```
app/static/img/
  hero.jpg                 optional wide photo behind the home-page headline
  drivers/<lastname>.jpg   norris.jpg verstappen.jpg hulkenberg.jpg perez.jpg ...  (no accents, lowercase)
  drivers/<lastname>.png   OPTIONAL transparent cut-out, tried before .jpg (this is what gives the F1.com card look)
  cars/<team>.jpg          mclaren ferrari red-bull mercedes williams aston-martin racing-bulls haas alpine audi cadillac
                           (.png with a transparent background is tried first: a side-on car looks best on the team cards)
  circuits/<circuit_id>.jpg  americas.jpg monza.jpg marina_bay.jpg ...  (ids are in data/circuits.json)
  credits.json             author + licence for every downloaded photo (linked in the site footer)
```

## Get real photos (free + legal)
```bash
export F1_PHOTO_CONTACT="you@example.com"      # Wikimedia asks for this in the User-Agent
python scripts/fetch_photos.py                 # all drivers + cars
python scripts/fetch_photos.py --only norris mclaren
python scripts/fetch_photos.py --force         # replace existing files
```
Only CC BY, CC BY-SA, CC0 and public-domain Commons files are accepted. Most need credit, so keep `credits.json`.
Files are matched by name, so look at every photo. New-season cars often have no free photo yet; the script then
falls back to last year's car, and prints `MISSING` for anything it cannot find. Add those by hand.

Official F1 / team press photos are copyrighted: use them only if you have a licence.
Real photographs cannot be rotated. The rotatable car is a separate stylised 3D model (Garage tab).

## Circuits
```bash
python scripts/fetch_circuits.py          # list of every F1 circuit + outline from OpenStreetMap (about 10 min)
python scripts/fetch_photos.py --kind circuits
```

## What NOT to put here
Photos copied from formula1.com, motorsport.com / Motorsport Images, Getty or team sites are licensed or copyrighted.
Only add files you have the rights to use (your own, Creative Commons with credit, or bought/licensed).
