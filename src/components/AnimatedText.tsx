import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { TextAnimation, TextPosition } from '../types';

interface AnimatedTextProps {
  title?: string;
  caption?: string;
  durationInFrames: number;
  position?: TextPosition;
  animation?: TextAnimation;
  accentColor?: string;
  scope?: 'full' | 'right';
}

export const AnimatedText: React.FC<AnimatedTextProps> = ({
  title,
  caption,
  durationInFrames,
  position = 'bottom',
  animation = 'pop',
  accentColor = '#facc15',
  scope = 'full',
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  if (!title && !caption) return null;

  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.8 },
  });

  const exitStart = Math.max(0, durationInFrames - Math.min(12, Math.floor(durationInFrames / 4)));
  const exitOpacity =
    durationInFrames > 16
      ? interpolate(frame, [exitStart, durationInFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  const baseFade = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  let transform = 'none';
  let opacity = baseFade * exitOpacity;

  if (animation === 'pop') {
    const scale = interpolate(enterSpring, [0, 1], [0.82, 1]);
    transform = `scale(${scale})`;
  } else if (animation === 'slide-up') {
    const translateY = interpolate(enterSpring, [0, 1], [44, 0]);
    transform = `translateY(${translateY}px)`;
  } else if (animation === 'fade') {
    opacity = interpolate(frame, [0, 15], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) * exitOpacity;
  }

  // Typewriter reveals caption characters across the first ~65% of the segment
  let visibleCaption = caption ?? '';
  if (animation === 'typewriter' && caption) {
    const revealEnd = Math.max(15, Math.floor(durationInFrames * 0.65));
    const progress = interpolate(frame, [4, revealEnd], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const charCount = Math.floor(progress * caption.length);
    visibleCaption = caption.slice(0, charCount);
  }

  const fontSizeScale = (width / 1920) * (scope === 'right' ? 0.84 : 1);
  const titleFontSize = Math.round(28 * fontSizeScale);
  const captionFontSize = Math.round(44 * fontSizeScale);

  const positionStyle: React.CSSProperties =
    position === 'top'
      ? { top: 44, bottom: 'auto' }
      : position === 'center'
        ? { top: '50%', transform: `translateY(-50%) ${transform === 'none' ? '' : transform}` }
        : { bottom: 52, top: 'auto' };

  return (
    <div
      style={{
        position: 'absolute',
        left: scope === 'right' ? '50%' : 0,
        right: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingLeft: scope === 'right' ? 36 : 64,
        paddingRight: scope === 'right' ? 36 : 64,
        pointerEvents: 'none',
        zIndex: 20,
        opacity,
        ...positionStyle,
        ...(position !== 'center' ? { transform } : {}),
      }}
    >
      {title && (
        <div
          style={{
            backgroundColor: accentColor,
            color: '#09090b',
            fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
            fontWeight: 800,
            fontSize: titleFontSize,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            padding: `${Math.round(8 * fontSizeScale)}px ${Math.round(20 * fontSizeScale)}px`,
            borderRadius: 999,
            marginBottom: caption ? Math.round(12 * fontSizeScale) : 0,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          }}
        >
          {title}
        </div>
      )}

      {caption && (
        <div
          style={{
            maxWidth: '86%',
            backgroundColor: 'rgba(9, 9, 11, 0.82)',
            border: `2px solid ${accentColor}`,
            color: '#ffffff',
            fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
            fontWeight: 700,
            fontSize: captionFontSize,
            lineHeight: 1.25,
            textAlign: 'center',
            padding: `${Math.round(16 * fontSizeScale)}px ${Math.round(28 * fontSizeScale)}px`,
            borderRadius: 18,
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
            textShadow: '0 2px 6px rgba(0, 0, 0, 0.7)',
          }}
        >
          {visibleCaption}
          {animation === 'typewriter' && visibleCaption.length < caption.length && (
            <span style={{ color: accentColor }}>|</span>
          )}
        </div>
      )}
    </div>
  );
};
