import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const mediaDir = process.env.REMOTION_MEDIA_DIR || 'E:\\remotion-media\\input';
const postersDir = path.join(mediaDir, 'posters');
const memesDir = path.join(mediaDir, 'memes');
const timelinePath = path.join(root, 'timeline.json');

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const MEDIA_EXTS = new Set([...IMAGE_EXTS, '.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v']);

function listSorted(dir, allowedExts) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => allowedExts.has(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
}

const posters = listSorted(postersDir, IMAGE_EXTS);
const memes = listSorted(memesDir, MEDIA_EXTS);

if (posters.length === 0 || memes.length === 0) {
  console.error(`Put poster images in ${postersDir} and memes in ${memesDir} first.`);
  process.exit(1);
}

const count = Math.min(posters.length, memes.length);
if (posters.length !== memes.length) {
  console.warn(
    `Warning: found ${posters.length} posters and ${memes.length} memes. Pairing first ${count}.`,
  );
}

const animations = ['pop', 'slide-up', 'typewriter', 'fade'];
const segments = Array.from({ length: count }, (_, i) => {
  const posterFile = posters[i];
  const memeFile = memes[i];
  const cleanTitle = path
    .basename(posterFile, path.extname(posterFile))
    .replace(/[-_]+/g, ' ')
    .replace(/^\d+\s*/, '')
    .trim();

  return {
    poster: `posters/${posterFile}`,
    meme: `memes/${memeFile}`,
    title: cleanTitle || `Clip #${i + 1}`,
    caption: `Reaction for ${cleanTitle || `Clip #${i + 1}`}`,
    textPosition: 'bottom',
    textAnimation: animations[i % animations.length],
  };
});

const existing = fs.existsSync(timelinePath)
  ? JSON.parse(fs.readFileSync(timelinePath, 'utf8'))
  : {};

const nextTimeline = {
  fps: existing.fps ?? 30,
  width: existing.width ?? 1920,
  height: existing.height ?? 1080,
  defaultImageDurationSec: existing.defaultImageDurationSec ?? 5,
  defaultMinDurationSec: existing.defaultMinDurationSec ?? 3,
  defaultMaxDurationSec: existing.defaultMaxDurationSec ?? 15,
  fadeFrames: existing.fadeFrames ?? 8,
  showProgressBar: existing.showProgressBar ?? true,
  showCounterBadge: existing.showCounterBadge ?? true,
  ...(existing.backgroundMusic ? { backgroundMusic: existing.backgroundMusic } : {}),
  ...(existing.backgroundMusicVolume !== undefined
    ? { backgroundMusicVolume: existing.backgroundMusicVolume }
    : {}),
  segments,
};

fs.writeFileSync(timelinePath, JSON.stringify(nextTimeline, null, 2) + '\n', 'utf8');
console.log(`Updated timeline.json with ${segments.length} paired segments.`);
