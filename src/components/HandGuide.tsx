import { FINGER_INFO } from '../data/keyboardLayout';
import type { FingerId } from '../types';

interface HandGuideProps {
  activeFinger: FingerId | null;
  secondaryFinger?: FingerId | null; // e.g. Shift or Sym thumb
}

function fingerFill(id: FingerId, active: FingerId | null, secondary: FingerId | null) {
  if (id === active) return FINGER_INFO[id].colorVar;
  if (id === secondary) return 'var(--info)';
  return 'var(--surface)';
}

function fingerStroke(id: FingerId, active: FingerId | null, secondary: FingerId | null) {
  if (id === active) return FINGER_INFO[id].colorVar;
  if (id === secondary) return 'var(--info)';
  return 'var(--border-strong)';
}

export function HandGuide({ activeFinger, secondaryFinger = null }: HandGuideProps) {
  const op = (id: FingerId) =>
    id === activeFinger || id === secondaryFinger ? 1 : 0.7;

  return (
    <div className="hand-guide" aria-hidden="true">
      {/* Left Hand */}
      <svg width="166" height="92" viewBox="0 0 166 92">
        {/* Palm */}
        <rect
          x="16"
          y="46"
          width="98"
          height="40"
          rx="16"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.2"
        />
        {/* LP Pinky */}
        <rect
          x="16"
          y="20"
          width="18"
          height="36"
          rx="9"
          fill={fingerFill('LP', activeFinger, secondaryFinger)}
          stroke={fingerStroke('LP', activeFinger, secondaryFinger)}
          strokeWidth="1.5"
          opacity={op('LP')}
        />
        {/* LR Ring */}
        <rect
          x="40"
          y="8"
          width="20"
          height="46"
          rx="10"
          fill={fingerFill('LR', activeFinger, secondaryFinger)}
          stroke={fingerStroke('LR', activeFinger, secondaryFinger)}
          strokeWidth="1.5"
          opacity={op('LR')}
        />
        {/* LM Middle */}
        <rect
          x="66"
          y="3"
          width="20"
          height="50"
          rx="10"
          fill={fingerFill('LM', activeFinger, secondaryFinger)}
          stroke={fingerStroke('LM', activeFinger, secondaryFinger)}
          strokeWidth="1.5"
          opacity={op('LM')}
        />
        {/* LI Index */}
        <rect
          x="92"
          y="10"
          width="20"
          height="44"
          rx="10"
          fill={fingerFill('LI', activeFinger, secondaryFinger)}
          stroke={fingerStroke('LI', activeFinger, secondaryFinger)}
          strokeWidth="1.5"
          opacity={op('LI')}
        />
        {/* LT Thumb */}
        <g transform="rotate(34 128 64)">
          <rect
            x="118"
            y="42"
            width="20"
            height="40"
            rx="10"
            fill={fingerFill('LT', activeFinger, secondaryFinger)}
            stroke={fingerStroke('LT', activeFinger, secondaryFinger)}
            strokeWidth="1.5"
            opacity={op('LT')}
          />
        </g>
        <text x="65" y="72" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="600">
          Tay trái
        </text>
      </svg>

      {/* Right Hand */}
      <svg width="166" height="92" viewBox="0 0 166 92">
        {/* Palm */}
        <rect
          x="52"
          y="46"
          width="98"
          height="40"
          rx="16"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.2"
        />
        {/* RT Thumb */}
        <g transform="rotate(-34 38 64)">
          <rect
            x="28"
            y="42"
            width="20"
            height="40"
            rx="10"
            fill={fingerFill('RT', activeFinger, secondaryFinger)}
            stroke={fingerStroke('RT', activeFinger, secondaryFinger)}
            strokeWidth="1.5"
            opacity={op('RT')}
          />
        </g>
        {/* RI Index */}
        <rect
          x="54"
          y="10"
          width="20"
          height="44"
          rx="10"
          fill={fingerFill('RI', activeFinger, secondaryFinger)}
          stroke={fingerStroke('RI', activeFinger, secondaryFinger)}
          strokeWidth="1.5"
          opacity={op('RI')}
        />
        {/* RM Middle */}
        <rect
          x="80"
          y="3"
          width="20"
          height="50"
          rx="10"
          fill={fingerFill('RM', activeFinger, secondaryFinger)}
          stroke={fingerStroke('RM', activeFinger, secondaryFinger)}
          strokeWidth="1.5"
          opacity={op('RM')}
        />
        {/* RR Ring */}
        <rect
          x="106"
          y="8"
          width="20"
          height="46"
          rx="10"
          fill={fingerFill('RR', activeFinger, secondaryFinger)}
          stroke={fingerStroke('RR', activeFinger, secondaryFinger)}
          strokeWidth="1.5"
          opacity={op('RR')}
        />
        {/* RP Pinky */}
        <rect
          x="132"
          y="20"
          width="18"
          height="36"
          rx="9"
          fill={fingerFill('RP', activeFinger, secondaryFinger)}
          stroke={fingerStroke('RP', activeFinger, secondaryFinger)}
          strokeWidth="1.5"
          opacity={op('RP')}
        />
        <text x="101" y="72" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="600">
          Tay phải
        </text>
      </svg>
    </div>
  );
}
