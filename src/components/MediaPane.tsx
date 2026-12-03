import React from 'react';
import { AbsoluteFill, Img, Loop, OffthreadVideo, staticFile } from 'remotion';
import type { FitMode } from '../types';

function resolveSrc(src: string): string {
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ''));
}

interface MediaPaneProps {
  src: string;
  mediaType: 'video' | 'image';
  fit?: FitMode;
  muted?: boolean;
  volume?: number;
  segmentDurationFrames: number;
  sourceDurationFrames?: number | null;
  backgroundColor?: string;
}

export const MediaPane: React.FC<MediaPaneProps> = ({
  src,
  mediaType,
  fit = 'contain-blur',
  muted = false,
  volume = 1,
  segmentDurationFrames,
  sourceDurationFrames,
  backgroundColor = '#09090b',
}) => {
  const resolvedSrc = resolveSrc(src);

  const renderElement = (objectFit: 'cover' | 'contain', isBackdrop: boolean) => {
    const style: React.CSSProperties = {
      width: '100%',
      height: '100%',
      objectFit,
      ...(isBackdrop
        ? {
            filter: 'blur(28px) brightness(0.45)',
            transform: 'scale(1.12)',
          }
        : {}),
    };

    if (mediaType === 'image') {
      return <Img src={resolvedSrc} style={style} />;
    }

    const videoNode = (
      <OffthreadVideo
        src={resolvedSrc}
        muted={isBackdrop || muted}
        volume={isBackdrop ? 0 : volume}
        style={style}
      />
    );

    if (sourceDurationFrames && sourceDurationFrames > 0 && sourceDurationFrames < segmentDurationFrames) {
      return <Loop durationInFrames={sourceDurationFrames}>{videoNode}</Loop>;
    }

    return videoNode;
  };

  return (
    <AbsoluteFill style={{ backgroundColor, overflow: 'hidden' }}>
      {fit === 'contain-blur' && (
        <AbsoluteFill>{renderElement('cover', true)}</AbsoluteFill>
      )}
      <AbsoluteFill
        style={
          fit === 'contain-blur'
            ? { padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }
            : undefined
        }
      >
        {renderElement(fit === 'cover' ? 'cover' : 'contain', false)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
