import React from 'react';
import { AbsoluteFill, Audio, Series, staticFile } from 'remotion';
import type { CompilationProps } from '../types';
import { SplitSegment } from '../components/SplitSegment';

function resolveAudioSrc(src: string): string {
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ''));
}

export const SplitMemeCompilation: React.FC<CompilationProps> = ({ config, resolvedSegments }) => {
  // The counter badge numbers only film segments (those with stats); intro/outro cards get no badge.
  const filmTotal = resolvedSegments.filter((s) => s.stats).length;
  let filmIndex = -1;
  return (
    <AbsoluteFill style={{ backgroundColor: '#09090b' }}>
      {config.backgroundMusic && (
        <Audio
          src={resolveAudioSrc(config.backgroundMusic)}
          volume={config.backgroundMusicVolume}
          loop
        />
      )}

      <Series>
        {resolvedSegments.map((segment, index) => (
          <Series.Sequence
            key={`${segment.poster}-${segment.meme}-${index}`}
            durationInFrames={segment.durationInFrames}
          >
            <SplitSegment
              segment={segment}
              index={segment.stats ? ++filmIndex : -1}
              total={filmTotal}
              fadeFrames={config.fadeFrames}
              showProgressBar={config.showProgressBar}
              showCounterBadge={config.showCounterBadge}
            />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
