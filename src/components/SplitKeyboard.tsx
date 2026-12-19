import { Layers, ArrowUp } from 'lucide-react';
import {
  FINGER_INFO,
  getColumnStagger,
  getKeyball61ColumnStagger,
  getThumbRows,
  KEYBALL61_LEFT_COLS,
  KEYBALL61_RIGHT_BOTTOM_ROW,
  KEYBALL61_RIGHT_COLS,
  KEYBOARD_PRESETS,
  LEFT_ALPHA_ROWS,
  LEFT_NUM_ROW,
  RIGHT_ALPHA_ROWS,
  RIGHT_NUM_ROW,
} from '../data/keyboardLayout';
import { getKeyAvgLatency, getKeyErrorRate, normalizeStatKey } from '../engine/typingEngine';
import type {
  HandSide,
  KeyboardPreset,
  KeyDefinition,
  KeyStats,
  SpaceThumb,
  TargetKeyHint,
} from '../types';
import { HandGuide } from './HandGuide';

interface SplitKeyboardProps {
  preset: KeyboardPreset;
  spaceThumb: SpaceThumb;
  showFingerColors?: boolean;
  showHandGuide?: boolean;
  targetHint?: TargetKeyHint | null;
  lastPressedKeyId?: string | null;
  lastPressedOk?: boolean;
  // Heatmap mode for Stats page
  heatmapMode?: 'errors' | 'speed' | null;
  keyStats?: Record<string, KeyStats>;
  selectedStatKey?: string | null;
  onSelectStatKey?: (key: string) => void;
  centerLabel?: string;
}

function getHeatmapStyle(
  stat: KeyStats | undefined,
  mode: 'errors' | 'speed',
): React.CSSProperties | undefined {
  if (!stat) return undefined;
  const total = stat.hits + stat.errors;
  if (total === 0) return undefined;

  if (mode === 'errors') {
    const rate = getKeyErrorRate(stat);
    if (rate <= 2) {
      return { backgroundColor: 'rgba(91, 194, 140, 0.2)', borderColor: 'rgba(91, 194, 140, 0.5)' };
    }
    if (rate <= 8) {
      return { backgroundColor: 'rgba(230, 168, 76, 0.22)', borderColor: 'rgba(230, 168, 76, 0.55)' };
    }
    const alpha = Math.min(0.45, 0.25 + rate / 80);
    return { backgroundColor: `rgba(228, 107, 107, ${alpha.toFixed(2)})`, borderColor: 'rgba(228, 107, 107, 0.72)' };
  }

  // speed mode
  const avg = getKeyAvgLatency(stat);
  if (avg === 0) return undefined;
  if (avg <= 165) {
    return { backgroundColor: 'rgba(91, 194, 140, 0.2)', borderColor: 'rgba(91, 194, 140, 0.5)' };
  }
  if (avg <= 280) {
    return { backgroundColor: 'rgba(230, 168, 76, 0.22)', borderColor: 'rgba(230, 168, 76, 0.55)' };
  }
  return { backgroundColor: 'rgba(228, 107, 107, 0.3)', borderColor: 'rgba(228, 107, 107, 0.65)' };
}

function buildColumns(
  hand: HandSide,
  preset: KeyboardPreset,
): KeyDefinition[][] {
  const meta = KEYBOARD_PRESETS[preset];
  const alphaRows = hand === 'left' ? LEFT_ALPHA_ROWS : RIGHT_ALPHA_ROWS;
  const numRow = hand === 'left' ? LEFT_NUM_ROW : RIGHT_NUM_ROW;

  const colIndices = meta.hasOuterCols
    ? [0, 1, 2, 3, 4, 5]
    : hand === 'left'
      ? [1, 2, 3, 4, 5]
      : [0, 1, 2, 3, 4];

  return colIndices.map((col) => {
    const keys: KeyDefinition[] = [];
    if (meta.hasNumRow) {
      const nk = numRow.find((k) => k.col === col);
      if (nk) keys.push(nk);
    }
    for (const row of alphaRows) {
      const k = row.find((item) => item.col === col);
      if (k) keys.push(k);
    }
    return keys;
  });
}

