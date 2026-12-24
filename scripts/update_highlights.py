"""Refresh race highlights and look for a matching Sky Sports F1 upload."""
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from pathlib import Path

DEST = Path(__file__).resolve().parents[1] / "api" / "highlights.json"
F1 = "UCB_qr75-ydFVKSF9Dmo6izg"
SKY = "UC3kxJQ9RfaS5CKeYbbFMi4Q"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
TITLE = re.compile(r"^Race Highlights\s*\|\s*(\d{4})\s+(.+? Grand Prix)\s*$", re.I)


def entries(channel):
    url = f"https://www.youtube.com/feeds/videos.xml?channel_id={channel}"
    request = urllib.request.Request(url, headers={"User-Agent": "APEX-F1-highlights/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        feed = ET.fromstring(response.read())
    for entry in feed.findall("a:entry", NS):
        video_id = entry.findtext("yt:videoId", "", NS)
        published = entry.findtext("a:published", "", NS)
        title = entry.findtext("a:title", "", NS)
        if re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id) and published:
            yield video_id, published, title


def main():
    current = json.loads(DEST.read_text()) if DEST.exists() else {}
    candidates = []
    for video_id, published, title in entries(F1):
        match = TITLE.fullmatch(title)
        if match:
            candidates.append({"video_id": video_id, "title": title, "race_name": match.group(2),
                               "season": int(match.group(1)), "published_at": published})
    updated = current.copy()
    if candidates:
        newest = max(candidates, key=lambda item: item["published_at"])
        if newest["published_at"] > (current.get("published_at") or current.get("race_date") or ""):
            updated = newest
            if newest["video_id"] == current.get("video_id") and "playback" in current:
                updated["playback"] = current["playback"]
    race = updated.get("race_name", "")
    date = updated.get("published_at") or updated.get("race_date")
    if race and date:
        reference = datetime.fromisoformat(date.replace("Z", "+00:00"))
        if reference.tzinfo is None:
            from datetime import timezone
            reference = reference.replace(tzinfo=timezone.utc)
        try:
            for video_id, published, title in entries(SKY):
                stamp = datetime.fromisoformat(published.replace("Z", "+00:00"))
                if (title.casefold().startswith((race + " Extended Highlights").casefold())
                        and reference - timedelta(days=1) <= stamp <= reference + timedelta(days=10)):
                    updated["playback"] = {"video_id": video_id, "source": "Sky Sports F1", "title": title}
                    break
        except (OSError, ET.ParseError) as exc:
            print("Sky feed unavailable:", exc)
    if updated != current:
        DEST.write_text(json.dumps(updated, indent=2) + "\n")
        print("Updated highlights metadata.")
    else:
        print("No change.")


if __name__ == "__main__":
    main()
