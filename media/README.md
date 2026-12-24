# Race footage

**2021 Russian Grand Prix - start for warm-up** by rubin16, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:2021_Russian_Grand_Prix_-_start_for_warm-up.webm), licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The archived race-start video is a 12-second excerpt, resized, muted and re-encoded as MP4. The poster is a frame from the excerpt. Both adaptations are distributed under CC BY-SA 4.0.

## Homepage highlights

To publish a playable homepage video, add a video you have permission to host as `media/highlights.mp4`. Include its attribution and license here. The homepage plays it after the start lights turn green and pauses it when scrolled out of view. H.264 video with AAC audio is recommended for browser compatibility.

The homepage also offers a local file preview. A selected file stays in the visitor's browser and is not published. YouTube uploads that prohibit embedding cannot play on this site.

## Supplied Abu Dhabi highlights

The user-supplied 2026 Abu Dhabi highlights are stored in `media/highlights/part-*.bin` as consecutive parts of a 720p H.264/AAC MP4. The original audio is retained. `video-sw.js` serves byte ranges to the homepage player. The original file was 1080p; it was compressed for GitHub Pages hosting. Confirm the necessary rights for public distribution.

## Original HD film

The homepage now streams the supplied 1920×1080, 50 fps H.264/AAC file without re-encoding. Its consecutive parts are in `media/highlights-hd/` and `video-sw-hd.js` serves byte ranges. The previous 720p parts remain for older cached pages.

## Start-light sound

To enable synchronized beeps, add a sound file you have permission to use and set `src` in `api/start-sound.json` to its repository-relative path, for example `media/start-beep.mp3`. Browsers may require a click or tap before playing audio.
