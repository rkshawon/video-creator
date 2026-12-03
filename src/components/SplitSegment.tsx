import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import type { ResolvedSegment } from '../types';
import { AnimatedText } from './AnimatedText';
import { MediaPane } from './MediaPane';

interface SplitSegmentProps {
  segment: ResolvedSegment;
  index: number;
  total: number;
  fadeFrames: number;
  showProgressBar: boolean;
  showCounterBadge: boolean;
}

export const SplitSegment: React.FC<SplitSegmentProps> = ({
  segment,
  index,
  total,
  fadeFrames,
  showProgressBar,
  showCounterBadge,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = segment;
  const accentColor = segment.accentColor ?? '#facc15';

  const effectiveFade = Math.min(fadeFrames, Math.floor(durationInFrames / 4));
  const fadeOpacity =
    effectiveFade > 0
      ? interpolate(
          frame,
          [0, effectiveFade, durationInFrames - effectiveFade, durationInFrames],
          [0, 1, 1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        )
      : 1;

  const progressPct = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#09090b', opacity: fadeOpacity }}>
      {/* Left 50%: Fixed Poster Image */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '50%',
          height: '100%',
        }}
      >
        <MediaPane
          src={segment.poster}
          mediaType="image"
          fit={segment.posterFit ?? 'contain-blur'}
          segmentDurationFrames={durationInFrames}
        />
      </div>

      {/* Right 50%: Meme (Video or Image) */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: '50%',
          height: '100%',
        }}
      >
        <MediaPane
          src={segment.meme}
          mediaType={segment.resolvedMemeType}
          fit={segment.memeFit ?? 'contain-blur'}
          muted={segment.muted ?? false}
          volume={segment.volume ?? 1}
          segmentDurationFrames={durationInFrames}
          sourceDurationFrames={segment.memeDurationFrames}
        />
      </div>

      {/* Center 50/50 Divider */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          bottom: 0,
          width: 4,
          transform: 'translateX(-50%)',
          background: `linear-gradient(to bottom, transparent, ${accentColor}, transparent)`,
          opacity: 0.75,
          zIndex: 10,
        }}
      />

      {/* Segment Counter Badge */}
      {showCounterBadge && (
        <div
          style={{
            position: 'absolute',
            top: 24,
            left: 24,
            zIndex: 20,
            backgroundColor: 'rgba(9, 9, 11, 0.75)',
            border: `1.5px solid ${accentColor}`,
            color: '#ffffff',
            fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
            fontWeight: 700,
            fontSize: 22,
            padding: '6px 14px',
            borderRadius: 999,
          }}
        >
          {index + 1} / {total}
        </div>
      )}

      {/* Animated Text Overlay */}
      <AnimatedText
        title={segment.title}
        caption={segment.caption}
        durationInFrames={durationInFrames}
        position={segment.textPosition ?? 'bottom'}
        animation={segment.textAnimation ?? 'pop'}
        accentColor={accentColor}
      />

      {/* Segment Progress Bar */}
      {showProgressBar && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 8,
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
            zIndex: 25,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progressPct}%`,
              backgroundColor: accentColor,
            }}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};
