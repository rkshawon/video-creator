import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, renderMedia, selectComposition } from '@remotion/renderer';

const tempDir = 'E:\\ProgramData\\npm-tmp';
fs.mkdirSync(tempDir, { recursive: true });
process.env.TEMP = tempDir;
process.env.TMP = tempDir;

const root = process.cwd();
const mediaDir = process.env.REMOTION_MEDIA_DIR || 'E:\\remotion-media\\input';
const defaultOutputDir = process.env.REMOTION_OUTPUT_DIR || 'E:\\remotion-media\\output';
const timelineArg = process.argv.slice(2).find((a) => a.startsWith('--timeline='));
const timelinePath = path.join(root, timelineArg ? timelineArg.slice(11) : 'timeline.json');

const args = process.argv.slice(2);
const isShorts =
  args.includes('--shorts') ||
  process.env.REMOTION_SHORTS === '1' ||
  process.env.npm_config_shorts === 'true';
const outArg = args.find((a) => !a.startsWith('--'));
const outputLocation = outArg
  ? path.isAbsolute(outArg)
    ? outArg
    : path.join(defaultOutputDir, outArg)
  : path.join(defaultOutputDir, isShorts ? 'shorts.mp4' : 'video.mp4');
fs.mkdirSync(path.dirname(outputLocation), { recursive: true });

const timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
if (isShorts) {
  timeline.width = 1080;
  timeline.height = 1920;
}

console.log('1/4 Ensuring Remotion browser (stored in E:\\ProgramData\\remotion-browser)...');
await ensureBrowser();

console.log(`2/4 Bundling Remotion project (media dir: ${mediaDir})...`);
const serveUrl = await bundle({
  entryPoint: path.join(root, 'src', 'index.ts'),
  publicDir: mediaDir,
});

console.log('3/4 Resolving segment durations & composition metadata...');
const composition = await selectComposition({
  serveUrl,
  id: 'SplitMemeCompilation',
  inputProps: {
    config: timeline,
    resolvedSegments: [],
  },
});

const totalSeconds = (composition.durationInFrames / composition.fps).toFixed(2);
console.log(
  `4/4 Rendering ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames = ${totalSeconds}s) -> ${outputLocation}`,
);

await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  outputLocation,
  inputProps: composition.props,
  onProgress: ({ progress }) => {
    const pct = Math.round(progress * 100);
    process.stdout.write(`\rProgress: ${pct}%`);
  },
});

console.log(`\nDone! Video saved to: ${outputLocation}`);
