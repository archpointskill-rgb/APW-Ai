import React from 'react';
import { PATTERN_CATALOG } from '../lib/patternData.ts';
import type { PatternCode } from '../types/ekasa.ts';

interface PatternSvgProps {
  code: PatternCode;
  size?: number;
  className?: string;
}

export const PatternSvg: React.FC<PatternSvgProps> = ({ code, size = 76, className = '' }) => {
  const meta = PATTERN_CATALOG[code] || PATTERN_CATALOG.L;
  const style = meta.ridgeStyle;

  const renderRidges = () => {
    switch (style) {
      case 'concentric':
      case 'elongated_concentric': {
        const rxScale = style === 'elongated_concentric' ? 0.68 : 1;
        return (
          <>
            {[7, 13, 19, 25, 31].map((r) => (
              <ellipse
                key={r}
                cx={50}
                cy={48}
                rx={r * rxScale}
                ry={r * 1.1}
                fill="none"
                stroke="#4F1519"
                strokeWidth="2.1"
              />
            ))}
            <circle cx={50} cy={48} r={2.8} fill="#6B1E24" />
            <polygon points="16,74 21,66 26,74" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
            <polygon points="74,74 79,66 84,74" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
          </>
        );
      }

      case 'spiral':
      case 'elongated_spiral': {
        const sx = style === 'elongated_spiral' ? 0.72 : 1;
        const d = `M 50 48 ${Array.from({ length: 54 })
          .map((_, i) => {
            const angle = i * 0.44;
            const r = 2 + i * 0.54;
            const x = 50 + Math.cos(angle) * r * sx;
            const y = 48 + Math.sin(angle) * r * 1.05;
            return `L ${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join(' ')}`;
        return (
          <>
            <path d={d} fill="none" stroke="#4F1519" strokeWidth="2.1" strokeLinecap="round" />
            <circle cx={50} cy={48} r={2.8} fill="#6B1E24" />
            <polygon points="15,75 20,67 25,75" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
            <polygon points="75,75 80,67 85,75" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
          </>
        );
      }

      case 'double_loop':
      case 'imploding':
      case 'composite': {
        const tight = style === 'imploding' ? 0.78 : 1;
        return (
          <>
            <path
              d={`M 20 74 C 24 44, ${38 * tight + 12} 22, 52 38 C 60 48, 42 58, 36 46`}
              fill="none"
              stroke="#4F1519"
              strokeWidth="2.2"
            />
            <path
              d={`M 80 26 C 76 56, 62 78, 48 62 C 40 52, 58 42, 64 54`}
              fill="none"
              stroke="#6B1E24"
              strokeWidth="2.2"
            />
            <ellipse cx={50} cy={50} rx={32} ry={34} fill="none" stroke="#4F1519" strokeWidth="1.7" strokeDasharray="3 2" />
            <circle cx={42} cy={44} r={2.5} fill="#6B1E24" />
            <circle cx={58} cy={56} r={2.5} fill="#6B1E24" />
            <polygon points="14,76 19,68 24,76" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
            <polygon points="76,76 81,68 86,76" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
          </>
        );
      }

      case 'peacock_ulnar':
      case 'peacock_radial': {
        const flip = style === 'peacock_radial';
        return (
          <g transform={flip ? 'translate(100,0) scale(-1,1)' : undefined}>
            {[16, 22, 28].map((o) => (
              <path
                key={o}
                d={`M 16 ${78 - o * 0.4} Q 50 ${28 - o * 0.35}, 84 ${78 - o * 0.4}`}
                fill="none"
                stroke="#4F1519"
                strokeWidth="1.9"
              />
            ))}
            <circle cx={52} cy={46} r={10} fill="none" stroke="#6B1E24" strokeWidth="2.1" />
            <circle cx={52} cy={46} r={5} fill="none" stroke="#6B1E24" strokeWidth="2" />
            <circle cx={52} cy={46} r={2.3} fill="#6B1E24" />
            <polygon points="15,75 20,67 25,75" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
            <polygon points="72,62 77,54 82,62" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
          </g>
        );
      }

      case 'ulnar_loop':
      case 'radial_loop':
      case 'falling_ulnar':
      case 'falling_radial': {
        const isRadial = style === 'radial_loop' || style === 'falling_radial';
        const isFalling = style === 'falling_ulnar' || style === 'falling_radial';
        return (
          <g transform={isRadial ? 'translate(100,0) scale(-1,1)' : undefined}>
            {[0, 1, 2, 3, 4].map((idx) => {
              const offset = idx * 6.5;
              const topY = isFalling ? 34 + idx * 4 : 22 + idx * 5;
              return (
                <path
                  key={idx}
                  d={`M 84 ${78 - offset} Q ${40 - idx * 2} ${topY}, 34 ${54 + idx * 2} Q 34 ${68 + idx * 1.5}, 84 ${84 - offset * 0.5}`}
                  fill="none"
                  stroke="#4F1519"
                  strokeWidth="2"
                />
              );
            })}
            <circle cx={44} cy={isFalling ? 52 : 46} r={2.8} fill="#6B1E24" />
            <polygon points="16,74 21,66 26,74" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
          </g>
        );
      }

      case 'plain_arch':
        return (
          <>
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <path
                key={idx}
                d={`M 12 ${78 - idx * 8} Q 50 ${48 - idx * 7}, 88 ${78 - idx * 8}`}
                fill="none"
                stroke="#4F1519"
                strokeWidth="2.1"
              />
            ))}
          </>
        );

      case 'tented_arch':
      case 'tented_ulnar':
      case 'tented_radial': {
        const hookDir = style === 'tented_radial' ? -12 : style === 'tented_ulnar' ? 12 : 0;
        return (
          <>
            <line x1={50} y1={76} x2={50 + hookDir * 0.4} y2={26} stroke="#6B1E24" strokeWidth="2.5" />
            {hookDir !== 0 && (
              <path
                d={`M ${50 + hookDir * 0.4} 26 Q ${50 + hookDir * 1.4} 32, ${50 + hookDir * 0.8} 44`}
                fill="none"
                stroke="#6B1E24"
                strokeWidth="2.3"
              />
            )}
            {[0, 1, 2, 3].map((idx) => (
              <path
                key={idx}
                d={`M 12 ${78 - idx * 9} Q 50 ${34 - idx * 6}, 88 ${78 - idx * 9}`}
                fill="none"
                stroke="#4F1519"
                strokeWidth="2"
              />
            ))}
          </>
        );
      }

      case 'accidental':
      default:
        return (
          <>
            <circle cx={42} cy={42} r={12} fill="none" stroke="#4F1519" strokeWidth="2.1" />
            <path d="M 16 74 Q 50 18, 84 74" fill="none" stroke="#6B1E24" strokeWidth="2.1" />
            <path d="M 52 54 Q 76 40, 74 68" fill="none" stroke="#4F1519" strokeWidth="2.1" />
            <circle cx={42} cy={42} r={2.5} fill="#6B1E24" />
            <polygon points="16,76 21,68 26,76" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
            <polygon points="74,76 79,68 84,76" fill="#C9A227" stroke="#4F1519" strokeWidth="1" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] ${className}`}
      aria-label={`${code} ${meta.name}`}
    >
      {renderRidges()}
      <text
        x="8"
        y="16"
        fontSize="11"
        fontWeight="700"
        fill="#6B1E24"
        fontFamily="JetBrains Mono, monospace"
      >
        {code}
      </text>
    </svg>
  );
};
