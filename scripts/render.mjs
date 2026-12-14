import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, renderMedia, selectComposition } from '@remotion/renderer';

const require = createRequire(import.meta.url);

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

// --- GPU setup -------------------------------------------------------------
// Default: Chrome draws frames on the GPU (ANGLE -> Direct3D 11) and the video is
// encoded on the AMD card with FFmpeg's h264_amf. Pass --cpu to go back to the
// old software path (Chrome without a GPU flag + libx264).
const useCpu = args.includes('--cpu');
const chromiumOptions = useCpu ? {} : { gl: 'angle' };

const framesArg = args.find((a) => a.startsWith('--frames='));
const frameRange = framesArg ? framesArg.slice(9).split('-').map(Number) : null;

// Remotion's bundled FFmpeg only has NVIDIA (nvenc) GPU encoders. For an AMD card we
// build a binaries folder: Remotion's own compositor files + an FFmpeg 7.x that has
// h264_amf. Returns null (CPU encoding) if no AMF-capable FFmpeg 7.x is found.
const DEFAULT_AMF_FFMPEG = 'E:\\ProgramData\\ffmpeg-7.1.1-essentials_build\\bin\\ffmpeg.exe';
function prepareAmfBinaries() {
  try {
    const systemFfmpeg =
      process.env.FFMPEG_AMF_PATH ||
      (fs.existsSync(DEFAULT_AMF_FFMPEG) ? DEFAULT_AMF_FFMPEG : null) ||
      execFileSync('where.exe', ['ffmpeg'], { encoding: 'utf8' }).split(/\r?\n/)[0].trim();
    // Remotion 4 drives FFmpeg 7.x. FFmpeg 8+ removed options it uses for audio
    // mixing (-filter_script), so only a 7.x build with h264_amf can stand in.
    const versionLine = execFileSync(systemFfmpeg, ['-hide_banner', '-version'], { encoding: 'utf8' });
    const major = Number((versionLine.match(/ffmpeg version n?(\d+)\./) || [])[1]);
    if (major !== 7) {
      console.log(`    (GPU encode skipped: ${systemFfmpeg} is FFmpeg ${major || '?'}, Remotion needs FFmpeg 7.x with h264_amf. Set FFMPEG_AMF_PATH to one.)`);
      return null;
    }
    const encoders = execFileSync(systemFfmpeg, ['-hide_banner', '-encoders'], { encoding: 'utf8' });
    if (!encoders.includes('h264_amf')) return null;

    const compositorDir = path.dirname(
      require.resolve('@remotion/compositor-win32-x64-msvc/package.json'),
    );
    const version = require('@remotion/renderer/package.json').version;
    const binDir = path.join('E:\\ProgramData\\remotion-ffmpeg-amf', version);
    const marker = path.join(binDir, '.source-ffmpeg');
    const ready = fs.existsSync(marker) && fs.readFileSync(marker, 'utf8') === systemFfmpeg;
    if (!ready) {
      fs.mkdirSync(binDir, { recursive: true });
      for (const f of fs.readdirSync(compositorDir)) {
        fs.copyFileSync(path.join(compositorDir, f), path.join(binDir, f));
      }
      fs.copyFileSync(systemFfmpeg, path.join(binDir, 'ffmpeg.exe'));
      fs.writeFileSync(marker, systemFfmpeg);
    }
    return binDir;
  } catch {
    return null;
  }
}

// Swap Remotion's libx264 encode for AMD AMF. Constant-QP 18/20/22 is close to
// Remotion's default CRF 18 for x264. Steps that copy the stream are left alone.
function amfOverride({ args: ffArgs }) {
  const i = ffArgs.indexOf('libx264');
  if (i === -1 || ffArgs[i - 1] !== '-c:v') return ffArgs;
  const out = [];
  for (let k = 0; k < ffArgs.length; k++) {
    if (k === i) {
      out.push('h264_amf', '-quality', 'quality', '-profile:v', 'high',
        '-rc', 'cqp', '-qp_i', '18', '-qp_p', '20', '-qp_b', '22');
      continue;
    }
    if (ffArgs[k] === '-crf' || ffArgs[k] === '-preset') {
      k++;
      continue;
    }
    out.push(ffArgs[k]);
  }
  return out;
}

// --cpu-encode keeps GPU frames but encodes with libx264 on the CPU.
const amfBinariesDir =
  useCpu || args.includes('--cpu-encode') || process.platform !== 'win32' ? null : prepareAmfBinaries();
const gpuEncodeOptions = amfBinariesDir
  ? { binariesDirectory: amfBinariesDir, ffmpegOverride: amfOverride }
  : {};
// ----------------------------------------------------------------------------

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
  chromiumOptions,
});

const totalSeconds = (composition.durationInFrames / composition.fps).toFixed(2);
console.log(
  `4/4 Rendering ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames = ${totalSeconds}s) -> ${outputLocation}`,
);
console.log(
  `    Frames: ${useCpu ? 'CPU (software)' : 'GPU (ANGLE / Direct3D 11)'} | Encoder: ${amfBinariesDir ? 'GPU (AMD h264_amf)' : 'CPU (libx264)'}${frameRange ? ` | Frames ${frameRange[0]}-${frameRange[1]}` : ''}`,
);

// With GPU encoding, Remotion writes video and a WAV separately: its AAC step asks
// for libfdk_aac, which only Remotion's own FFmpeg has. We then mux in AAC audio.
const tmpBase = path.join(tempDir, `render-${process.pid}-${Date.now()}`);
const videoTarget = amfBinariesDir ? `${tmpBase}.mp4` : outputLocation;
const audioTarget = amfBinariesDir ? `${tmpBase}.wav` : null;

const renderStart = Date.now();
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  outputLocation: videoTarget,
  ...(audioTarget ? { separateAudioTo: audioTarget } : {}),
  inputProps: composition.props,
  chromiumOptions,
  ...gpuEncodeOptions,
  ...(frameRange ? { frameRange } : {}),
  onProgress: ({ progress }) => {
    const pct = Math.round(progress * 100);
    process.stdout.write(`\rProgress: ${pct}%`);
  },
});

if (amfBinariesDir) {
  const hasAudio = fs.existsSync(audioTarget);
  execFileSync(
    path.join(amfBinariesDir, 'ffmpeg.exe'),
    [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-i', videoTarget,
      ...(hasAudio ? ['-i', audioTarget, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '320k'] : []),
      '-c:v', 'copy', '-movflags', '+faststart',
      outputLocation,
    ],
    { stdio: 'inherit' },
  );
  fs.rmSync(videoTarget, { force: true });
  if (hasAudio) fs.rmSync(audioTarget, { force: true });
}

console.log(`\nDone in ${((Date.now() - renderStart) / 1000).toFixed(1)}s! Video saved to: ${outputLocation}`);