export function SplitKeyboard({
  preset,
  spaceThumb,
  showFingerColors = true,
  showHandGuide = true,
  targetHint = null,
  lastPressedKeyId = null,
  lastPressedOk = true,
  heatmapMode = null,
  keyStats = {},
  selectedStatKey = null,
  onSelectStatKey,
  centerLabel,
}: SplitKeyboardProps) {
  const isKb61 = preset === 'keyball61';
  const leftCols = isKb61 ? KEYBALL61_LEFT_COLS : buildColumns('left', preset);
  const rightCols = isKb61 ? KEYBALL61_RIGHT_COLS : buildColumns('right', preset);
  const thumbs = getThumbRows(spaceThumb);
  const meta = KEYBOARD_PRESETS[preset];

  const renderKey = (keyDef: KeyDefinition) => {
    const isTarget = !heatmapMode && targetHint?.keyId === keyDef.id;
    const isModTarget =
      !heatmapMode &&
      (targetHint?.shiftKeyId === keyDef.id || targetHint?.symKeyId === keyDef.id);
    const isPressed = !heatmapMode && lastPressedKeyId === keyDef.id;

    const statKey = keyDef.char ? normalizeStatKey(keyDef.char) : null;
    const stat = statKey && heatmapMode ? keyStats[statKey] : undefined;
    const total = stat ? stat.hits + stat.errors : 0;
    const heatStyle = heatmapMode ? getHeatmapStyle(stat, heatmapMode) : undefined;
    const isSelected = Boolean(heatmapMode && statKey && selectedStatKey === statKey);

    const classes = ['kb-key'];
    if (keyDef.special) classes.push('special');
    if (keyDef.width && keyDef.width > 1.1) classes.push('wide');
    if (isTarget) classes.push('target');
    else if (isModTarget) classes.push('mod-target');
    if (isPressed) classes.push(lastPressedOk ? 'pressed-ok' : 'pressed-err');
    if (heatmapMode && statKey) classes.push('heatmap-btn');
    if (isSelected) classes.push('heatmap-selected');

    const statBadge =
      heatmapMode && total > 0
        ? heatmapMode === 'errors'
          ? `${Math.round(getKeyErrorRate(stat))}%`
          : `${getKeyAvgLatency(stat)}`
        : null;

    const content = (
      <>
        {keyDef.shiftLabel && !heatmapMode && (
          <span className="kb-key-shift">{keyDef.shiftLabel}</span>
        )}
        <span className="kb-key-label">{keyDef.label}</span>
        {keyDef.homing && <span className="kb-homing-bar" aria-hidden="true" />}
        {!heatmapMode && (isKb61 || !meta.hasNumRow) && keyDef.symbolLayerLabel && (
          <span className="kb-key-sym" aria-hidden="true">
            {keyDef.symbolLayerLabel}
          </span>
        )}
        {!heatmapMode && showFingerColors && !keyDef.special && (
          <span
            className="kb-finger-bar"
            style={{ backgroundColor: FINGER_INFO[keyDef.finger].colorVar }}
            aria-hidden="true"
          />
        )}
        {statBadge && <span className="kb-key-stat">{statBadge}</span>}
      </>
    );

    if (heatmapMode && statKey) {
      return (
        <button
          key={keyDef.id}
          type="button"
          className={classes.join(' ')}
          style={heatStyle}
          onClick={() => onSelectStatKey?.(statKey)}
          title={`${keyDef.label} — ${total} lượt gõ`}
        >
          {content}
        </button>
      );
    }

    return (
      <div key={keyDef.id} className={classes.join(' ')} style={heatStyle}>
        {content}
      </div>
    );
  };

  const activeFingerInfo = targetHint?.finger ? FINGER_INFO[targetHint.finger] : null;
  const secondaryFinger = targetHint?.needsSymLayer
    ? (isKb61 ? 'RT' : (thumbs.left.find((k) => k.special === 'sym')?.finger ?? 'LT'))
    : targetHint?.shiftFinger ?? null;

  const renderCenterBay = () => (
    <div className="kb-center-bay" aria-live="polite">
      {heatmapMode ? (
        <>
          <span className="kb-bay-sub" style={{ fontWeight: 600, color: 'var(--text)' }}>
            {centerLabel ?? (heatmapMode === 'errors' ? 'Tỷ lệ lỗi' : 'Tốc độ phím')}
          </span>
          <span className="kb-bay-sub">
            {heatmapMode === 'errors'
              ? 'Xanh ≤2% · Vàng ≤8% · Đỏ >8%'
              : 'Xanh ≤165ms · Vàng ≤280ms · Đỏ >280ms'}
          </span>
          <span className="kb-bay-sub" style={{ fontSize: 10 }}>
            Nhấn từng phím để xem chi tiết
          </span>
        </>
      ) : targetHint ? (
        <>
          <div className="kb-bay-target">{targetHint.displayLabel || '—'}</div>
          <div className="kb-bay-finger">
            {activeFingerInfo ? activeFingerInfo.label : 'Chọn phím trên bàn phím'}
          </div>
          {targetHint.needsSymLayer && (
            <span className="kb-bay-pill sym">
              <Layers size={11} />
              {targetHint.symNote ?? (isKb61 ? 'Layer 3' : 'Sym Layer')}
            </span>
          )}
          {targetHint.needsShift && (
            <span className="kb-bay-pill">
              <ArrowUp size={11} />
              Giữ Shift ({targetHint.shiftFinger ? FINGER_INFO[targetHint.shiftFinger].shortLabel : 'đối tay'})
            </span>
          )}
          {!targetHint.needsSymLayer && !targetHint.needsShift && activeFingerInfo && (
            <span className="kb-bay-sub">{meta.shortLabel} · Matrix</span>
          )}
        </>
      ) : (
        <>
          <span className="kb-bay-finger">Colemak-DH</span>
          <span className="kb-bay-sub">{meta.label}</span>
        </>
      )}
    </div>
  );

  if (isKb61) {
    return (
      <div className="split-kb-wrapper">
        <div className="split-kb-board kb61">
          {/* Keyball 61 Left Half: 6 full cols + inner col 6 (- beside V, L1 thumb) */}
          <div className="kb-half">
            <div className="kb-cols" style={{ alignItems: 'flex-start' }}>
              {KEYBALL61_LEFT_COLS.map((colKeys, idx) => {
                const colNum = colKeys[0]?.col ?? idx;
                const isInner = colNum === 6;
                const offset = getKeyball61ColumnStagger('left', colNum);
                return (
                  <div
                    key={`kb61-l-${colNum}`}
                    className={`kb-col ${isInner ? 'kb61-inner-left' : ''}`}
                    style={{ transform: `translateY(${offset}px)` }}
                  >
                    {colKeys.map(renderKey)}
                  </div>
                );
              })}
            </div>
          </div>

          {renderCenterBay()}

          {/* Keyball 61 Right Half: inner col (=) + 6 staggered cols + bottom row with trackball */}
          <div className="kb-half">
            <div className="kb-cols" style={{ alignItems: 'flex-end' }}>
              {KEYBALL61_RIGHT_COLS.map((colKeys, idx) => {
                const colNum = colKeys[0]?.col ?? idx;
                const isInner = colNum === 0;
                const offset = getKeyball61ColumnStagger('right', colNum);
                return (
                  <div
                    key={`kb61-r-${colNum}`}
                    className={`kb-col ${isInner ? 'kb61-inner-right' : ''}`}
                    style={{ transform: `translateY(${offset}px)` }}
                  >
                    {colKeys.map(renderKey)}
                  </div>
                );
              })}
            </div>
            <div className="kb61-right-bottom">
              <div className="kb61-right-thumbs">
                {renderKey(KEYBALL61_RIGHT_BOTTOM_ROW[0])}
                {renderKey(KEYBALL61_RIGHT_BOTTOM_ROW[1])}
              </div>
              <div className="kb61-trackball-socket" aria-hidden="true" title="Trackball Keyball 61">
                <div className="kb61-trackball" />
              </div>
              <div className="kb61-right-outer-mods">
                {renderKey(KEYBALL61_RIGHT_BOTTOM_ROW[2])}
                {renderKey(KEYBALL61_RIGHT_BOTTOM_ROW[3])}
                {renderKey(KEYBALL61_RIGHT_BOTTOM_ROW[4])}
              </div>
            </div>
          </div>
        </div>

        {!heatmapMode && showHandGuide && (
          <HandGuide activeFinger={targetHint?.finger ?? null} secondaryFinger={secondaryFinger} />
        )}
      </div>
    );
  }

  return (
    <div className="split-kb-wrapper">
      <div className="split-kb-board">
        {/* Left Half */}
        <div className="kb-half">
          <div className="kb-cols">
            {leftCols.map((colKeys, idx) => {
              const colNum = colKeys[0]?.col ?? idx;
              const offset = getColumnStagger('left', colNum, preset);
              return (
                <div
                  key={`l-col-${colNum}`}
                  className="kb-col"
                  style={{ transform: `translateY(${offset}px)` }}
                >
                  {colKeys.map(renderKey)}
                </div>
              );
            })}
          </div>
          <div className="kb-thumb-row left" style={{ marginTop: meta.hasStagger ? 10 : 4 }}>
            {thumbs.left.map(renderKey)}
          </div>
        </div>

        {renderCenterBay()}

        {/* Right Half */}
        <div className="kb-half">
          <div className="kb-cols">
            {rightCols.map((colKeys, idx) => {
              const colNum = colKeys[0]?.col ?? idx;
              const offset = getColumnStagger('right', colNum, preset);
              return (
                <div
                  key={`r-col-${colNum}`}
                  className="kb-col"
                  style={{ transform: `translateY(${offset}px)` }}
                >
                  {colKeys.map(renderKey)}
                </div>
              );
            })}
          </div>
          <div className="kb-thumb-row right" style={{ marginTop: meta.hasStagger ? 10 : 4 }}>
            {thumbs.right.map(renderKey)}
          </div>
        </div>
      </div>

      {!heatmapMode && showHandGuide && (
        <HandGuide activeFinger={targetHint?.finger ?? null} secondaryFinger={secondaryFinger} />
      )}
    </div>
  );
}
