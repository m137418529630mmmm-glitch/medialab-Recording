import React, { useState, useEffect } from 'react';
import {
  X,
  Sliders,
  MousePointer,
  Volume2,
  Mic,
  Timer,
  Keyboard,
  Clock,
  RefreshCw,
  Download,
} from 'lucide-react';
import {
  ToggleSettings,
  StorageSettings,
  SharpnessMode,
  VideoFormat,
  ShortcutStatus,
} from '../types/recorder';
import { Language, translations } from '../utils/translations';
import { UpdateCheckResult } from '../utils/desktopApi';

interface SettingsModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  toggles: ToggleSettings;
  setToggles: React.Dispatch<React.SetStateAction<ToggleSettings>>;
  storage: StorageSettings;
  setStorage: React.Dispatch<React.SetStateAction<StorageSettings>>;
  sharpness: SharpnessMode;
  setSharpness: (mode: SharpnessMode) => void;
  videoFormat: VideoFormat;
  setVideoFormat: (fmt: VideoFormat) => void;
  appVersion: string;
  updateInfo: UpdateCheckResult | null;
  isCheckingUpdate: boolean;
  isInstallingUpdate: boolean;
  updateProgress: number;
  updateStatusMsg: string | null;
  onCheckUpdates: () => void;
  onInstallUpdate: () => void;
  shortcutStatus: ShortcutStatus;
  onUpdateShortcuts: (startStop: string, pauseResume: string) => Promise<void>;
  onSetShortcutsPaused: (paused: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  lang,
  isOpen,
  onClose,
  toggles,
  setToggles,
  storage,
  setStorage,
  sharpness,
  setSharpness,
  videoFormat,
  setVideoFormat,
  appVersion,
  updateInfo,
  isCheckingUpdate,
  isInstallingUpdate,
  updateProgress,
  updateStatusMsg,
  onCheckUpdates,
  onInstallUpdate,
  shortcutStatus,
  onUpdateShortcuts,
  onSetShortcutsPaused,
}) => {
  const [capturingKey, setCapturingKey] = useState<'startStop' | 'pauseResume' | null>(null);
  const [shortcutFeedback, setShortcutFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen && capturingKey) {
      setCapturingKey(null);
      onSetShortcutsPaused(false);
    }
  }, [isOpen, capturingKey, onSetShortcutsPaused]);

  useEffect(() => {
    if (!capturingKey) return;
    const tLocal = translations[lang];
    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        setCapturingKey(null);
        setShortcutFeedback(null);
        onSetShortcutsPaused(false);
        return;
      }

      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        return;
      }

      let mainKey = '';
      if (/^Key([A-Z])$/.test(e.code)) {
        mainKey = e.code.slice(3);
      } else if (/^Digit([0-9])$/.test(e.code)) {
        mainKey = e.code.slice(5);
      } else if (/^F([1-9]|1[0-2])$/.test(e.code)) {
        mainKey = e.code;
      } else if (
        ['Space', 'Insert', 'Delete', 'Home', 'End', 'PageUp', 'PageDown', 'Tab',
         'Backquote', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Semicolon',
         'Quote', 'Comma', 'Period', 'Slash', 'Backslash',
         'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)
      ) {
        mainKey = e.code;
      } else {
        return;
      }

      const isFunctionKey = /^F([1-9]|1[0-2])$/.test(mainKey);
      const parts: string[] = [];
      if (e.ctrlKey) parts.push('Ctrl');
      if (e.altKey) parts.push('Alt');
      if (e.shiftKey) parts.push('Shift');
      if (e.metaKey) parts.push('Super');

      if (parts.length === 0 && !isFunctionKey) {
        setShortcutFeedback(tLocal.shortcutNeedModifier);
        return;
      }

      parts.push(mainKey);
      const combo = parts.join('+');
      const nextStartStop = capturingKey === 'startStop' ? combo : shortcutStatus.startStop;
      const nextPauseResume = capturingKey === 'pauseResume' ? combo : shortcutStatus.pauseResume;

      if (nextStartStop.toUpperCase() === nextPauseResume.toUpperCase()) {
        setShortcutFeedback(tLocal.shortcutDuplicateErr);
        return;
      }

      setCapturingKey(null);
      setShortcutFeedback(null);
      void onUpdateShortcuts(nextStartStop, nextPauseResume);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [capturingKey, lang, shortcutStatus.startStop, shortcutStatus.pauseResume, onUpdateShortcuts, onSetShortcutsPaused]);

  if (!isOpen) return null;
  const t = translations[lang];

  const handleToggle = (key: keyof ToggleSettings) => {
    setToggles((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleAutoStopHoursChange = (hrs: number) => {
    const safeHrs = Math.max(0, Math.min(24, hrs || 0));
    setToggles((prev) => ({ ...prev, autoStopHours: safeHrs }));
  };

  const handleAutoStopMinutesChange = (mins: number) => {
    const safeMins = Math.max(0, Math.min(59, mins || 0));
    setToggles((prev) => ({ ...prev, autoStopMinutes: safeMins }));
  };

  const handleAutoStopSecondsChange = (secs: number) => {
    const safeSecs = Math.max(0, Math.min(59, secs || 0));
    setToggles((prev) => ({ ...prev, autoStopSeconds: safeSecs }));
  };

  const applyPreset = (hrs: number, mins: number, secs: number) => {
    setToggles((prev) => ({
      ...prev,
      autoStopHours: hrs,
      autoStopMinutes: mins,
      autoStopSeconds: secs,
    }));
  };

  const totalAutoStopSecs =
    (toggles.autoStopHours || 0) * 3600 +
    (toggles.autoStopMinutes || 0) * 60 +
    (toggles.autoStopSeconds || 0);

  const formatTargetDuration = (total: number) => {
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] border border-[#E5E2DC] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-5 p-6 animate-in zoom-in-95 duration-150 text-[#1E1D1B]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E2DC]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#F4F3F0] border border-[#E5E2DC] flex items-center justify-center text-[#D85631]">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1E1D1B]">{t.settingsTitle}</h3>
              <p className="text-[11px] text-[#7E7B75]">{t.settingsDesc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] hover:bg-[#F4F3F0] flex items-center justify-center text-[#7E7B75] hover:text-[#1E1D1B] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section 1: Audio & Cursor */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-bold text-[#7E7B75] uppercase tracking-wider">
            {t.audioAndCursor}
          </div>

          <div className="space-y-2">
            <div
              onClick={() => handleToggle('hideCursor')}
              className="p-3 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] hover:border-[#D5D2CB] transition-colors cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <MousePointer className="w-4 h-4 text-[#7E7B75]" />
                <span className="text-xs font-bold text-[#1E1D1B]">{t.hideCursor}</span>
              </div>
              <div
                dir="ltr"
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors ${
                  toggles.hideCursor ? 'bg-[#D85631]' : 'bg-[#D5D2CB]'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${
                    toggles.hideCursor ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>

            <div
              onClick={() => handleToggle('systemAudio')}
              className="p-3 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] hover:border-[#D5D2CB] transition-colors cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-[#7E7B75]" />
                <span className="text-xs font-bold text-[#1E1D1B]">{t.systemAudio}</span>
              </div>
              <div
                dir="ltr"
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors ${
                  toggles.systemAudio ? 'bg-[#D85631]' : 'bg-[#D5D2CB]'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${
                    toggles.systemAudio ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>

            <div
              onClick={() => handleToggle('micAudio')}
              className="p-3 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] hover:border-[#D5D2CB] transition-colors cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <Mic className="w-4 h-4 text-[#7E7B75]" />
                <span className="text-xs font-bold text-[#1E1D1B]">{t.micAudio}</span>
              </div>
              <div
                dir="ltr"
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors ${
                  toggles.micAudio ? 'bg-[#D85631]' : 'bg-[#D5D2CB]'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${
                    toggles.micAudio ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>

            <div
              onClick={() => handleToggle('countdown3s')}
              className="p-3 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] hover:border-[#D5D2CB] transition-colors cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <Timer className="w-4 h-4 text-[#7E7B75]" />
                <span className="text-xs font-bold text-[#1E1D1B]">{t.countdown}</span>
              </div>
              <div
                dir="ltr"
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors ${
                  toggles.countdown3s ? 'bg-[#D85631]' : 'bg-[#D5D2CB]'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${
                    toggles.countdown3s ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Auto-Stop Timer */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-bold text-[#7E7B75] uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#D85631]" />
            <span>{t.autoStopTitle}</span>
          </div>

          <div className="p-3.5 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] space-y-3">
            <div
              onClick={() => handleToggle('autoStopEnabled')}
              className="flex items-center justify-between cursor-pointer"
            >
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-[#1E1D1B] block">{t.autoStopLabel}</span>
                <span className="text-[11px] text-[#7E7B75] block">
                  {t.autoStopTargetNotice} {formatTargetDuration(totalAutoStopSecs > 0 ? totalAutoStopSecs : 300)}
                </span>
              </div>
              <div
                dir="ltr"
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors shrink-0 ${
                  toggles.autoStopEnabled ? 'bg-[#D85631]' : 'bg-[#D5D2CB]'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${
                    toggles.autoStopEnabled ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>

            {toggles.autoStopEnabled && (
              <div className="pt-3 border-t border-[#E5E2DC] space-y-3 animate-in fade-in duration-150">
                <div className="space-y-1.5">
                  <span className="text-[11px] text-[#7E7B75] font-bold block">{t.autoStopDuration}</span>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2 bg-[#F4F3F0] border border-[#E5E2DC] rounded-xl flex flex-col items-center">
                      <span className="text-[10px] text-[#7E7B75] font-bold mb-1">{t.autoStopHours}</span>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        value={toggles.autoStopHours ?? 0}
                        onChange={(e) => handleAutoStopHoursChange(parseInt(e.target.value) || 0)}
                        className="w-full bg-white border border-[#E5E2DC] focus:border-[#D85631] rounded-lg py-1 px-1 text-sm font-mono font-bold text-center text-[#1E1D1B] outline-none"
                      />
                    </div>
                    <div className="p-2 bg-[#F4F3F0] border border-[#E5E2DC] rounded-xl flex flex-col items-center">
                      <span className="text-[10px] text-[#7E7B75] font-bold mb-1">{t.autoStopMinutes}</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={toggles.autoStopMinutes ?? 0}
                        onChange={(e) => handleAutoStopMinutesChange(parseInt(e.target.value) || 0)}
                        className="w-full bg-white border border-[#E5E2DC] focus:border-[#D85631] rounded-lg py-1 px-1 text-sm font-mono font-bold text-center text-[#1E1D1B] outline-none"
                      />
                    </div>
                    <div className="p-2 bg-[#F4F3F0] border border-[#E5E2DC] rounded-xl flex flex-col items-center">
                      <span className="text-[10px] text-[#7E7B75] font-bold mb-1">{t.autoStopSeconds}</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={toggles.autoStopSeconds ?? 0}
                        onChange={(e) => handleAutoStopSecondsChange(parseInt(e.target.value) || 0)}
                        className="w-full bg-white border border-[#E5E2DC] focus:border-[#D85631] rounded-lg py-1 px-1 text-sm font-mono font-bold text-center text-[#1E1D1B] outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] text-[#7E7B75] font-bold uppercase tracking-wider block">
                    {lang === 'en' ? 'Quick Presets' : 'اختيارات سريعة للمدة'}
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: t.preset30s, h: 0, m: 0, s: 30 },
                      { label: t.preset1m, h: 0, m: 1, s: 0 },
                      { label: t.preset2m, h: 0, m: 2, s: 0 },
                      { label: t.preset5m, h: 0, m: 5, s: 0 },
                      { label: t.preset10m, h: 0, m: 10, s: 0 },
                      { label: t.preset15m, h: 0, m: 15, s: 0 },
                      { label: t.preset30m, h: 0, m: 30, s: 0 },
                      { label: t.preset60m, h: 1, m: 0, s: 0 },
                    ].map((preset) => {
                      const isSelected =
                        (toggles.autoStopHours || 0) === preset.h &&
                        (toggles.autoStopMinutes || 0) === preset.m &&
                        (toggles.autoStopSeconds || 0) === preset.s;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyPreset(preset.h, preset.m, preset.s)}
                          className={`py-1.5 px-1 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer text-center ${
                            isSelected
                              ? 'bg-[#D85631] text-white border-[#D85631] shadow-sm'
                              : 'bg-[#F4F3F0] text-[#1E1D1B] border-[#E5E2DC] hover:bg-[#EAE8E2]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-2.5 bg-[#F4F3F0] rounded-xl border border-[#E5E2DC] flex items-center justify-between text-xs">
                  <span className="text-[#7E7B75] font-bold">{t.autoStopTargetNotice}</span>
                  <span className="text-[#D85631] font-mono font-black text-xs bg-white px-2 py-0.5 rounded border border-[#E5E2DC]" dir="ltr">
                    {formatTargetDuration(totalAutoStopSecs)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Bitrate & Quality */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-[#7E7B75] uppercase tracking-wider">{t.bitrateTitle}</div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'ultra', label: t.ultraQuality },
              { id: 'high', label: t.highQuality },
              { id: 'balanced', label: t.balancedQuality },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSharpness(item.id as SharpnessMode)}
                className={`py-2 px-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer truncate ${
                  sharpness === item.id
                    ? 'bg-[#D85631] text-white border-[#D85631]'
                    : 'bg-[#FFFFFF] text-[#1E1D1B] border-[#E5E2DC] hover:bg-[#F4F3F0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Section 4: Format */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-[#7E7B75] uppercase tracking-wider">{t.formatTitle}</div>
          <div className="grid grid-cols-3 gap-2">
            {(['mp4', 'mkv', 'mov'] as VideoFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setVideoFormat(fmt)}
                className={`py-2 px-2 text-xs font-bold rounded-xl uppercase font-mono border transition-colors cursor-pointer ${
                  videoFormat === fmt
                    ? 'bg-[#D85631] text-white border-[#D85631]'
                    : 'bg-[#FFFFFF] text-[#1E1D1B] border-[#E5E2DC] hover:bg-[#F4F3F0]'
                }`}
              >
                .{fmt}
              </button>
            ))}
          </div>

          <div
            onClick={() => setStorage((prev) => ({ ...prev, autoSequential: !prev.autoSequential }))}
            className="p-2.5 bg-[#F4F3F0] rounded-xl border border-[#E5E2DC] hover:border-[#D5D2CB] flex items-center justify-between text-xs cursor-pointer transition-colors"
          >
            <span className="font-bold text-[#1E1D1B]">{t.autoSequential}</span>
            <div
              dir="ltr"
              className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors shrink-0 ${
                storage.autoSequential ? 'bg-[#D85631]' : 'bg-[#D5D2CB]'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${
                  storage.autoSequential ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Section 5: Hotkeys */}
        <div className="space-y-2 pt-2 border-t border-[#E5E2DC]">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-bold text-[#7E7B75] uppercase tracking-wider flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5" />
              <span>{t.shortcutsTitle}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCapturingKey(null);
                setShortcutFeedback(null);
                void onUpdateShortcuts('Ctrl+Shift+R', 'Ctrl+Shift+P');
              }}
              className="text-[11px] font-bold text-[#7E7B75] hover:text-[#D85631] transition-colors cursor-pointer"
            >
              {t.shortcutReset}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                const next = capturingKey === 'startStop' ? null : 'startStop';
                setCapturingKey(next);
                setShortcutFeedback(null);
                onSetShortcutsPaused(next !== null);
              }}
              className={`p-2 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                capturingKey === 'startStop'
                  ? 'bg-[#FFF4F0] border-[#D85631]'
                  : 'bg-[#F4F3F0] border-[#E5E2DC] hover:border-[#D85631]/50'
              }`}
            >
              <span className="truncate font-bold text-[#1E1D1B]">{t.startStopKey}</span>
              <kbd
                className={`font-mono font-bold px-2 py-0.5 rounded border text-[10px] shrink-0 ${
                  capturingKey === 'startStop'
                    ? 'bg-[#D85631] text-white border-[#D85631]'
                    : shortcutStatus.startStopActive
                    ? 'bg-white text-[#1E1D1B] border-[#E5E2DC]'
                    : 'bg-red-50 text-red-700 border-red-300'
                }`}
                dir="ltr"
              >
                {capturingKey === 'startStop' ? t.shortcutPressKeys : shortcutStatus.startStop}
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = capturingKey === 'pauseResume' ? null : 'pauseResume';
                setCapturingKey(next);
                setShortcutFeedback(null);
                onSetShortcutsPaused(next !== null);
              }}
              className={`p-2 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                capturingKey === 'pauseResume'
                  ? 'bg-[#FFF4F0] border-[#D85631]'
                  : 'bg-[#F4F3F0] border-[#E5E2DC] hover:border-[#D85631]/50'
              }`}
            >
              <span className="truncate font-bold text-[#1E1D1B]">{t.pauseResumeKey}</span>
              <kbd
                className={`font-mono font-bold px-2 py-0.5 rounded border text-[10px] shrink-0 ${
                  capturingKey === 'pauseResume'
                    ? 'bg-[#D85631] text-white border-[#D85631]'
                    : shortcutStatus.pauseResumeActive
                    ? 'bg-white text-[#1E1D1B] border-[#E5E2DC]'
                    : 'bg-red-50 text-red-700 border-red-300'
                }`}
                dir="ltr"
              >
                {capturingKey === 'pauseResume' ? t.shortcutPressKeys : shortcutStatus.pauseResume}
              </kbd>
            </button>
          </div>
          <div className="text-[11px] text-[#7E7B75]">{t.shortcutClickToChange}</div>
          {(shortcutFeedback || shortcutStatus.error) && (
            <div className="text-[11px] font-bold text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              {shortcutFeedback || shortcutStatus.error}
            </div>
          )}
        </div>

        {/* Section 6: App Updates */}
        <div className="space-y-2 pt-2 border-t border-[#E5E2DC]">
          <div className="text-[11px] font-bold text-[#7E7B75] uppercase tracking-wider flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5 text-[#D85631]" />
            <span>{t.updatesTitle}</span>
          </div>
          <div className="p-3 bg-[#F4F3F0] rounded-xl border border-[#E5E2DC] space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-[#1E1D1B]">{t.currentVersion}: </span>
                <span className="font-mono font-bold text-[#D85631]" dir="ltr">v{appVersion}</span>
              </div>
              <button
                type="button"
                disabled={isCheckingUpdate || isInstallingUpdate}
                onClick={onCheckUpdates}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#FAF9F7] disabled:opacity-60 text-[#1E1D1B] text-xs font-bold rounded-lg border border-[#E5E2DC] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                <span>{isCheckingUpdate ? t.checkingUpdates : t.checkUpdates}</span>
              </button>
            </div>

            {updateStatusMsg && (
              <div className="text-[11px] font-bold text-[#7E7B75]">{updateStatusMsg}</div>
            )}

            {updateInfo?.available && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E2DC]">
                <span className="text-xs font-bold text-[#D85631]" dir="ltr">v{updateInfo.version}</span>
                <button
                  type="button"
                  disabled={isInstallingUpdate}
                  onClick={onInstallUpdate}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#D85631] hover:bg-[#C24623] disabled:opacity-60 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isInstallingUpdate ? `${t.downloadingUpdate} ${updateProgress}%` : t.installUpdate}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-[#E5E2DC] flex items-center justify-between gap-3">
          <span className="text-[11px] font-mono font-bold text-[#7E7B75]" dir="ltr">
            Design: MO.MAGDY
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#D85631] hover:bg-[#C24623] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            {t.saveAndClose}
          </button>
        </div>
      </div>
    </div>
  );
};
