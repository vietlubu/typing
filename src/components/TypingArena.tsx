import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Keyboard,
  Languages,
  Lightbulb,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { mapKeyboardEventToChar, resolveTargetKey } from '../data/keyboardLayout';
import { playCompleteSound, playErrorSound, playKeySound } from '../engine/sound';
import {
  applyTelexKey,
  getNextTelexHintKey,
  tokenizeVietnameseText,
  wordToTelexSequence,
} from '../engine/telex';
import {
  calculateAccuracy,
  calculateNetWpm,
  calculateRawWpm,
  calculateStars,
  formatDuration,
  getCharClasses,
  getWeakestKeys,
  recordKeySample,
  resolveTypedCharStatus,
  resolveViWordResult,
  skipLeadingIndentation,
} from '../engine/typingEngine';
import type { CharStatus, KeyStats, Lesson, SessionRecord, UserSettings, ViWordResult } from '../types';
import { LessonCompleteModal } from './LessonCompleteModal';
import { SplitKeyboard } from './SplitKeyboard';

interface TypingArenaProps {
  lesson: Lesson;
  settings: UserSettings;
  hasNextLesson: boolean;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onCompleteSession: (
    session: SessionRecord,
    keyStats: Record<string, KeyStats>,
    isCurriculumLesson: boolean,
  ) => void;
  onNextLesson: () => void;
  onPracticeWeak: (keys: string[]) => void;
  onBack: () => void;
}

