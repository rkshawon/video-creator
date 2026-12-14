import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { EndScreenCta as EndScreenCtaConfig } from '../types';

function resolveSrc(src: string): string {
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ''));
}

// The panel is drawn on a 960x1080 grid (one landscape half) and scaled to the pane.
// Row positions match the four rows of the scorecard card on the left half, so both halves line up.
const DESIGN_W = 960;
const DESIGN_H = 1080;
const ROW_X = 112;
const ROW_W = 738;
const ROW_H = 90;
const ROW_TOP = [397, 527, 657, 787];
const ROW_MID = ROW_TOP.map((t) => t + ROW_H / 2);
const BELL_SIZE = ROW_H;

const UI_FONT = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const HEAD_FONT = 'Impact, "Anton", "Arial Black", sans-serif';

// Material Design icon paths (24x24 viewBox).
const ICON = {
  thumbUp:
    'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
  bell:
    'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
  comment: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z',
  share:
    'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z',
  check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
};

const Icon: React.FC<{ path: string; size: number; color: string; style?: React.CSSProperties }> = ({
  path,
  size,
  color,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0, ...style }}>
    <path d={path} fill={color} />
  </svg>
);

type Point = { x: number; y: number };

interface EndScreenCtaProps {
  cta: EndScreenCtaConfig;
  accentColor: string;
  paneWidth: number;
  paneHeight: number;
}

