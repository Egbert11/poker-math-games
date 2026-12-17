import { Eye, Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  generateMissingRound,
  initMissingCardGame,
  resolveAiGuess,
  selectQuizzerHideCard,
  startDarkPhase,
  submitMissingGuess,
  type MissingCardState,
} from '../games/missingCard';
import { audioEngine } from '../lib/audio';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function MissingCardGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<MissingCardState>(() => initMissingCardGame(difficulty));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('记住桌面上的每张牌，等会天黑就要藏起来啦！');
  const recordedRef = useRef(false);

  useEffect(() => {
    if (state.phase === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      onFinishGame(state.babyScore > state.aiScore ? 3 : state.babyScore === state.aiScore ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [state.phase, state.babyScore, state.aiScore, muted, onFinishGame]);

  // Auto wake up after dark phase
  useEffect(() => {
    if (state.phase !== 'dark') return;
    const timer = window.setTimeout(() => {
      audioEngine.playFlip(!muted);
      audioEngine.speak('天亮了！猜猜谁不见了？', !muted);
      setState((prev) => ({ ...prev, phase: 'guess' }));
      setMessage(
        state.detective === 'baby'
          ? '天亮啦！快从下面点出不见的那张牌！'
          : `${COMPANIONS[companion].shortName}睁开眼啦，正在猜少了哪张牌…`,
      );
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.detective, companion, muted]);

  // When AI is detective, let AI guess after a short pause
  useEffect(() => {
    if (state.phase !== 'guess' || state.detective !== 'ai') return;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        const resolved = resolveAiGuess(prev);
        if (resolved.lastRoundCorrect) {
          audioEngine.playMatch(!muted);
          setMood('cheering');
          setMessage(`${COMPANIONS[companion].shortName}猜对啦！小侦探眼力真好！`);
        } else {
          audioEngine.playGentleNope(!muted);
          setMood('surprised');
          setMessage(`哈哈！${COMPANIONS[companion].shortName}猜错啦，宝宝出题太厉害！`);
        }
        return resolved;
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.detective, companion, muted]);

  const handleStartDark = () => {
    audioEngine.unlock();
    audioEngine.playTap(!muted);
    audioEngine.speak('天黑请闭眼', !muted);
    setMood('thinking');
    setMessage('🌙 天黑请闭眼… 悄悄拿走牌啦！');
    setState((prev) => startDarkPhase(prev));
  };

  const handleChoiceTap = (choiceId: string) => {
    if (state.phase !== 'guess' || state.detective !== 'baby') return;
    audioEngine.unlock();
    audioEngine.playTap(!muted);
    const next = submitMissingGuess(state, choiceId);
    setState(next);
    if (next.phase === 'round-result') {
      if (next.lastRoundCorrect) {
        audioEngine.playMatch(!muted);
        audioEngine.speak('答对啦！宝宝真棒！', !muted);
        setMood('cheering');
        setMessage('哇！宝宝火眼金睛，一下就找出不见的牌！');
      } else {
        audioEngine.playGentleNope(!muted);
        audioEngine.speak('差一点点，看看答案吧', !muted);
        setMood('happy');
        setMessage('没关系，看清少了哪张牌，下一轮继续加油！');
      }
    }
  };

  const handleNextRound = () => {
    if (state.round >= state.totalRounds) {
      setState((prev) => ({ ...prev, phase: 'finished' }));
      return;
    }
    const nextRoundNum = state.round + 1;
    const nextDetective = nextRoundNum % 2 === 1 ? 'baby' : 'ai';
    const nextState = generateMissingRound(
      difficulty,
      nextRoundNum,
      state.totalRounds,
      nextDetective,
      state.babyScore,
      state.aiScore,
    );
    setState(nextState);
    setMood('happy');
    setMessage(
      nextDetective === 'baby'
        ? '这一轮宝宝当小侦探！记住下面的牌哦～'
        : `这一轮宝宝当小考官！点一张想藏起来的牌给${COMPANIONS[companion].shortName}猜！`,
    );
  };

  const isDark = state.phase === 'dark';

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={message}
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="分"
        activeTurn={state.detective}
      />

      <section
        className={`flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 p-4 shadow-md transition-colors duration-500 sm:p-6 ${
          isDark
            ? 'border-indigo-700 bg-indigo-950 text-white'
            : 'border-indigo-200 bg-white/85 text-slate-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            {isDark ? <Moon className="h-5 w-5 text-amber-300" /> : <Sun className="h-5 w-5 text-amber-500" />}
            <span>
              第 {state.round}/{state.totalRounds} 轮 ·{' '}
              {state.detective === 'baby' ? '🔍 宝宝当小侦探' : '🎩 宝宝当小考官'}
            </span>
          </span>
          <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-black text-indigo-800">
            桌面 {state.cards.length} 张 · 藏 {difficulty === 'gentle' ? 1 : 2} 张
          </span>
        </div>

        {/* Display Row */}
        {isDark ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center gap-2">
            <div className="text-5xl animate-bounce" aria-hidden="true">🌙</div>
            <p className="text-xl font-black text-amber-200">天黑请闭眼…</p>
          </div>
        ) : (
          <div className="flex min-h-[140px] flex-wrap items-center justify-center gap-2 sm:gap-3">
            {state.cards.map((card) => {
              const isHidden = state.hiddenCardIds.includes(card.id);
              const showAsEmptySlot =
                isHidden && (state.phase === 'guess' || state.phase === 'round-result');

              if (showAsEmptySlot && state.phase === 'guess') {
                return (
                  <div
                    key={card.id}
                    className="flex h-24 w-16 flex-col items-center justify-center rounded-2xl border-4 border-dashed border-indigo-400 bg-indigo-50 text-2xl font-black text-indigo-500 sm:h-28 sm:w-20 sm:text-3xl"
                  >
                    ?
                  </div>
                );
              }

              return (
                <div key={card.id} className="animate-card-pop">
                  <PlayingCard
                    card={card}
                    size="sm"
                    selected={
                      state.phase === 'memorize' &&
                      state.detective === 'ai' &&
                      isHidden
                    }
                    highlighted={state.phase === 'round-result' && isHidden}
                    onClick={
                      state.phase === 'memorize' && state.detective === 'ai'
                        ? () => {
                            audioEngine.playTap(!muted);
                            setState((prev) => selectQuizzerHideCard(prev, card.id));
                          }
                        : undefined
                    }
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Controls / Guess Choices */}
        <div className="flex flex-col items-center gap-3">
          {state.phase === 'memorize' ? (
            <button
              type="button"
              onClick={handleStartDark}
              className="inline-flex min-h-[54px] cursor-pointer items-center gap-2 rounded-2xl border-2 border-b-4 border-indigo-600 border-b-indigo-800 bg-indigo-600 px-7 py-3 text-base font-black text-white shadow-md active:translate-y-0.5 active:border-b-2"
            >
              <Eye className="h-5 w-5" aria-hidden="true" />
              <span>记好啦，天黑请闭眼！</span>
            </button>
          ) : null}

          {state.phase === 'guess' && state.detective === 'baby' ? (
            <div className="w-full">
              <p className="mb-2 text-center text-xs font-black text-indigo-700">
                从 {state.choices.length} 张备选牌里点出不见的牌（还需选 {state.hiddenCardIds.length - state.selectedChoiceIds.length} 张）：
              </p>
              <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
                {state.choices.map((choice) => (
                  <PlayingCard
                    key={choice.id}
                    card={choice}
                    size={state.choices.length > 6 ? 'xs' : 'sm'}
                    selected={state.selectedChoiceIds.includes(choice.id)}
                    onClick={() => handleChoiceTap(choice.id)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {state.phase === 'round-result' ? (
            <button
              type="button"
              onClick={handleNextRound}
              className="min-h-[52px] cursor-pointer rounded-2xl border-2 border-b-4 border-emerald-500 border-b-emerald-600 bg-emerald-500 px-7 py-2.5 text-base font-black text-white shadow-md active:translate-y-0.5 active:border-b-2"
            >
              {state.round >= state.totalRounds ? '🎉 查看总成绩' : '下一轮 →'}
            </button>
          ) : null}
        </div>
      </section>

      <ResultModal
        open={state.phase === 'finished'}
        gameTitle="猜猜谁不见了"
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="分"
        companion={companion}
        onReplay={() => {
          setState(initMissingCardGame(difficulty));
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
