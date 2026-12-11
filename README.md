# Remotion Split-Screen Video Maker

Automated 50/50 split-screen video generator (**Left:** fixed poster image, **Right:** meme video or image, **Overlay:** animated text synced to segment duration), chained across 10–20+ segments into one MP4.

## Where Everything Lives (Lightweight Git Repo)
- **Code repository:** `E:\remotion-video-maker` (code, config, scripts only — safe to push to GitHub)
- **Media & rendered videos (outside Git):** `E:\remotion-media`
  - `E:\remotion-media\input\posters\` — Poster images (`.png`, `.jpg`, `.webp`)
  - `E:\remotion-media\input\memes\` — Meme videos/images (`.mp4`, `.mov`, `.webm`, `.png`, `.jpg`, `.gif`)
  - `E:\remotion-media\output\` — Rendered MP4 videos (`video.mp4` by default)
- **Caches & browser binary:** `E:\ProgramData\npm-cache`, `E:\ProgramData\npm-tmp`, `E:\ProgramData\remotion-browser`

You can override the media/output folders anytime with `REMOTION_MEDIA_DIR` and `REMOTION_OUTPUT_DIR`.

## Quick Commands
1. **Auto-pair files from `E:\remotion-media\input\posters` & `memes` into `timeline.json`:**
   ```powershell
   npm run prepare-timeline
   ```
2. **Preview & scrub in Remotion Studio (browser UI):**
   ```powershell
   npm run studio
   ```
3. **Render final MP4 (`E:\remotion-media\output\video.mp4` or custom name/path):**
   ```powershell
   npm run build
   npm run build -- my-compilation.mp4
   ```
4. **Upload a Short to YouTube and schedule it** (job files live in `uploads/`, see `uploads/avengers.json`):
   ```powershell
   npm run yt:upload -- uploads/avengers.json --check
   npm run yt:upload -- uploads/avengers.json
   ```
   `--check` only validates the job file (title/description/tag limits, hashtag count, date and time format, video exists) and opens no browser. Without it, the script opens Chrome on the signed-in profile `E:\ProgramData\yt-studio-profile`, fills in the title, description, tags, "not made for kids", category and "altered content: No", waits for Studio's copyright check and schedules the Short as public at the job's `date`/`time` (Studio's time zone). It reads every field back before the final click and stops, leaving a private draft, on any mismatch or copyright claim. Screenshots of each step go to `E:\remotion-media\output\upload-shots`. Playwright is taken from `E:\cartoon-roast-studio` if this project doesn't have it. Shorts go out every 8 hours (6:00 AM, 2:00 PM, 10:00 PM).

## `timeline.json` Schema (For Your AI)
```json
{
  "fps": 30,
  "width": 1920,
  "height": 1080,
  "defaultImageDurationSec": 5,
  "defaultMinDurationSec": 3,
  "defaultMaxDurationSec": 15,
  "fadeFrames": 8,
  "showProgressBar": true,
  "showCounterBadge": true,
  "backgroundMusic": "music/bgm.mp3",
  "backgroundMusicVolume": 0.15,
  "segments": [
    {
      "poster": "posters/01-movie.jpg",
      "meme": "memes/01-reaction.mp4",
      "title": "Movie Name",
      "caption": "Animated caption text",
      "durationSec": null,
      "posterFit": "contain-blur",
      "memeFit": "contain-blur",
      "textPosition": "bottom",
      "textAnimation": "pop",
      "accentColor": "#facc15",
      "muted": false,
      "volume": 1
    }
  ]
}
```
- **Auto-duration:** Omit `durationSec` (or set `null`) for video memes to auto-match the meme clip length (clamped between `defaultMinDurationSec` and `defaultMaxDurationSec`; loops automatically if `durationSec` is longer than the video).
- **Text animations:** `"pop"`, `"slide-up"`, `"typewriter"`, `"fade"`
- **Text positions:** `"top"`, `"bottom"`, `"center"`
- **Fit modes:** `"contain-blur"` (full media with blurred background fill), `"cover"`, `"contain"`
- **Vertical Shorts/Reels:** Set `"width": 1080, "height": 1920`.
