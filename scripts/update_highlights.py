"""Refresh the latest official F1 race highlights from the channel feed."""
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

CHANNEL = "UCB_qr75-ydFVKSF9Dmo6izg"
FEED = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}"
DEST = Path(__file__).resolve().parents[1] / "api" / "highlights.json"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
TITLE = re.compile(r"^Race Highlights\s*\|\s*(\d{4})\s+(.+? Grand Prix)\s*$", re.I)


def main():
    request = urllib.request.Request(FEED, headers={"User-Agent": "APEX-F1-highlights/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        feed = ET.fromstring(response.read())
    candidates = []
    for entry in feed.findall("a:entry", NS):
        title = entry.findtext("a:title", "", NS)
        match = TITLE.fullmatch(title)
        video_id = entry.findtext("yt:videoId", "", NS)
        published = entry.findtext("a:published", "", NS)
        if match and re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id) and published:
            candidates.append({
                "video_id": video_id, "title": title, "race_name": match.group(2),
                "season": int(match.group(1)), "published_at": published
            })
    if not candidates:
        print("No race highlights in the current feed; keeping the existing video.")
        return
    newest = max(candidates, key=lambda item: item["published_at"])
    current = json.loads(DEST.read_text()) if DEST.exists() else {}
    if newest["published_at"] <= (current.get("published_at") or current.get("race_date") or ""):
        print("The existing video is at least as recent.")
        return
    DEST.write_text(json.dumps(newest, indent=2) + "\n")
    print("Updated:", newest["title"])


if __name__ == "__main__":
    main()