export const EndScreenCta: React.FC<EndScreenCtaProps> = ({
  cta,
  accentColor,
  paneWidth,
  paneHeight,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = (s: number) => Math.round(s * fps);

  // Click timeline.
  const CLICK = {
    like: sec(2.3),
    subscribe: sec(3.45),
    bell: sec(4.45),
    comment: sec(5.5),
    share: sec(6.6),
  };
  const cursorIn = sec(1.45);
  const cursorExitEnd = sec(7.6);
  const travel = sec(0.6);

  const P: Record<keyof typeof CLICK, Point> = {
    like: { x: 340, y: ROW_MID[0] },
    subscribe: { x: 340, y: ROW_MID[1] },
    bell: { x: ROW_X + ROW_W - BELL_SIZE / 2, y: ROW_MID[1] },
    comment: { x: 340, y: ROW_MID[2] },
    share: { x: 340, y: ROW_MID[3] },
  };
  const START: Point = { x: 900, y: 1010 };
  const EXIT: Point = { x: 1010, y: 1140 };

  const legs: { from: Point; to: Point; end: number }[] = [
    { from: START, to: P.like, end: CLICK.like },
    { from: P.like, to: P.subscribe, end: CLICK.subscribe },
    { from: P.subscribe, to: P.bell, end: CLICK.bell },
    { from: P.bell, to: P.comment, end: CLICK.comment },
    { from: P.comment, to: P.share, end: CLICK.share },
    { from: P.share, to: EXIT, end: cursorExitEnd },
  ];

  let cursor = START;
  for (const leg of legs) {
    if (frame <= leg.end) {
      const t = interpolate(frame, [leg.end - travel, leg.end - 2], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      });
      cursor = { x: leg.from.x + (leg.to.x - leg.from.x) * t, y: leg.from.y + (leg.to.y - leg.from.y) * t };
      break;
    }
    cursor = leg.to;
  }

  // 0..1..0 bump around a click, used to press the button and the cursor.
  const press = (click: number) =>
    interpolate(frame - click, [-2, 1, 7], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const after = (click: number) => frame >= click;

  const cursorOpacity = interpolate(frame, [cursorIn, cursorIn + 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorPress = Math.max(...Object.values(CLICK).map(press));

  // Entrances.
  const headingPop = spring({ frame: frame - 2, fps, config: { damping: 12, stiffness: 170, mass: 0.8 } });
  const channelIn = spring({ frame: frame - 8, fps, config: { damping: 16, stiffness: 150 } });
  const rowIn = (i: number) => spring({ frame: frame - (14 + i * 5), fps, config: { damping: 16, stiffness: 160 } });
  const footerIn = interpolate(frame, [sec(1), sec(1.4)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rowShell = (i: number, extra: React.CSSProperties, pressClick?: number): React.CSSProperties => {
    const p = rowIn(i);
    const scale = pressClick === undefined ? 1 : 1 - 0.05 * press(pressClick);
    return {
      position: 'absolute',
      left: ROW_X,
      top: ROW_TOP[i],
      width: ROW_W,
      height: ROW_H,
      boxSizing: 'border-box',
      borderRadius: 18,
      display: 'flex',
      alignItems: 'center',
      gap: 22,
      padding: '0 30px',
      opacity: p,
      transform: `translateX(${(1 - p) * 90}px) scale(${scale})`,
      fontFamily: UI_FONT,
      fontWeight: 800,
      fontSize: 40,
      letterSpacing: 0.5,
      color: '#ffffff',
      boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
      ...extra,
    };
  };

  const typed = (text: string | undefined, click: number) =>
    text ? text.slice(0, Math.max(0, Math.floor((frame - click - 4) * 1.5))) : '';

  // Like: thumb pops and turns blue.
  const liked = after(CLICK.like);
  const thumbPop = 1 + 0.35 * interpolate(frame - CLICK.like, [0, 4, 12], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const plusOne = interpolate(frame - CLICK.like, [0, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Subscribe: red button turns grey "SUBSCRIBED".
  const subscribed = after(CLICK.subscribe);

  // Bell: rings on click and again every few seconds.
  const bellOn = after(CLICK.bell);
  const bt = bellOn ? (frame - CLICK.bell) % sec(2.6) : -1;
  const bellAngle = bt >= 0 ? 24 * Math.sin(bt * 0.9) * Math.exp(-bt / 11) : 0;
  const bellPress = 1 - 0.08 * press(CLICK.bell);

  const scale = Math.min(paneWidth / DESIGN_W, paneHeight / DESIGN_H);

  const clickSound = cta.clickSound;
  const bellSound = cta.bellSound;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0a0a14', overflow: 'hidden' }}>
      {/* Channel-banner colours: dark navy with a purple glow top-left and a teal glow bottom-right */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 75% 55% at 10% 12%, rgba(147, 51, 234, 0.28), transparent 70%),' +
            'radial-gradient(ellipse 75% 55% at 92% 92%, rgba(6, 182, 212, 0.22), transparent 70%),' +
            'linear-gradient(180deg, #0d0b1c 0%, #0a0a14 100%)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: DESIGN_W,
          height: DESIGN_H,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        {/* Heading, level with "FINAL SCORECARD" */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 160,
            height: 110,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: HEAD_FONT,
            fontSize: 74,
            color: accentColor,
            letterSpacing: 1,
            textShadow:
              '3px 3px 0 #000, -3px 3px 0 #000, 3px -3px 0 #000, -3px -3px 0 #000, 0 4px 0 #000, 0 8px 18px rgba(0,0,0,0.6)',
            transform: `scale(${interpolate(headingPop, [0, 1], [0.7, 1])})`,
            opacity: Math.min(1, headingPop * 1.5),
          }}
        >
          {cta.heading ?? 'THANKS FOR WATCHING!'}
        </div>

        {/* Channel line, level with the scorecard subtitle */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 262,
            height: 76,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            opacity: channelIn,
            transform: `translateY(${(1 - channelIn) * 24}px)`,
          }}
        >
          {cta.avatar && (
            <Img
              src={resolveSrc(cta.avatar)}
              style={{
                width: 76,
                height: 76,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid rgba(255,255,255,0.85)',
                boxShadow: '0 6px 18px rgba(0,0,0,0.6)',
              }}
            />
          )}
          <span
            style={{
              fontFamily: UI_FONT,
              fontWeight: 700,
              fontSize: 36,
              color: '#f4f4f5',
              textShadow: '0 3px 10px rgba(0,0,0,0.8)',
            }}
          >
            {cta.channelName}
          </span>
        </div>

        {/* Row 1: LIKE */}
        <div
          style={rowShell(
            0,
            {
              border: '4px solid #3ea6ff',
              backgroundColor: liked ? 'rgba(20, 60, 100, 0.92)' : 'rgba(14, 14, 17, 0.92)',
            },
            CLICK.like,
          )}
        >
          <Icon
            path={ICON.thumbUp}
            size={52}
            color={liked ? '#3ea6ff' : '#ffffff'}
            style={{ transform: `scale(${thumbPop})` }}
          />
          <span>{liked ? 'LIKED' : 'LIKE'}</span>
          <div style={{ flex: 1 }} />
          {liked && (
            <span
              style={{
                fontSize: 36,
                color: '#3ea6ff',
                opacity: 1 - plusOne,
                transform: `translateY(${-plusOne * 40}px)`,
              }}
            >
              +1
            </span>
          )}
          {liked && <Icon path={ICON.check} size={46} color="#3ea6ff" style={{ opacity: plusOne }} />}
        </div>

        {/* Row 2: SUBSCRIBE + bell */}
        <div
          style={{
            ...rowShell(1, { padding: 0, gap: 16, boxShadow: 'none' }),
          }}
        >
          <div
            style={{
              flex: 1,
              height: '100%',
              borderRadius: 18,
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
              backgroundColor: subscribed ? '#3f3f46' : '#e50914',
              border: subscribed ? '4px solid #71717a' : '4px solid #ff4d4d',
              color: subscribed ? '#e4e4e7' : '#ffffff',
              transform: `scale(${1 - 0.05 * press(CLICK.subscribe)})`,
              boxShadow: subscribed ? '0 12px 30px rgba(0,0,0,0.45)' : '0 12px 34px rgba(229, 9, 20, 0.45)',
            }}
          >
            {subscribed && <Icon path={ICON.check} size={46} color="#e4e4e7" />}
            <span>{subscribed ? 'SUBSCRIBED' : 'SUBSCRIBE'}</span>
          </div>
          <div
            style={{
              width: BELL_SIZE,
              height: BELL_SIZE,
              flexShrink: 0,
              borderRadius: 18,
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: bellOn ? 'rgba(80, 64, 10, 0.92)' : 'rgba(14, 14, 17, 0.92)',
              border: `4px solid ${bellOn ? '#facc15' : '#e4e4e7'}`,
              transform: `scale(${bellPress})`,
              boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
            }}
          >
            <Icon
              path={ICON.bell}
              size={50}
              color={bellOn ? '#facc15' : '#ffffff'}
              style={{ transform: `rotate(${bellAngle}deg)`, transformOrigin: '50% 12%' }}
            />
          </div>
        </div>

        {/* Row 3: COMMENT */}
        <div
          style={rowShell(
            2,
            {
              border: '4px solid #facc15',
              backgroundColor: 'rgba(14, 14, 17, 0.92)',
            },
            CLICK.comment,
          )}
        >
          <Icon path={ICON.comment} size={50} color="#facc15" />
          <span>COMMENT</span>
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 27, fontWeight: 600, color: '#e4e4e7', whiteSpace: 'nowrap' }}>
            {typed(cta.commentPrompt, CLICK.comment)}
          </span>
        </div>

        {/* Row 4: SHARE */}
        <div
          style={rowShell(
            3,
            {
              border: '4px solid #22c55e',
              backgroundColor: 'rgba(14, 14, 17, 0.92)',
            },
            CLICK.share,
          )}
        >
          <Icon path={ICON.share} size={50} color="#22c55e" />
          <span>SHARE</span>
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 27, fontWeight: 600, color: '#e4e4e7', whiteSpace: 'nowrap' }}>
            {typed(cta.sharePrompt, CLICK.share)}
          </span>
        </div>

        {/* Footer, level with the scorecard's bottom line */}
        {cta.footer && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 972,
              textAlign: 'center',
              fontFamily: UI_FONT,
              fontWeight: 700,
              fontSize: 30,
              color: '#e4e4e7',
              textShadow: '0 3px 10px rgba(0,0,0,0.85)',
              opacity: footerIn,
            }}
          >
            {cta.footer}
          </div>
        )}

        {/* Click ripples */}
        {(Object.keys(CLICK) as (keyof typeof CLICK)[]).map((key) => {
          const t = frame - CLICK[key];
          if (t < 0 || t > 16) return null;
          const r = interpolate(t, [0, 16], [12, 80]);
          return (
            <div
              key={key}
              style={{
                position: 'absolute',
                left: P[key].x - r,
                top: P[key].y - r,
                width: r * 2,
                height: r * 2,
                borderRadius: '50%',
                border: '4px solid rgba(255,255,255,0.9)',
                opacity: interpolate(t, [0, 16], [0.8, 0]),
              }}
            />
          );
        })}

        {/* Mouse cursor (tip at the point) */}
        {frame >= cursorIn && frame <= cursorExitEnd && (
          <svg
            width={46}
            height={62}
            viewBox="0 0 23 31"
            style={{
              position: 'absolute',
              left: cursor.x - 4,
              top: cursor.y - 2,
              opacity: cursorOpacity,
              transform: `scale(${1 - 0.18 * cursorPress})`,
              transformOrigin: '4px 2px',
              filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.6))',
            }}
          >
            <path
              d="M2 1 L2 24 L7.5 18.6 L11.2 27.4 L15 25.8 L11.3 17.2 L19 17.2 Z"
              fill="#ffffff"
              stroke="#000000"
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      {clickSound &&
        Object.values(CLICK).map((click) => (
          <Sequence key={`click-${click}`} from={click} durationInFrames={sec(0.5)}>
            <Audio src={resolveSrc(clickSound)} volume={0.8} />
          </Sequence>
        ))}
      {bellSound && (
        <Sequence from={CLICK.bell + 2} durationInFrames={sec(1.3)}>
          <Audio src={resolveSrc(bellSound)} volume={0.45} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
