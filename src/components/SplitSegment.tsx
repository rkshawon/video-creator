import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { ResolvedSegment } from '../types';
import { AnimatedText } from './AnimatedText';
import { EndScreenCta } from './EndScreenCta';
import { MediaPane } from './MediaPane';
import { PosterDetailsCard } from './PosterDetailsCard';

function resolvePosterSrc(src: string): string {
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ''));
}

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
  const { width, height } = useVideoConfig();
  const isVertical = height > width;
  const { durationInFrames } = segment;
  const accentColor = segment.accentColor ?? '#facc15';
  const hasStats = Boolean(segment.stats);
  const textScope = segment.textScope ?? (hasStats ? 'right' : 'full');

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

  const posterBoxStyle: React.CSSProperties = isVertical
    ? { position: 'absolute', left: 0, top: 0, width: '100%', height: '50%', overflow: 'hidden' }
    : { position: 'absolute', left: 0, top: 0, width: '50%', height: '100%', overflow: 'hidden' };

  const memeBoxStyle: React.CSSProperties = isVertical
    ? { position: 'absolute', left: 0, bottom: 0, width: '100%', height: '50%', overflow: 'hidden' }
    : { position: 'absolute', right: 0, top: 0, width: '50%', height: '100%', overflow: 'hidden' };

  const dividerStyle: React.CSSProperties = isVertical
    ? {
        position: 'absolute',
        left: 0,
        right: 0,
        top: '50%',
        height: 4,
        transform: 'translateY(-50%)',
        background: `linear-gradient(to right, transparent, ${accentColor}, transparent)`,
        opacity: 0.8,
        zIndex: 10,
      }
    : {
        position: 'absolute',
        left: '50%',
        top: 0,
        bottom: 0,
        width: 4,
        transform: 'translateX(-50%)',
        background: `linear-gradient(to bottom, transparent, ${accentColor}, transparent)`,
        opacity: 0.75,
        zIndex: 10,
      };

  return (
    <AbsoluteFill style={{ backgroundColor: '#09090b', opacity: fadeOpacity }}>
      {/* Poster Pane: Left 50% (landscape) or Top 50% (vertical Shorts) */}
      <div style={posterBoxStyle}>
        {hasStats && segment.stats ? (
          <AbsoluteFill style={{ backgroundColor: '#09090b' }}>
            <Img
              src={resolvePosterSrc(segment.poster)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'blur(28px) brightness(0.35)',
                transform: 'scale(1.12)',
              }}
            />
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: isVertical ? '28px 28px 18px' : '36px 40px 144px',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingBottom: isVertical ? 12 : 22,
                }}
              >
                <Img
                  src={resolvePosterSrc(segment.poster)}
                  style={{
                    height: '100%',
                    width: 'auto',
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    borderRadius: 16,
                    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)',
                    border: '2px solid rgba(255, 255, 255, 0.16)',
                  }}
                />
              </div>

              <PosterDetailsCard
                title={segment.title}
                stats={segment.stats}
                accentColor={accentColor}
                compact={isVertical}
                segmentDurationFrames={durationInFrames}
              />
            </div>
          </AbsoluteFill>
        ) : (
          <MediaPane
            src={segment.poster}
            mediaType="image"
            fit={segment.posterFit ?? 'contain-blur'}
            segmentDurationFrames={durationInFrames}
          />
        )}
      </div>

      {/* Meme Pane: Right 50% (landscape) or Bottom 50% (vertical Shorts) */}
      <div style={memeBoxStyle}>
        {segment.cta ? (
          <EndScreenCta
            cta={segment.cta}
            accentColor={accentColor}
            paneWidth={isVertical ? width : width / 2}
            paneHeight={isVertical ? height / 2 : height}
          />
        ) : segment.meme ? (
          <MediaPane
            src={segment.meme}
            mediaType={segment.resolvedMemeType}
            fit={segment.memeFit ?? 'contain-blur'}
            muted={segment.muted ?? false}
            volume={segment.volume ?? 1}
            segmentDurationFrames={durationInFrames}
            sourceDurationFrames={segment.memeDurationFrames}
          />
        ) : null}
      </div>

      {/* Center 50/50 Divider */}
      <div style={dividerStyle} />

      {/* Segment Counter Badge */}
      {showCounterBadge && total > 1 && index >= 0 && (
        <div
          style={{
            position: 'absolute',
            top: isVertical ? 28 : 24,
            left: isVertical ? 28 : 24,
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
        title={hasStats ? undefined : segment.title}
        caption={segment.caption}
        durationInFrames={durationInFrames}
        position={segment.textPosition ?? 'bottom'}
        animation={segment.textAnimation ?? 'pop'}
        accentColor={accentColor}
        scope={textScope}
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
