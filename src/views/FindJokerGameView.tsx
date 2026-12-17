import { Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  applyNextJokerSwap,
  createJokerRound,
  initFindJokerGame,
  pickJokerSlot,
  type FindJokerState,
  type JokerSpeed,
} from '../games/findJoker';
import { audioEngine } from '../lib/audio';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function FindJokerGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [speed, setSpeed] = useState<JokerSpeed>(difficulty === 'gentle' ? 'slow' : 'medium');
  const [state, setState] = useState<FindJokerState>(() => initFindJokerGame(difficulty, speed));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('盯紧闪闪发光的彩色大王！准备好了就点“开始洗牌”！');
  const recordedRef = useRef(false);

  const resetSpeed = (nextSpeed: JokerSpeed) => {
    setSpeed(nextSpeed);
    setState(initFindJokerGame(difficulty, nextSpeed));
    setMood('happy');
    setMessage('记住大王在哪里，点击“开始换位”！');
    recordedRef.current = false;
  };

  useEffect(() => {
    if (state.phase === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      onFinishGame(state.babyScore > state.aiScore ? 3 : state.babyScore === state.aiScore ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [state.phase, state.babyScore, state.aiScore, muted, onFinishGame]);

  // Step through swap animation
  useEffect(() => {
    if (state.phase !== 'shuffling') return;
    const stepMs = speed === 'slow' ? 880 : speed === 'medium' ? 560 : 340;
    const timer = window.setTimeout(() => {
      audioEngine.playFlip(!muted);
      setState((prev) => {
        const next = applyNextJokerSwap(prev);
        if (next.phase === 'guess') {
          audioEngine.speak('停！猜猜大王在哪一张？', !muted);
          setMood('thinking');
          setMessage('停下啦！宝宝快点出大王藏在哪张牌后面！');
        }
        return next;
      });
    }, stepMs);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.currentSwapStep, speed, muted]);

  const activeSwapPair =
    state.phase === 'shuffling' && state.currentSwapStep < state.swapSteps.length
      ? state.swapSteps[state.currentSwapStep]
      : null;

  const handleStartShuffle = () => {
    if (state.phase !== 'memorize') return;
    audioEngine.unlock();
    audioEngine.playTap(!muted);
    audioEngine.speak('眼睛盯紧大王哦，开始换位置啦', !muted);
    setMood('thinking');
    setMessage('👀 眼睛盯紧大王，不要眨眼哦…');
    setState((prev) => ({ ...prev, phase: 'shuffling' }));
  };

  const handlePickSlot = (idx: number) => {
    if (state.phase !== 'guess') return;
    audioEngine.unlock();
    const next = pickJokerSlot(state, idx);
    setState(next);
    const jokerIdx = next.slots.findIndex((c) => c.id === next.jokerCardId);
    if (idx === jokerIdx) {
      audioEngine.playMatch(!muted);
      audioEngine.speak('找对啦！宝宝眼力真厉害！', !muted);
      setMood('cheering');
      setMessage('哇！宝宝一下就抓住大王啦！');
    } else {
      audioEngine.playGentleNope(!muted);
      audioEngine.speak('哎呀，大王躲在这里呢', !muted);
      setMood('surprised');
      setMessage('哈哈，大王悄悄溜到旁边啦，再玩一轮试试！');
    }
  };

  const handleNextRound = () => {
    if (state.round >= state.totalRounds) {
      setState((prev) => ({ ...prev, phase: 'finished' }));
      return;
    }
    const next = createJokerRound(
      difficulty,
      speed,
      state.round + 1,
      state.totalRounds,
      state.babyScore,
      state.aiScore,
    );
    setState(next);
    setMood('happy');
    setMessage('新一轮！先记住大王在哪一张，然后开始换位！');
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={message}
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="轮"
        activeTurn={state.phase === 'guess' ? 'baby' : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 border-amber-300 bg-white/85 p-4 shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border-2 border-amber-200 bg-amber-50 p-0.5">
            {(
              [
                { id: 'slow', label: '🐢 慢速' },
                { id: 'medium', label: '🐇 中速' },
                { id: 'fast', label: '🚀 快速' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => resetSpeed(opt.id)}
                className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                  speed === opt.id ? 'bg-amber-500 text-white' : 'text-amber-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="text-xs font-black text-amber-800">
            第 {state.round} / {state.totalRounds} 轮 · {state.slots.length} 张牌阵
          </span>
        </div>

        {/* Card Slots */}
        <div className="flex min-h-[180px] flex-wrap items-center justify-center gap-2.5 sm:gap-4">
          {state.slots.map((card, idx) => {
            const isFaceDown = state.phase === 'shuffling' || state.phase === 'guess';
            const isSwapping =
              activeSwapPair !== null && (activeSwapPair[0] === idx || activeSwapPair[1] === idx);
            const isJoker = card.id === state.jokerCardId;
            const babyPicked = state.babyPickIndex === idx;
            const aiPicked = state.aiPickIndex === idx;

            return (
              <div
                key={card.id}
                className={`flex flex-col items-center gap-1.5 transition-transform duration-300 ${
                  isSwapping ? '-translate-y-3 scale-105' : ''
                }`}
              >
                <PlayingCard
                  card={card}
                  size={state.slots.length > 4 ? 'sm' : 'md'}
                  faceDown={isFaceDown}
                  highlighted={
                    (state.phase === 'memorize' || state.phase === 'reveal') && isJoker
                  }
                  selected={babyPicked}
                  onClick={state.phase === 'guess' ? () => handlePickSlot(idx) : undefined}
                  ariaLabel={`第 ${idx + 1} 号位置`}
                />
                <div className="flex min-h-[20px] items-center gap-1 text-[11px] font-black">
                  {state.phase === 'reveal' && babyPicked ? (
                    <span className="rounded-full bg-sky-500 px-2 py-0.5 text-white">👦 宝宝选</span>
                  ) : null}
                  {state.phase === 'reveal' && aiPicked ? (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-white">
                      {COMPANIONS[companion].badge} {COMPANIONS[companion].shortName}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* Controls */}
        <div className="flex justify-center">
          {state.phase === 'memorize' ? (
            <button
              type="button"
              onClick={handleStartShuffle}
              className="inline-flex min-h-[54px] cursor-pointer items-center gap-2 rounded-2xl border-2 border-b-4 border-amber-500 border-b-amber-600 bg-amber-400 px-8 py-3 text-base font-black text-amber-950 shadow-md active:translate-y-0.5 active:border-b-2"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <span>记住啦，开始换位！</span>
            </button>
          ) : state.phase === 'shuffling' ? (
            <div className="rounded-full bg-amber-100 px-5 py-2.5 text-sm font-black text-amber-900">
              正在交换位置（{state.currentSwapStep + 1} / {state.swapSteps.length}）…
            </div>
          ) : state.phase === 'reveal' ? (
            <button
              type="button"
              onClick={handleNextRound}
              className="min-h-[52px] cursor-pointer rounded-2xl border-2 border-b-4 border-emerald-500 border-b-emerald-600 bg-emerald-500 px-8 py-2.5 text-base font-black text-white shadow-md active:translate-y-0.5 active:border-b-2"
            >
              {state.round >= state.totalRounds ? '🎉 查看成绩' : '下一轮 →'}
            </button>
          ) : (
            <p className="text-sm font-black text-sky-700">👆 点击上面你认为藏着大王的牌！</p>
          )}
        </div>
      </section>

      <ResultModal
        open={state.phase === 'finished'}
        gameTitle="找大王"
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="轮"
        companion={companion}
        onReplay={() => resetSpeed(speed)}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
