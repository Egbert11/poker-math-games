import { CARD_REVEAL_MS, CARD_RESULT_MS } from './cardTiming';
import { useGameTimer, useShowcase } from '../lib/useSafeTimers';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  answerQuickMath,
  initQuickMathGame,
  nextQuickMathRound,
  type QuickMathMode,
  type QuickMathState,
} from '../games/quickMath';
import { audioEngine } from '../lib/audio';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function QuickMathGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [mode, setMode] = useState<QuickMathMode>(
    difficulty === 'gentle' ? 'add-only' : 'classic',
  );
  const [state, setState] = useState<QuickMathState>(() => initQuickMathGame(difficulty, mode));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('快算算两张牌的得数，抢先点出正确答案！');
  const recordedRef = useRef(false);

  const resetWithMode = (nextMode: QuickMathMode) => {
    setMode(nextMode);
    setState(initQuickMathGame(difficulty, nextMode));
    setMood('happy');
    setMessage(
      nextMode === 'add-only'
        ? '幼儿加法模式：把两张牌加起来吧！'
        : '经典模式：红牌算加法 (+)，黑牌算大减小 (-)!',
    );
    recordedRef.current = false;
  };

  useEffect(() => {
    if (state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      onFinishGame(state.babyScore > state.aiScore ? 3 : state.babyScore === state.aiScore ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyScore, state.aiScore, muted, onFinishGame]);

  const revealing = useShowcase(state.question, CARD_REVEAL_MS);
  const answering = state.status === 'playing' && !revealing;
  useGameTimer(answering ? (difficulty === 'gentle' ? 6800 : 3800) : null, () => {
    const { nextState } = answerQuickMath(state, state.question.answer, 'ai');
    setState(nextState);
    audioEngine.playFlip(!muted);
    setMood('proud');
    setMessage(`${COMPANIONS[companion].shortName}抢答成功！`);
  });

  useGameTimer(state.status === 'round-result' ? CARD_RESULT_MS : null, () => {
    setState(nextQuickMathRound(state));
    setMood('happy');
    setMessage('下一题准备好了，抢答开始！');
  });

  const handleTapAnswer = (val: number) => {
    if (!answering) return;
    audioEngine.unlock();
    const { nextState, correct } = answerQuickMath(state, val, 'baby');
    if (correct) {
      setState(nextState);
      audioEngine.playMatch(!muted);
      audioEngine.speak(`${state.question.leftNum} ${state.question.operator === '+' ? '加' : '减'} ${state.question.rightNum} 等于 ${val}，答对啦！`, !muted);
      setMood('cheering');
      setMessage(`宝宝反应太快啦！等于 ${val}，抢答得分！`);
    } else {
      audioEngine.playGentleNope(!muted);
      setMood('thinking');
      setMessage('再数一数卡片上的数字，换一个得数点点看！');
    }
  };

  const q = state.question;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={message}
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="题"
        activeTurn={state.status === 'playing' ? 'both' : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 border-amber-200 bg-white/85 p-4 shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border-2 border-amber-200 bg-amber-50 p-0.5">
            <button
              type="button"
              disabled={!answering}
              onClick={() => resetWithMode('add-only')}
              className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                mode === 'add-only' ? 'bg-amber-500 text-white' : 'text-amber-900'
              }`}
            >
              🌱 纯加法（幼儿）
            </button>
            <button
              type="button"
              disabled={!answering}
              onClick={() => resetWithMode('classic')}
              className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                mode === 'classic' ? 'bg-amber-500 text-white' : 'text-amber-900'
              }`}
            >
              🔥 红加黑减（经典）
            </button>
          </div>
          <span className="text-xs font-black text-amber-800">
            第 {state.round} / {state.totalRounds} 轮 · 牌堆剩 {state.deck.length} 张
          </span>
        </div>

        {/* Equation Cards */}
        <div className="flex flex-col items-center gap-2">
          <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">
            {q.operator === '+' ? '❤️ 红牌算加法（合起来）' : '🖤 黑牌算减法（大数减小数）'}
          </div>
          <div key={state.round} className="flex items-center justify-center gap-2 sm:gap-4">
            <PlayingCard
              card={q.babyCard}
              className={revealing ? 'animate-card-flip' : ''}
              highlighted={state.status === 'round-result'}
              size="sm"
              showCountDots={difficulty === 'gentle'}
              badgeText={q.leftNum >= 11 ? String(q.leftNum) : undefined}
            />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-2xl font-black text-amber-700 sm:h-12 sm:w-12 sm:text-3xl">
              {q.operator}
            </span>
            <PlayingCard
              card={q.aiCard}
              className={revealing ? 'animate-card-flip' : ''}
              highlighted={state.status === 'round-result'}
              size="sm"
              showCountDots={difficulty === 'gentle'}
              badgeText={q.rightNum >= 11 ? String(q.rightNum) : undefined}
            />
            <span className="text-2xl font-black text-slate-400 sm:text-3xl">=</span>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-4 border-dashed border-amber-400 bg-amber-50 text-2xl font-black text-amber-600 sm:h-16 sm:w-16 sm:text-3xl">
              {state.status !== 'playing' ? q.answer : '?'}
            </div>
          </div>
        </div>

        {/* Answer Options */}
        {state.status === 'playing' ? (
          <div className="grid grid-cols-3 gap-3 sm:mx-auto sm:w-full sm:max-w-lg sm:grid-cols-4">
            {q.options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={!answering}
                onClick={() => handleTapAnswer(opt)}
                className="min-h-[60px] cursor-pointer rounded-2xl border-2 border-b-4 border-sky-400 border-b-sky-500 bg-sky-50 text-2xl font-black text-sky-800 shadow-sm hover:bg-sky-100 active:translate-y-0.5 active:border-b-2"
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <div role="status" className="animate-match-glow mx-auto rounded-2xl bg-emerald-100 px-6 py-3 text-xl font-black text-emerald-900">
            {q.leftNum} {q.operator} {q.rightNum} = {q.answer}！
          </div>
        )}
      </section>

      <ResultModal
        open={state.status === 'finished'}
        gameTitle="加减法速算"
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="题"
        companion={companion}
        onReplay={() => resetWithMode(mode)}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
