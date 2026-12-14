import { z } from 'zod';

export const FitModeSchema = z.enum(['contain-blur', 'cover', 'contain']);
export const TextPositionSchema = z.enum(['top', 'bottom', 'center']);
export const TextAnimationSchema = z.enum(['pop', 'slide-up', 'typewriter', 'fade']);
export const VerdictToneSchema = z.enum(['flop', 'average', 'hit', 'blockbuster']);

export const PosterStatsSchema = z.object({
  budget: z.string().min(1),
  earning: z.string().min(1),
  verdict: z.string().min(1),
  verdictTone: VerdictToneSchema.optional(),
  budgetLabel: z.string().optional(),
  earningLabel: z.string().optional(),
  verdictLabel: z.string().optional(),
});

/** End-screen call to action shown in place of the meme (like / subscribe / bell / comment / share). */
export const EndScreenCtaSchema = z.object({
  channelName: z.string().min(1),
  /** Channel avatar, relative to public/ */
  avatar: z.string().optional(),
  heading: z.string().optional(),
  /** Typed next to the Comment button after it is clicked */
  commentPrompt: z.string().optional(),
  /** Typed next to the Share button after it is clicked */
  sharePrompt: z.string().optional(),
  /** Line at the bottom of the panel */
  footer: z.string().optional(),
  /** Sound files relative to public/ */
  clickSound: z.string().optional(),
  bellSound: z.string().optional(),
});

export const SegmentInputSchema = z
  .object({
    /** Path relative to public/ (e.g. "posters/01.jpg") or full http(s) URL */
    poster: z.string().min(1),
    /** Path relative to public/ (e.g. "memes/01.mp4") or full http(s) URL. Optional only when cta is set. */
    meme: z.string().min(1).optional(),
    /** Replaces the meme pane with an animated like / subscribe / comment end screen */
    cta: EndScreenCtaSchema.optional(),
    /** Optional explicit type; auto-detected from extension if omitted */
    memeType: z.enum(['video', 'image']).optional(),
    /** Optional headline badge (e.g. movie title) */
    title: z.string().optional(),
    /** Animated caption shown during this segment */
    caption: z.string().optional(),
    /** Optional movie financial stats & verdict shown on the left (poster) half */
    stats: PosterStatsSchema.optional(),
    /** Where the caption spans: full width or right (meme) half only */
    textScope: z.enum(['full', 'right']).optional(),
    /** Fixed segment duration in seconds; omit/null to auto-match meme video length */
    durationSec: z.number().positive().nullable().optional(),
    /** Clamp auto-detected duration when durationSec is omitted */
    minDurationSec: z.number().positive().optional(),
    maxDurationSec: z.number().positive().optional(),
    posterFit: FitModeSchema.optional(),
    memeFit: FitModeSchema.optional(),
    textPosition: TextPositionSchema.optional(),
    textAnimation: TextAnimationSchema.optional(),
    accentColor: z.string().optional(),
    muted: z.boolean().optional(),
    volume: z.number().min(0).max(1).optional(),
  })
  .refine((seg) => Boolean(seg.meme || seg.cta), { message: 'A segment needs a meme or a cta' });

export const TimelineConfigSchema = z.object({
  fps: z.number().int().positive().default(30),
  width: z.number().int().positive().default(1920),
  height: z.number().int().positive().default(1080),
  /** Used for image memes or when video metadata cannot be probed */
  defaultImageDurationSec: z.number().positive().default(5),
  /** Default clamp for auto-detected video durations */
  defaultMinDurationSec: z.number().positive().default(3),
  defaultMaxDurationSec: z.number().positive().default(15),
  /** Frames to fade in/out at segment edges (0 for hard cut) */
  fadeFrames: z.number().int().min(0).max(30).default(8),
  /** Background music file relative to public/ (optional) */
  backgroundMusic: z.string().optional(),
  backgroundMusicVolume: z.number().min(0).max(1).default(0.15),
  showProgressBar: z.boolean().default(true),
  showCounterBadge: z.boolean().default(true),
  segments: z.array(SegmentInputSchema).min(1),
});

export type FitMode = z.infer<typeof FitModeSchema>;
export type TextPosition = z.infer<typeof TextPositionSchema>;
export type TextAnimation = z.infer<typeof TextAnimationSchema>;
export type VerdictTone = z.infer<typeof VerdictToneSchema>;
export type PosterStats = z.infer<typeof PosterStatsSchema>;
export type EndScreenCta = z.infer<typeof EndScreenCtaSchema>;
export type SegmentInput = z.infer<typeof SegmentInputSchema>;
export type TimelineConfig = z.infer<typeof TimelineConfigSchema>;

export interface ResolvedSegment extends SegmentInput {
  resolvedMemeType: 'video' | 'image';
  durationInFrames: number;
  memeDurationFrames: number | null;
}

export type CompilationProps = {
  config: TimelineConfig;
  resolvedSegments: ResolvedSegment[];
};

const VIDEO_EXTS = new Set(['.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v']);

export function resolveMediaType(src: string, explicit?: 'video' | 'image'): 'video' | 'image' {
  if (explicit) return explicit;
  const clean = src.split('?')[0].split('#')[0].toLowerCase();
  const dotIdx = clean.lastIndexOf('.');
  const ext = dotIdx >= 0 ? clean.slice(dotIdx) : '';
  return VIDEO_EXTS.has(ext) ? 'video' : 'image';
}
