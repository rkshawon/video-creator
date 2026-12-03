import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PosterStats, VerdictTone } from '../types';

interface PosterDetailsCardProps {
  title?: string;
  stats: PosterStats;
  accentColor?: string;
}

const VERDICT_COLORS: Record<VerdictTone, { bg: string; border: string; text: string }> = {
  flop: { bg: '#dc2626', border: '#fca5a5', text: '#ffffff' },
  average: { bg: '#d97706', border: '#fcd34d', text: '#ffffff' },
  hit: { bg: '#16a34a', border: '#86efac', text: '#ffffff' },
  blockbuster: { bg: '#9333ea', border: '#d8b4fe', text: '#ffffff' },
};

export const PosterDetailsCard: React.FC<PosterDetailsCardProps> = ({
  title,
  stats,
  accentColor = '#facc15',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const budgetSpring = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const earningSpring = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const verdictSpring = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 10, stiffness: 200, mass: 0.7 },
  });

  const tone: VerdictTone = stats.verdictTone ?? 'flop';
  const verdictStyle = VERDICT_COLORS[tone];

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: 'rgba(9, 9, 11, 0.88)',
        border: `2px solid ${accentColor}`,
        borderRadius: 20,
        padding: '20px 24px',
        boxShadow: '0 18px 40px rgba(0, 0, 0, 0.65)',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        opacity: interpolate(cardEnter, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(cardEnter, [0, 1], [24, 0])}px)`,
      }}
    >
      {title && (
        <div
          style={{
            color: accentColor,
            fontSize: 30,
            fontWeight: 900,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
            marginBottom: 14,
            textAlign: 'center',
          }}
        >
          {title}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 14,
          marginBottom: 14,
        }}
      >
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: 14,
            padding: '12px 16px',
            textAlign: 'center',
            opacity: interpolate(budgetSpring, [0, 1], [0, 1]),
            transform: `scale(${interpolate(budgetSpring, [0, 1], [0.85, 1])})`,
          }}
        >
          <div
            style={{
              color: '#a1a1aa',
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 4,
            }}
          >
            {stats.budgetLabel ?? 'Budget'}
          </div>
          <div style={{ color: '#ffffff', fontSize: 30, fontWeight: 800 }}>{stats.budget}</div>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: 14,
            padding: '12px 16px',
            textAlign: 'center',
            opacity: interpolate(earningSpring, [0, 1], [0, 1]),
            transform: `scale(${interpolate(earningSpring, [0, 1], [0.85, 1])})`,
          }}
        >
          <div
            style={{
              color: '#a1a1aa',
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 4,
            }}
          >
            {stats.earningLabel ?? 'Total Earning'}
          </div>
          <div style={{ color: '#ffffff', fontSize: 30, fontWeight: 800 }}>{stats.earning}</div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          backgroundColor: verdictStyle.bg,
          border: `2px solid ${verdictStyle.border}`,
          borderRadius: 14,
          padding: '10px 18px',
          opacity: interpolate(verdictSpring, [0, 1], [0, 1]),
          transform: `scale(${interpolate(verdictSpring, [0, 1], [1.22, 1])})`,
          boxShadow: '0 8px 24px rgba(220, 38, 38, 0.45)',
        }}
      >
        <span
          style={{
            color: 'rgba(255, 255, 255, 0.88)',
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
          }}
        >
          {stats.verdictLabel ?? 'Status'}:
        </span>
        <span
          style={{
            color: verdictStyle.text,
            fontSize: 28,
            fontWeight: 900,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          {stats.verdict}
        </span>
      </div>
    </div>
  );
};
