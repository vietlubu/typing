import { X } from 'lucide-react';
import { KEYBOARD_PRESETS } from '../data/keyboardLayout';
import { playKeySound } from '../engine/sound';
import type {
  ErrorMode,
  KeyboardPreset,
  SoundProfile,
  UserSettings,
  VietnameseMode,
} from '../types';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdate: (patch: Partial<UserSettings>) => void;
  onClose: () => void;
}

const PRESET_ORDER: KeyboardPreset[] = ['keyball61', 'split-3x6', 'split-3x5', 'split-4x6', 'ortho'];

export function SettingsModal({ settings, onUpdate, onClose }: SettingsModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="settings-modal-title" className="modal-title">
            Cài đặt bàn phím & trải nghiệm gõ
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng cài đặt">
            <X size={16} />
          </button>
        </div>

        {/* Physical Preset */}
        <div className="settings-group">
          <div className="settings-label">Loại bàn phím vật lý</div>
          <div className="preset-grid">
            {PRESET_ORDER.map((presetId) => {
              const meta = KEYBOARD_PRESETS[presetId];
              return (
                <button
                  key={presetId}
                  type="button"
                  className={`preset-card ${settings.preset === presetId ? 'active' : ''}`}
                  onClick={() => onUpdate({ preset: presetId })}
                >
                  <div className="preset-card-title">{meta.label}</div>
                  <div className="preset-card-desc">{meta.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Space thumb */}
        <div className="settings-group">
          <div className="settings-label">Ngón cái bấm Space</div>
          <div className="option-row">
            <button
              type="button"
              className={`seg-btn ${settings.spaceThumb === 'right' ? 'active' : ''}`}
              onClick={() => onUpdate({ spaceThumb: 'right' })}
            >
              Ngón cái phải (mặc định)
            </button>
            <button
              type="button"
              className={`seg-btn ${settings.spaceThumb === 'left' ? 'active' : ''}`}
              onClick={() => onUpdate({ spaceThumb: 'left' })}
            >
              Ngón cái trái
            </button>
          </div>
        </div>

        {/* Emulate Colemak-DH from QWERTY */}
        <div className="settings-group">
          <div className="toggle-row">
            <div>
              <div className="settings-label">Giả lập Colemak-DH từ bàn phím QWERTY</div>
              <div className="settings-hint">
                <strong>TẮT</strong> nếu bàn phím Split (QMK/ZMK) hoặc OS đã nạp sẵn Colemak-DH.
                <strong> BẬT</strong> nếu bạn đang test tạm trên laptop QWERTY.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.emulateColemakFromQwerty}
              className={`switch-btn ${settings.emulateColemakFromQwerty ? 'on' : ''}`}
              onClick={() =>
                onUpdate({ emulateColemakFromQwerty: !settings.emulateColemakFromQwerty })
              }
            />
          </div>
        </div>

        {/* Vietnamese mode */}
        <div className="settings-group">
          <div className="settings-label">Chế độ gõ Tiếng Việt</div>
          <div className="option-row">
            {(
              [
                ['telex', 'Telex tích hợp (gợi ý từng phím)'],
                ['ime', 'IME hệ thống (Unikey / EVKey / OpenKey)'],
              ] as Array<[VietnameseMode, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${settings.vietnameseMode === val ? 'active' : ''}`}
                onClick={() => onUpdate({ vietnameseMode: val })}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Default error mode */}
        <div className="settings-group">
          <div className="settings-label">Chế độ xử lý lỗi mặc định</div>
          <div className="option-row">
            {(
              [
                ['flow', 'Thực tế (Gõ tiếp & Backspace)'],
                ['must-backspace', 'Bắt buộc xóa ngay (Bksp)'],
                ['stop-on-error', 'Gõ đè không cần xóa (kiểu cũ)'],
              ] as Array<[ErrorMode, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${settings.errorMode === val ? 'active' : ''}`}
                onClick={() => onUpdate({ errorMode: val })}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className="settings-hint">
            Dùng <strong>Backspace</strong> để xóa từng ký tự hoặc <strong>Alt/Ctrl + Backspace</strong> để xóa cả từ.
          </div>
        </div>

        {/* Sound */}
        <div className="settings-group">
          <div className="settings-label">Âm thanh phím</div>
          <div className="option-row">
            {(
              [
                ['thock', 'Thock (PBT trầm)'],
                ['clicky', 'Clicky (giòn)'],
                ['soft', 'Soft (êm)'],
                ['off', 'Tắt'],
              ] as Array<[SoundProfile, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${settings.soundProfile === val ? 'active' : ''}`}
                onClick={() => {
                  onUpdate({ soundProfile: val });
                  if (val !== 'off') {
                    playKeySound(val, settings.soundVolume);
                  }
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
          {settings.soundProfile !== 'off' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
              <span className="settings-hint">Âm lượng</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={settings.soundVolume}
                onChange={(e) => onUpdate({ soundVolume: Number(e.target.value) })}
                onPointerUp={(e) => playKeySound(settings.soundProfile, Number(e.currentTarget.value))}
                onKeyUp={(e) => playKeySound(settings.soundProfile, Number(e.currentTarget.value))}
                style={{ flex: 1, accentColor: 'var(--accent)' }}
              />
              <span className="settings-hint tabular" style={{ minWidth: 36, textAlign: 'right' }}>
                {Math.round(settings.soundVolume * 100)}%
              </span>
            </div>
          )}
        </div>

        {/* Visual toggles */}
        <div className="settings-group">
          <div className="settings-label">Hiển thị hỗ trợ</div>
          <div className="toggle-row">
            <span className="settings-label" style={{ fontWeight: 500 }}>Bàn phím ảo Split</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showKeyboard}
              className={`switch-btn ${settings.showKeyboard ? 'on' : ''}`}
              onClick={() => onUpdate({ showKeyboard: !settings.showKeyboard })}
            />
          </div>
          <div className="toggle-row">
            <span className="settings-label" style={{ fontWeight: 500 }}>Dải màu 10 ngón trên keycap</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showFingerColors}
              className={`switch-btn ${settings.showFingerColors ? 'on' : ''}`}
              onClick={() => onUpdate({ showFingerColors: !settings.showFingerColors })}
            />
          </div>
          <div className="toggle-row">
            <span className="settings-label" style={{ fontWeight: 500 }}>Bàn tay chỉ dẫn dưới bàn phím</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showHandGuide}
              className={`switch-btn ${settings.showHandGuide ? 'on' : ''}`}
              onClick={() => onUpdate({ showHandGuide: !settings.showHandGuide })}
            />
          </div>
          <div className="toggle-row">
            <span className="settings-label" style={{ fontWeight: 500 }}>Mẹo tư thế trong bài học</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showTips}
              className={`switch-btn ${settings.showTips ? 'on' : ''}`}
              onClick={() => onUpdate({ showTips: !settings.showTips })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