export function TypingArena({
  lesson,
  settings,
  hasNextLesson,
  onUpdateSettings,
  onCompleteSession,
  onNextLesson,
  onPracticeWeak,
  onBack,
}: TypingArenaProps) {
  const isCode = lesson.mode === 'code';
  const isVietnamese = lesson.mode === 'vietnamese';
  const text = lesson.text;

  // Vietnamese tokens (used when isVietnamese is true)
  const viTokens = useMemo(
    () => (isVietnamese ? tokenizeVietnameseText(text) : []),
    [isVietnamese, text],
  );

  // Shared typing state
  const [cursor, setCursor] = useState(0);
  const [charStatuses, setCharStatuses] = useState<Array<CharStatus>>(
    () => new Array(text.length).fill(null),
  );
  const [typedChars, setTypedChars] = useState<Array<string | null>>(
    () => new Array(text.length).fill(null),
  );
  const [pendingWrongChar, setPendingWrongChar] = useState<string | null>(null);
  const [currentError, setCurrentError] = useState(false);
  const [errorFlash, setErrorFlash] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [correctHits, setCorrectHits] = useState(0);
  const [errorHits, setErrorHits] = useState(0);
  const [totalKeys, setTotalKeys] = useState(0);
  const [sessionKeyStats, setSessionKeyStats] = useState<Record<string, KeyStats>>({});
  const [isFocused, setIsFocused] = useState(true);
  const [completedSession, setCompletedSession] = useState<SessionRecord | null>(null);

  // Vietnamese word state
  const [viWordIdx, setViWordIdx] = useState(0);
  const [viComposed, setViComposed] = useState('');
  const [viRaw, setViRaw] = useState('');
  const [viNeedsBackspace, setViNeedsBackspace] = useState(false);
  const [viWordResults, setViWordResults] = useState<Array<ViWordResult>>(
    () => new Array(viTokens.length).fill(null),
  );
  const [viWordBuffers, setViWordBuffers] = useState<Array<{ raw: string; composed: string }>>(
    () => new Array(viTokens.length).fill({ raw: '', composed: '' }),
  );
  const [viImeValue, setViImeValue] = useState('');
  const imeInputRef = useRef<HTMLInputElement>(null);
  const isComposingRef = useRef(false);

  // SplitKeyboard press feedback
  const [lastPressedKeyId, setLastPressedKeyId] = useState<string | null>(null);
  const [lastPressedOk, setLastPressedOk] = useState(true);
  const pressTimerRef = useRef<number | null>(null);
  const lastKeyTimeRef = useRef<number | null>(null);
  const activeCharRef = useRef<HTMLSpanElement | null>(null);
  const activeViWordRef = useRef<HTMLSpanElement | null>(null);

  // Synced mutable ref so ultra-fast rolls (<16ms) never read stale React closures
  const stateRef = useRef({
    cursor: 0,
    charStatuses: new Array<CharStatus>(text.length).fill(null),
    typedChars: new Array<string | null>(text.length).fill(null),
    everErrored: new Array<boolean>(text.length).fill(false),
    pendingWrongChar: null as string | null,
    startedAt: null as number | null,
    correctHits: 0,
    errorHits: 0,
    totalKeys: 0,
    sessionKeyStats: {} as Record<string, KeyStats>,
    viWordIdx: 0,
    viComposed: '',
    viRaw: '',
    viNeedsBackspace: false,
    viWordResults: new Array<ViWordResult>(viTokens.length).fill(null),
    viWordHadError: new Array<boolean>(viTokens.length).fill(false),
    viWordBuffers: new Array<{ raw: string; composed: string }>(viTokens.length).fill({
      raw: '',
      composed: '',
    }),
  });

  // Reset all state when lesson changes
  const resetRun = useCallback(() => {
    const emptyStatuses = new Array<CharStatus>(lesson.text.length).fill(null);
    const emptyTyped = new Array<string | null>(lesson.text.length).fill(null);
    const emptyEverErrored = new Array<boolean>(lesson.text.length).fill(false);
    const viCount = isVietnamese ? tokenizeVietnameseText(lesson.text).length : 0;
    const emptyViResults = new Array<ViWordResult>(viCount).fill(null);
    const emptyViHadError = new Array<boolean>(viCount).fill(false);
    const emptyViBuffers = new Array<{ raw: string; composed: string }>(viCount).fill({
      raw: '',
      composed: '',
    });
    stateRef.current = {
      cursor: 0,
      charStatuses: emptyStatuses,
      typedChars: emptyTyped,
      everErrored: emptyEverErrored,
      pendingWrongChar: null,
      startedAt: null,
      correctHits: 0,
      errorHits: 0,
      totalKeys: 0,
      sessionKeyStats: {},
      viWordIdx: 0,
      viComposed: '',
      viRaw: '',
      viNeedsBackspace: false,
      viWordResults: emptyViResults,
      viWordHadError: emptyViHadError,
      viWordBuffers: emptyViBuffers,
    };
    setCursor(0);
    setCharStatuses(emptyStatuses);
    setTypedChars(emptyTyped);
    setPendingWrongChar(null);
    setCurrentError(false);
    setErrorFlash(false);
    setStartedAt(null);
    setElapsedMs(0);
    setCorrectHits(0);
    setErrorHits(0);
    setTotalKeys(0);
    setSessionKeyStats({});
    setCompletedSession(null);
    setViWordIdx(0);
    setViComposed('');
    setViRaw('');
    setViNeedsBackspace(false);
    setViWordResults(emptyViResults);
    setViWordBuffers(emptyViBuffers);
    setViImeValue('');
    lastKeyTimeRef.current = null;
    setIsFocused(true);
    if (isVietnamese && settings.vietnameseMode === 'ime') {
      requestAnimationFrame(() => imeInputRef.current?.focus());
    }
  }, [lesson.text, isVietnamese, settings.vietnameseMode]);

  useEffect(() => {
    resetRun();
  }, [lesson.id, resetRun]);

  // Live timer while typing
  useEffect(() => {
    if (startedAt === null || completedSession) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 200);
    return () => window.clearInterval(id);
  }, [startedAt, completedSession]);

  // Auto-scroll active character / word into view
  useEffect(() => {
    activeCharRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [cursor]);

  useEffect(() => {
    activeViWordRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [viWordIdx]);

  const flashKeyFeedback = useCallback((char: string, ok: boolean) => {
    const resolved = resolveTargetKey(char, settings.preset, settings.spaceThumb);
    setLastPressedKeyId(resolved.keyId);
    setLastPressedOk(ok);
    if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => {
      setLastPressedKeyId(null);
    }, 135);
    if (!ok) {
      setErrorFlash(true);
      window.setTimeout(() => setErrorFlash(false), 180);
    }
  }, [settings.preset, settings.spaceThumb]);

  const finishLesson = useCallback(
    (
      finalCorrectHits: number,
      finalErrorHits: number,
      finalTotalKeys: number,
      finalCharsTyped: number,
      finalKeyStats: Record<string, KeyStats>,
    ) => {
      const now = Date.now();
      const durationMs = Math.max(400, now - (stateRef.current.startedAt ?? now));
      const durationSec = Math.round(durationMs / 100) / 10;
      const wpm = calculateNetWpm(finalCharsTyped, durationMs);
      const rawWpm = calculateRawWpm(finalTotalKeys, durationMs);
      const accuracy = calculateAccuracy(finalCorrectHits, finalErrorHits);
      const stars = calculateStars(wpm, accuracy, lesson.targetWpm, lesson.minAccuracy);

      const session: SessionRecord = {
        id: `sess-${now}`,
        lessonId: lesson.id,
        title: lesson.title,
        mode: lesson.mode,
        wpm,
        rawWpm,
        accuracy,
        errors: finalErrorHits,
        charsTyped: finalCharsTyped,
        durationSec,
        stars,
        timestamp: new Date(now).toISOString(),
        isCustomDrill: lesson.isCustomDrill,
      };

      playCompleteSound(settings.soundProfile, settings.soundVolume);
      setElapsedMs(durationMs);
      setCompletedSession(session);
      onCompleteSession(session, finalKeyStats, !lesson.isCustomDrill);
    },
    [lesson, onCompleteSession, settings.soundProfile, settings.soundVolume],
  );

  // Determine the next target character to highlight on SplitKeyboard
  const targetChar = useMemo(() => {
    if (completedSession) return '';
    if (isVietnamese) {
      if (viNeedsBackspace && settings.errorMode === 'must-backspace') {
        return 'Backspace';
      }
      const token = viTokens[viWordIdx];
      if (!token) return '';
      if (settings.vietnameseMode === 'ime') {
        const seq = wordToTelexSequence(token.word);
        return seq[0] ?? token.word[0] ?? '';
      }
      return getNextTelexHintKey(token.word, viComposed, viRaw) ?? '';
    }
    if (pendingWrongChar !== null && settings.errorMode === 'must-backspace') {
      return 'Backspace';
    }
    return text[cursor] ?? '';
  }, [
    completedSession,
    isVietnamese,
    viNeedsBackspace,
    viTokens,
    viWordIdx,
    settings.vietnameseMode,
    settings.errorMode,
    viComposed,
    viRaw,
    pendingWrongChar,
    text,
    cursor,
  ]);

  const targetHint = useMemo(
    () => resolveTargetKey(targetChar, settings.preset, settings.spaceThumb),
    [targetChar, settings.preset, settings.spaceThumb],
  );

  // Vietnamese Telex keystroke sequence for active word guide
  const activeViToken = isVietnamese ? viTokens[viWordIdx] : null;
  const activeTelexSeq = useMemo(
    () => (activeViToken ? wordToTelexSequence(activeViToken.word) : ''),
    [activeViToken],
  );

  // Keyboard listener for Standard, Code, and Built-in Vietnamese Telex
  useEffect(() => {
    if (completedSession) return;
    if (isVietnamese && settings.vietnameseMode === 'ime') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow word-delete shortcut (Alt+Backspace / Ctrl+Backspace) like real OS editing
      const isWordDelete = (e.altKey || e.ctrlKey) && !e.metaKey && e.key === 'Backspace';

      // Allow browser shortcuts (Cmd/Ctrl/Alt combinations)
      if (!isWordDelete && (e.ctrlKey || e.metaKey || e.altKey)) return;

      // Ignore pure modifier presses
      if (
        e.key === 'Shift' ||
        e.key === 'Control' ||
        e.key === 'Alt' ||
        e.key === 'Meta' ||
        e.key === 'CapsLock' ||
        e.key === 'Dead'
      ) {
        return;
      }

      if (e.isComposing || e.key === 'Process' || e.key === 'Unidentified') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        resetRun();
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        resetRun();
        return;
      }

      // Prevent scrolling / quick-find on Space, apostrophe, slash
      if (e.key === ' ' || e.key === "'" || e.key === '/' || e.key === 'Enter') {
        e.preventDefault();
      }

      setIsFocused(true);

      const st = stateRef.current;
      const now = Date.now();
      const effectiveStart = st.startedAt ?? now;
      if (st.startedAt === null) {
        st.startedAt = now;
        setStartedAt(now);
      }
      const latency = lastKeyTimeRef.current !== null ? now - lastKeyTimeRef.current : null;

      // ---------------- VIETNAMESE TELEX MODE ----------------
      if (isVietnamese) {
        const token = viTokens[st.viWordIdx];
        if (!token) return;

        if (e.key === 'Backspace') {
          e.preventDefault();
          flashKeyFeedback('Backspace', true);
          playKeySound(settings.soundProfile, settings.soundVolume);

          if (isWordDelete) {
            st.viRaw = '';
            st.viComposed = '';
            st.viNeedsBackspace = false;
            setViRaw('');
            setViComposed('');
            setViNeedsBackspace(false);
            setCurrentError(false);
            return;
          }

          if (st.viRaw.length > 0) {
            const nextRaw = st.viRaw.slice(0, -1);
            let rebuilt = '';
            for (const ch of nextRaw) {
              rebuilt = applyTelexKey(rebuilt, ch);
            }
            st.viRaw = nextRaw;
            st.viComposed = rebuilt;
            st.viNeedsBackspace = false;
            setViRaw(nextRaw);
            setViComposed(rebuilt);
            setViNeedsBackspace(false);
            setCurrentError(false);
          } else if (st.viComposed.length > 0) {
            const nextComp = st.viComposed.slice(0, -1);
            st.viComposed = nextComp;
            st.viNeedsBackspace = false;
            setViComposed(nextComp);
            setViNeedsBackspace(false);
          } else if (settings.errorMode === 'flow' && st.viWordIdx > 0) {
            // Step back to previous word for real-world Backspace editing
            const prevIdx = st.viWordIdx - 1;
            const prevBuf = st.viWordBuffers[prevIdx] ?? {
              raw: wordToTelexSequence(viTokens[prevIdx].word),
              composed: viTokens[prevIdx].word,
            };
            const nextResults = [...st.viWordResults];
            nextResults[prevIdx] = null;
            st.viWordIdx = prevIdx;
            st.viRaw = prevBuf.raw;
            st.viComposed = prevBuf.composed;
            st.viWordResults = nextResults;
            st.viNeedsBackspace = false;
            setViWordIdx(prevIdx);
            setViRaw(prevBuf.raw);
            setViComposed(prevBuf.composed);
            setViWordResults(nextResults);
            setViNeedsBackspace(false);
            setCurrentError(false);
          }
          return;
        }

        const typedChar = mapKeyboardEventToChar(e, settings.emulateColemakFromQwerty);

        if (typedChar === ' ' || typedChar === 'Enter') {
          const isMatch = st.viComposed.normalize('NFC') === token.word.normalize('NFC');
          if (!isMatch) {
            st.viWordHadError[st.viWordIdx] = true;
          }
          if (!isMatch && settings.errorMode !== 'flow') {
            playErrorSound(settings.soundProfile, settings.soundVolume);
            flashKeyFeedback(' ', false);
            setCurrentError(true);
            if (settings.errorMode === 'must-backspace') {
              st.viNeedsBackspace = true;
              setViNeedsBackspace(true);
            }
            st.errorHits += 1;
            st.totalKeys += 1;
            setErrorHits(st.errorHits);
            setTotalKeys(st.totalKeys);
            return;
          }

          playKeySound(settings.soundProfile, settings.soundVolume);
          flashKeyFeedback(' ', isMatch);
          lastKeyTimeRef.current = now;

          const nextResults = [...st.viWordResults];
          nextResults[st.viWordIdx] = resolveViWordResult(
            isMatch,
            Boolean(st.viWordHadError[st.viWordIdx]),
          );
          const nextBuffers = [...st.viWordBuffers];
          nextBuffers[st.viWordIdx] = { raw: st.viRaw, composed: st.viComposed };
          st.viWordResults = nextResults;
          st.viWordBuffers = nextBuffers;
          setViWordResults(nextResults);
          setViWordBuffers(nextBuffers);

          st.correctHits += isMatch ? 1 : 0;
          st.errorHits += isMatch ? 0 : 1;
          st.totalKeys += 1;
          setCorrectHits(st.correctHits);
          setErrorHits(st.errorHits);
          setTotalKeys(st.totalKeys);
          setCurrentError(false);
          st.viComposed = '';
          st.viRaw = '';
          st.viNeedsBackspace = false;
          setViComposed('');
          setViRaw('');
          setViNeedsBackspace(false);

          if (st.viWordIdx + 1 >= viTokens.length) {
            finishLesson(st.correctHits, st.errorHits, st.totalKeys, text.length, st.sessionKeyStats);
          } else {
            st.viWordIdx += 1;
            setViWordIdx(st.viWordIdx);
          }
          return;
        }

        if (typedChar.length !== 1) return;

        // If must-backspace was triggered by Space on a wrong word, require Backspace first
        if (st.viNeedsBackspace && settings.errorMode === 'must-backspace') {
          playErrorSound(settings.soundProfile, settings.soundVolume);
          flashKeyFeedback(typedChar, false);
          return;
        }

        const nextRaw = st.viRaw + typedChar;
        const nextComposed = applyTelexKey(st.viComposed, typedChar);
        const expectedStep = getNextTelexHintKey(token.word, st.viComposed, st.viRaw);
        const canonical = wordToTelexSequence(token.word);
        const stepOk =
          nextComposed === token.word ||
          token.word.startsWith(nextComposed) ||
          canonical.toLowerCase().startsWith(nextRaw.toLowerCase()) ||
          (expectedStep !== null && typedChar === expectedStep);

        if (!stepOk) {
          st.viWordHadError[st.viWordIdx] = true;
        }

        playKeySound(settings.soundProfile, settings.soundVolume);
        flashKeyFeedback(typedChar, stepOk);
        lastKeyTimeRef.current = now;

        const nextStats = recordKeySample(st.sessionKeyStats, typedChar, stepOk, latency);
        st.sessionKeyStats = nextStats;
        st.viRaw = nextRaw;
        st.viComposed = nextComposed;
        setSessionKeyStats(nextStats);
        setViRaw(nextRaw);
        setViComposed(nextComposed);

        st.correctHits += stepOk ? 1 : 0;
        st.errorHits += stepOk ? 0 : 1;
        st.totalKeys += 1;
        setCorrectHits(st.correctHits);
        setErrorHits(st.errorHits);
        setTotalKeys(st.totalKeys);
        setCurrentError(!stepOk);

        // Auto-finish on the last word once composed matches exactly
        if (
          st.viWordIdx === viTokens.length - 1 &&
          nextComposed.normalize('NFC') === token.word.normalize('NFC')
        ) {
          const nextResults = [...st.viWordResults];
          nextResults[st.viWordIdx] = resolveViWordResult(
            true,
            Boolean(st.viWordHadError[st.viWordIdx]),
          );
          st.viWordResults = nextResults;
          setViWordResults(nextResults);
          finishLesson(st.correctHits, st.errorHits, st.totalKeys, text.length, nextStats);
        } else {
          setElapsedMs(now - effectiveStart);
        }
        return;
      }

      // ---------------- STANDARD & CODE MODE ----------------
      if (e.key === 'Backspace') {
        e.preventDefault();
        if (st.pendingWrongChar !== null) {
          st.pendingWrongChar = null;
          setPendingWrongChar(null);
          setCurrentError(false);
          flashKeyFeedback('Backspace', true);
          playKeySound(settings.soundProfile, settings.soundVolume);
          return;
        }

        if (settings.errorMode === 'stop-on-error') {
          setCurrentError(false);
          flashKeyFeedback('Backspace', true);
          playKeySound(settings.soundProfile, settings.soundVolume);
          return;
        }

        if (settings.errorMode === 'flow' && st.cursor > 0) {
          const copyStatuses = [...st.charStatuses];
          const copyTyped = [...st.typedChars];
          let prev = st.cursor;

          if (isWordDelete) {
            // Skip trailing auto-indent/space then delete back to word boundary
            while (prev > 0 && (copyStatuses[prev - 1] === 'indent' || text[prev - 1] === ' ')) {
              prev--;
              copyStatuses[prev] = null;
              copyTyped[prev] = null;
            }
            while (prev > 0 && text[prev - 1] !== ' ' && text[prev - 1] !== '\n') {
              prev--;
              copyStatuses[prev] = null;
              copyTyped[prev] = null;
            }
          } else {
            prev = st.cursor - 1;
            while (prev > 0 && copyStatuses[prev] === 'indent') {
              copyStatuses[prev] = null;
              copyTyped[prev] = null;
              prev--;
            }
            copyStatuses[prev] = null;
            copyTyped[prev] = null;
          }

          st.charStatuses = copyStatuses;
          st.typedChars = copyTyped;
          st.cursor = prev;
          setCharStatuses(copyStatuses);
          setTypedChars(copyTyped);
          setCursor(prev);
          setCurrentError(false);
          flashKeyFeedback('Backspace', true);
          playKeySound(settings.soundProfile, settings.soundVolume);
        }
        return;
      }

      const expected = text[st.cursor];
      if (expected === undefined) return;

      const typedChar =
        e.key === 'Enter'
          ? '\n'
          : mapKeyboardEventToChar(e, settings.emulateColemakFromQwerty);

      if (typedChar.length !== 1) return;

      // In must-backspace mode, block typing over a wrong char until Backspace is pressed!
      if (st.pendingWrongChar !== null && settings.errorMode === 'must-backspace') {
        playErrorSound(settings.soundProfile, settings.soundVolume);
        flashKeyFeedback(typedChar, false);
        setErrorFlash(true);
        window.setTimeout(() => setErrorFlash(false), 180);
        return;
      }

      const isCorrect = typedChar === expected;
      const nextStats = recordKeySample(st.sessionKeyStats, expected, isCorrect, latency);
      st.sessionKeyStats = nextStats;
      setSessionKeyStats(nextStats);
      lastKeyTimeRef.current = now;

      st.correctHits += isCorrect ? 1 : 0;
      st.errorHits += isCorrect ? 0 : 1;
      st.totalKeys += 1;
      setCorrectHits(st.correctHits);
      setErrorHits(st.errorHits);
      setTotalKeys(st.totalKeys);
      setElapsedMs(now - effectiveStart);

      if (isCorrect) {
        playKeySound(settings.soundProfile, settings.soundVolume);
        flashKeyFeedback(typedChar, true);
        setCurrentError(false);
        if (st.pendingWrongChar !== null) {
          st.pendingWrongChar = null;
          setPendingWrongChar(null);
        }

        const nextStatuses = [...st.charStatuses];
        const nextTyped = [...st.typedChars];
        nextStatuses[st.cursor] = resolveTypedCharStatus(
          true,
          Boolean(st.everErrored[st.cursor]),
        );
        nextTyped[st.cursor] = typedChar;
        let nextCursor = st.cursor + 1;

        if (isCode && expected === '\n') {
          const afterIndent = skipLeadingIndentation(text, nextCursor);
          for (let i = nextCursor; i < afterIndent; i++) {
            nextStatuses[i] = 'indent';
            nextTyped[i] = text[i];
          }
          nextCursor = afterIndent;
        }

        st.charStatuses = nextStatuses;
        st.typedChars = nextTyped;
        st.cursor = nextCursor;
        setCharStatuses(nextStatuses);
        setTypedChars(nextTyped);
        setCursor(nextCursor);

        if (nextCursor >= text.length) {
          finishLesson(st.correctHits, st.errorHits, st.totalKeys, text.length, nextStats);
        }
      } else {
        st.everErrored[st.cursor] = true;
        playErrorSound(settings.soundProfile, settings.soundVolume);
        flashKeyFeedback(typedChar, false);

        if (settings.errorMode === 'must-backspace') {
          st.pendingWrongChar = typedChar;
          setPendingWrongChar(typedChar);
          setCurrentError(true);
        } else if (settings.errorMode === 'stop-on-error') {
          setCurrentError(true);
        } else {
          // Real typing ('flow'): record error char and advance cursor; user presses Backspace to fix
          const nextStatuses = [...st.charStatuses];
          const nextTyped = [...st.typedChars];
          nextStatuses[st.cursor] = 'error';
          nextTyped[st.cursor] = typedChar;
          let nextCursor = st.cursor + 1;
          if (isCode && expected === '\n') {
            const afterIndent = skipLeadingIndentation(text, nextCursor);
            for (let i = nextCursor; i < afterIndent; i++) {
              nextStatuses[i] = 'indent';
              nextTyped[i] = text[i];
            }
            nextCursor = afterIndent;
          }
          st.charStatuses = nextStatuses;
          st.typedChars = nextTyped;
          st.cursor = nextCursor;
          setCharStatuses(nextStatuses);
          setTypedChars(nextTyped);
          setCursor(nextCursor);
          if (nextCursor >= text.length) {
            finishLesson(st.correctHits, st.errorHits, st.totalKeys, text.length, nextStats);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    completedSession,
    finishLesson,
    flashKeyFeedback,
    isCode,
    isVietnamese,
    resetRun,
    settings.emulateColemakFromQwerty,
    settings.errorMode,
    settings.soundProfile,
    settings.soundVolume,
    settings.vietnameseMode,
    text,
    viTokens,
  ]);

  // Commit handler for OS IME Vietnamese mode
  const handleImeInputChange = (val: string) => {
    if (stateRef.current.startedAt === null) {
      const now = Date.now();
      stateRef.current.startedAt = now;
      setStartedAt(now);
    }
    setViImeValue(val);

    if (isComposingRef.current) return;
    const token = viTokens[viWordIdx];
    if (!token) return;

    if (val.endsWith(' ')) {
      const word = val.trim();
      if (!word) {
        setViImeValue('');
        return;
      }
      const isMatch = word.normalize('NFC') === token.word.normalize('NFC');
      if (!isMatch) {
        stateRef.current.viWordHadError[viWordIdx] = true;
      }
      const nextResults = [...viWordResults];
      nextResults[viWordIdx] = resolveViWordResult(
        isMatch,
        Boolean(stateRef.current.viWordHadError[viWordIdx]),
      );
      stateRef.current.viWordResults = nextResults;
      setViWordResults(nextResults);

      const nextCorrect = correctHits + (isMatch ? word.length : 0);
      const nextError = errorHits + (isMatch ? 0 : Math.max(1, Math.abs(word.length - token.word.length) + 1));
      const nextTotal = totalKeys + word.length + 1;
      setCorrectHits(nextCorrect);
      setErrorHits(nextError);
      setTotalKeys(nextTotal);
      setViImeValue('');

      if (isMatch) playKeySound(settings.soundProfile, settings.soundVolume);
      else playErrorSound(settings.soundProfile, settings.soundVolume);

      if (viWordIdx + 1 >= viTokens.length) {
        finishLesson(nextCorrect, nextError, nextTotal, text.length, sessionKeyStats);
      } else {
        setViWordIdx(viWordIdx + 1);
      }
    } else if (
      viWordIdx === viTokens.length - 1 &&
      val.normalize('NFC') === token.word.normalize('NFC')
    ) {
      const nextResults = [...viWordResults];
      nextResults[viWordIdx] = resolveViWordResult(
        true,
        Boolean(stateRef.current.viWordHadError[viWordIdx]),
      );
      stateRef.current.viWordResults = nextResults;
      setViWordResults(nextResults);
      const nextCorrect = correctHits + val.length;
      const nextTotal = totalKeys + val.length;
      finishLesson(nextCorrect, errorHits, nextTotal, text.length, sessionKeyStats);
    }
  };

  // Live metrics
  const liveProgressPct = isVietnamese
    ? viTokens.length > 0
      ? Math.round((viWordIdx / viTokens.length) * 100)
      : 0
    : text.length > 0
      ? Math.round((cursor / text.length) * 100)
      : 0;

  const liveCharsTyped = isVietnamese
    ? viTokens.slice(0, viWordIdx).reduce((acc, t) => acc + t.word.length + 1, 0) + viComposed.length
    : cursor;
  const liveWpm = calculateNetWpm(liveCharsTyped, elapsedMs);
  const liveAccuracy = calculateAccuracy(correctHits, errorHits);

  const sessionWeakKeys = useMemo(
    () => (completedSession ? getWeakestKeys(sessionKeyStats, 4, 1) : []),
    [completedSession, sessionKeyStats],
  );

  return (
    <div className="arena-container">
      {/* Arena Header Bar */}
      <div className="arena-topbar">
        <div className="arena-lesson-info">
          <button
            type="button"
            className="icon-btn"
            onClick={onBack}
            title={lesson.isCustomDrill ? 'Quay lại Phòng luyện' : 'Quay lại Lộ trình'}
          >
            <ArrowLeft size={16} />
          </button>
          <div className="arena-title-wrap">
            <h1 className="arena-title">
              {!lesson.isCustomDrill && (
                <span style={{ color: 'var(--text-muted)', fontSize: 13, fontWeight: 600 }}>
                  Bài {lesson.index}
                </span>
              )}
              {lesson.title}
              {lesson.newKeys.length > 0 && (
                <span style={{ display: 'inline-flex', gap: 3 }}>
                  {lesson.newKeys.slice(0, 6).map((k) => (
                    <span key={k} className="key-chip accent">
                      {k.toUpperCase()}
                    </span>
                  ))}
                </span>
              )}
            </h1>
            <div className="arena-sub">
              {lesson.subtitle} · Mục tiêu {lesson.targetWpm} WPM / {lesson.minAccuracy}% CX
            </div>
          </div>
        </div>

        <div className="arena-metrics">
          <div className="arena-metric">
            <span className="arena-metric-val accent">{liveWpm}</span>
            <span className="arena-metric-lbl">WPM</span>
          </div>
          <div className="arena-metric">
            <span
              className="arena-metric-val"
              style={{ color: liveAccuracy >= lesson.minAccuracy ? 'var(--ok)' : 'var(--warn)' }}
            >
              {liveAccuracy}%
            </span>
            <span className="arena-metric-lbl">Chính xác</span>
          </div>
          <div className="arena-metric">
            <span className="arena-metric-val">{liveProgressPct}%</span>
            <span className="arena-metric-lbl">Tiến độ</span>
          </div>
          <div className="arena-metric">
            <span className="arena-metric-val">{formatDuration(elapsedMs / 1000)}</span>
            <span className="arena-metric-lbl">Thời gian</span>
          </div>
        </div>
      </div>

      {/* Inline Controls & Ergonomic Tip */}
      <div className="arena-toolbar">
        <div className="arena-controls-group">
          <button
            type="button"
            className={`seg-btn ${settings.errorMode === 'flow' ? 'active' : ''}`}
            onClick={(e) => {
              stateRef.current.pendingWrongChar = null;
              stateRef.current.viNeedsBackspace = false;
              setPendingWrongChar(null);
              setViNeedsBackspace(false);
              setCurrentError(false);
              onUpdateSettings({ errorMode: 'flow' });
              e.currentTarget.blur();
            }}
            title="Gõ tiếp như thực tế, dùng Backspace (hoặc Alt/Ctrl+Backspace) để xóa sửa lỗi"
          >
            Thực tế (Backspace)
          </button>
          <button
            type="button"
            className={`seg-btn ${settings.errorMode === 'must-backspace' ? 'active' : ''}`}
            onClick={(e) => {
              stateRef.current.pendingWrongChar = null;
              stateRef.current.viNeedsBackspace = false;
              setPendingWrongChar(null);
              setViNeedsBackspace(false);
              setCurrentError(false);
              onUpdateSettings({ errorMode: 'must-backspace' });
              e.currentTarget.blur();
            }}
            title="Khi gõ sai phải nhấn Backspace xóa ký tự lỗi rồi mới gõ tiếp được"
          >
            Bắt buộc xóa (Bksp)
          </button>
          {settings.errorMode === 'stop-on-error' && (
            <button
              type="button"
              className="seg-btn active"
              onClick={(e) => {
                onUpdateSettings({ errorMode: 'stop-on-error' });
                e.currentTarget.blur();
              }}
              title="Chế độ cũ: gõ đè lại trực tiếp không cần xóa"
            >
              Gõ đè (cũ)
            </button>
          )}

          {isVietnamese && (
            <>
              <span style={{ width: 1, height: 18, background: 'var(--border)', margin: '0 4px' }} />
              <button
                type="button"
                className={`seg-btn ${settings.vietnameseMode === 'telex' ? 'active' : ''}`}
                onClick={(e) => {
                  onUpdateSettings({ vietnameseMode: 'telex' });
                  resetRun();
                  e.currentTarget.blur();
                }}
              >
                <Languages size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                Telex tích hợp
              </button>
              <button
                type="button"
                className={`seg-btn ${settings.vietnameseMode === 'ime' ? 'active' : ''}`}
                onClick={(e) => {
                  onUpdateSettings({ vietnameseMode: 'ime' });
                  resetRun();
                  e.currentTarget.blur();
                }}
              >
                IME hệ thống
              </button>
            </>
          )}

          <button
            type="button"
            className={`seg-btn ${settings.emulateColemakFromQwerty ? 'active' : ''}`}
            onClick={(e) => {
              onUpdateSettings({ emulateColemakFromQwerty: !settings.emulateColemakFromQwerty });
              e.currentTarget.blur();
            }}
            title={
              settings.emulateColemakFromQwerty
                ? 'Đang giả lập Colemak-DH từ phím QWERTY — nhấn để tắt'
                : 'Bật giả lập Colemak-DH từ bàn phím QWERTY'
            }
          >
            Giả lập QWERTY → DH
          </button>
        </div>

        <div className="arena-controls-group">
          <button
            type="button"
            className={`icon-btn ${settings.showKeyboard ? 'active' : ''}`}
            onClick={(e) => {
              onUpdateSettings({ showKeyboard: !settings.showKeyboard });
              e.currentTarget.blur();
            }}
            title="Ẩn/hiện bàn phím ảo Split"
          >
            <Keyboard size={15} />
          </button>
          <button
            type="button"
            className={`icon-btn ${settings.soundProfile !== 'off' ? 'active' : ''}`}
            onClick={(e) => {
              const next = settings.soundProfile === 'off' ? 'thock' : 'off';
              onUpdateSettings({ soundProfile: next });
              if (next !== 'off') {
                playKeySound(next, settings.soundVolume);
              }
              e.currentTarget.blur();
            }}
            title="Bật/tắt âm thanh gõ"
          >
            {settings.soundProfile === 'off' ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={(e) => {
              resetRun();
              e.currentTarget.blur();
            }}
            title="Làm lại bài (Tab hoặc Esc)"
          >
            <RotateCcw size={13} />
            Làm lại
          </button>
        </div>
      </div>

      {settings.showTips && lesson.tips && (
        <div className="arena-tip">
          <Lightbulb size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
          <span>{lesson.tips}</span>
        </div>
      )}

      {/* Vietnamese Telex Guide Strip */}
      {isVietnamese && settings.vietnameseMode === 'telex' && activeViToken && (
        <div className="telex-guide-bar">
          <div className="telex-word-preview">
            <span style={{ color: 'var(--text-secondary)' }}>Từ hiện tại:</span>
            <strong className="mono" style={{ fontSize: 16, color: 'var(--accent-strong)' }}>
              {activeViToken.word}
            </strong>
            <span style={{ color: 'var(--text-muted)' }}>→</span>
            <div className="telex-seq" aria-label="Gợi ý chuỗi phím Telex">
              {Array.from(activeTelexSeq).map((step, i) => {
                const isDone =
                  viRaw.length > i &&
                  activeTelexSeq.toLowerCase().startsWith(viRaw.toLowerCase());
                const isCurr =
                  viComposed !== activeViToken.word &&
                  i === viRaw.length &&
                  activeTelexSeq.toLowerCase().startsWith(viRaw.toLowerCase());
                return (
                  <span
                    key={`${step}-${i}`}
                    className={`telex-step ${isDone ? 'done' : isCurr ? 'current' : ''}`}
                  >
                    {step}
                  </span>
                );
              })}
              <span
                className={`telex-step ${viComposed === activeViToken.word ? 'current' : ''}`}
              >
                ␣
              </span>
            </div>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Tắt tạm Unikey/EVKey khi dùng Telex tích hợp
          </span>
        </div>
      )}

      {/* Typing Canvas */}
      <div
        className={`typing-stage ${isFocused ? 'focused' : ''} ${errorFlash ? 'error-shake' : ''}`}
        onClick={() => {
          setIsFocused(true);
          if (isVietnamese && settings.vietnameseMode === 'ime') {
            imeInputRef.current?.focus();
          }
        }}
      >
        <div className="typing-progress-rail">
          <div style={{ width: `${liveProgressPct}%` }} />
        </div>

        {!isFocused && !completedSession && (
          <div className="focus-banner">Nhấp hoặc nhấn phím bất kỳ để tiếp tục gõ</div>
        )}

        <div className="typing-text-viewport">
          {isVietnamese ? (
            <div className="vi-words">
              {viTokens.map((tok, i) => {
                const res = viWordResults[i];
                const isActive = i === viWordIdx;
                const classes = ['vi-word'];
                if (res === 'ok') classes.push('done');
                else if (res === 'corrected') classes.push('done-corrected');
                else if (res === 'err') classes.push('done-err');
                if (isActive) classes.push(currentError ? 'active-err' : 'active');

                const isBufferOnTrack =
                  tok.word.startsWith(viComposed) ||
                  viComposed === tok.word ||
                  activeTelexSeq.toLowerCase().startsWith(viRaw.toLowerCase());

                return (
                  <span
                    key={`${tok.word}-${i}`}
                    ref={isActive ? activeViWordRef : null}
                    className={classes.join(' ')}
                    title={res === 'corrected' ? 'Đã sửa lỗi' : undefined}
                  >
                    {tok.word}
                    {isActive && settings.vietnameseMode === 'telex' && viComposed && (
                      <span
                        className={`vi-word-buffer ${isBufferOnTrack ? '' : 'mismatch'}`}
                      >
                        {viComposed}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className={`typing-text ${isCode ? 'code-mode' : ''}`}>
              {Array.from(text).map((ch, i) => {
                const status = charStatuses[i];
                const isCurr = i === cursor;
                const wrongDisplay =
                  isCurr && pendingWrongChar !== null && settings.errorMode === 'must-backspace'
                    ? pendingWrongChar
                    : null;
                const classes = getCharClasses(ch, status, isCurr, currentError);

                const charTooltip =
                  status === 'error' && typedChars[i]
                    ? `Đã gõ: "${typedChars[i] === '\n' ? '↵' : typedChars[i]}" (cần "${ch === '\n' ? '↵' : ch}")`
                    : status === 'corrected'
                      ? 'Đã sửa lỗi'
                      : undefined;

                if (ch === '\n') {
                  return (
                    <span key={i}>
                      <span
                        ref={isCurr ? activeCharRef : null}
                        className={classes.join(' ')}
                        title={charTooltip}
                      >
                        {wrongDisplay ? (wrongDisplay === '\n' ? '↵' : wrongDisplay) : '↵'}
                      </span>
                      {'\n'}
                    </span>
                  );
                }
                return (
                  <span
                    key={i}
                    ref={isCurr ? activeCharRef : null}
                    className={classes.join(' ')}
                    title={charTooltip}
                  >
                    {wrongDisplay ? (wrongDisplay === ' ' ? '␣' : wrongDisplay === '\n' ? '↵' : wrongDisplay) : ch}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Dedicated OS IME input for Vietnamese IME mode */}
        {isVietnamese && settings.vietnameseMode === 'ime' && (
          <input
            ref={imeInputRef}
            type="text"
            className="vi-ime-inline-input"
            value={viImeValue}
            autoFocus
            spellCheck={false}
            autoComplete="off"
            placeholder="Gõ từ tiếng Việt hiện tại rồi nhấn Space..."
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={(e) => {
              isComposingRef.current = false;
              handleImeInputChange(e.currentTarget.value);
            }}
            onChange={(e) => handleImeInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                resetRun();
                return;
              }
              const isWordDelete = (e.altKey || e.ctrlKey) && !e.metaKey && e.key === 'Backspace';
              if (!isWordDelete && (e.ctrlKey || e.metaKey || e.altKey)) return;
              if (
                e.key === 'Shift' ||
                e.key === 'Control' ||
                e.key === 'Alt' ||
                e.key === 'Meta' ||
                e.key === 'CapsLock' ||
                e.key === 'Tab' ||
                e.key === ' ' ||
                e.key === 'Enter'
              ) {
                return;
              }
              playKeySound(settings.soundProfile, settings.soundVolume);
            }}
          />
        )}
      </div>

      {/* Virtual Split Colemak-DH Keyboard & Hand Guide */}
      {settings.showKeyboard && (
        <SplitKeyboard
          preset={settings.preset}
          spaceThumb={settings.spaceThumb}
          showFingerColors={settings.showFingerColors}
          showHandGuide={settings.showHandGuide}
          targetHint={targetHint}
          lastPressedKeyId={lastPressedKeyId}
          lastPressedOk={lastPressedOk}
        />
      )}

      {/* Subtle shortcut hint */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '8px 18px',
          fontSize: 12,
          color: 'var(--text-muted)',
        }}
      >
        <span>
          <span className="key-chip" style={{ marginRight: 5 }}>Bksp</span>
          Xóa ký tự
        </span>
        <span>
          <span className="key-chip" style={{ marginRight: 5 }}>Alt + Bksp</span>
          Xóa cả từ
        </span>
        <span>
          <span className="key-chip" style={{ marginRight: 5 }}>Tab</span>
          Làm lại nhanh
        </span>
        <span>
          <span className="key-chip" style={{ marginRight: 5 }}>Esc</span>
          Đặt lại bài
        </span>
      </div>

      {/* Completion Modal */}
      {completedSession && (
        <LessonCompleteModal
          lesson={lesson}
          session={completedSession}
          weakKeys={sessionWeakKeys}
          hasNextLesson={hasNextLesson}
          onNext={onNextLesson}
          onRetry={resetRun}
          onPracticeWeak={onPracticeWeak}
          onBack={onBack}
        />
      )}
    </div>
  );
}
