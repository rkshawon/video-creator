import React from 'react';
import { CalculateMetadataFunction, Composition, staticFile } from 'remotion';
import { getVideoMetadata } from '@remotion/media-utils';
import rawTimeline from '../timeline.json';
import { SplitMemeCompilation } from './compositions/SplitMemeCompilation';
import {
  CompilationProps,
  ResolvedSegment,
  TimelineConfigSchema,
  resolveMediaType,
} from './types';

function resolveStaticOrUrl(src: string): string {
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ''));
}

const calculateCompilationMetadata: CalculateMetadataFunction<CompilationProps> = async ({
  props,
}) => {
  const config = props.config;
  const fps = config.fps;

  const resolvedSegments: ResolvedSegment[] = await Promise.all(
    config.segments.map(async (seg) => {
      // A CTA end screen has no meme: treat it as an image pane with no source duration.
      const resolvedMemeType = seg.meme ? resolveMediaType(seg.meme, seg.memeType) : 'image';
      let memeDurationSec: number | null = null;

      if (seg.meme && resolvedMemeType === 'video') {
        try {
          const meta = await getVideoMetadata(resolveStaticOrUrl(seg.meme));
          if (Number.isFinite(meta.durationInSeconds) && meta.durationInSeconds > 0) {
            memeDurationSec = meta.durationInSeconds;
          }
        } catch {
          memeDurationSec = null;
        }
      }

      let finalDurationSec: number;
      if (typeof seg.durationSec === 'number' && seg.durationSec > 0) {
        finalDurationSec = seg.durationSec;
      } else if (memeDurationSec !== null) {
        const minSec = seg.minDurationSec ?? config.defaultMinDurationSec;
        const maxSec = seg.maxDurationSec ?? config.defaultMaxDurationSec;
        finalDurationSec = Math.min(maxSec, Math.max(minSec, memeDurationSec));
      } else {
        finalDurationSec = config.defaultImageDurationSec;
      }

      const durationInFrames = Math.max(1, Math.round(finalDurationSec * fps));
      const memeDurationFrames =
        memeDurationSec !== null ? Math.max(1, Math.round(memeDurationSec * fps)) : null;

      return {
        ...seg,
        resolvedMemeType,
        durationInFrames,
        memeDurationFrames,
      };
    }),
  );

  const totalFrames = Math.max(
    1,
    resolvedSegments.reduce((sum, seg) => sum + seg.durationInFrames, 0),
  );

  return {
    durationInFrames: totalFrames,
    fps,
    width: config.width,
    height: config.height,
    props: {
      config,
      resolvedSegments,
    },
  };
};

const parsedConfig = TimelineConfigSchema.parse(rawTimeline);

const defaultProps: CompilationProps = {
  config: parsedConfig,
  resolvedSegments: parsedConfig.segments.map((seg) => {
    const resolvedMemeType = seg.meme ? resolveMediaType(seg.meme, seg.memeType) : 'image';
    const fallbackSec = seg.durationSec ?? parsedConfig.defaultImageDurationSec;
    return {
      ...seg,
      resolvedMemeType,
      durationInFrames: Math.max(1, Math.round(fallbackSec * parsedConfig.fps)),
      memeDurationFrames: null,
    };
  }),
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="SplitMemeCompilation"
      component={SplitMemeCompilation}
      durationInFrames={defaultProps.resolvedSegments.reduce((s, x) => s + x.durationInFrames, 0)}
      fps={parsedConfig.fps}
      width={parsedConfig.width}
      height={parsedConfig.height}
      defaultProps={defaultProps}
      calculateMetadata={calculateCompilationMetadata}
    />
  );
};
