import { Fish } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  findPondPairs,
  initEatSmallFishGame,
  selectPondFish,
  stepAiEatFish,
  type EatSmallFishState,
} from '../games/eatSmallFish';
import { audioEngine } from '../lib/audio';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function EatSmallFishGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<EatSmallFishState>(() => initEatSmallFishGame(difficulty));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('看看目标大鱼是几，从小池塘里找 2 张相加吃掉它！');
  const recordedRef = useRef(false);

  useEffect(() => {
    if (state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      onFinishGame(
        state.babyEatenPairs > state.aiEatenPairs
          ? 3
          : state.babyEatenPairs === state.aiEatenPairs
            ? 2
            : 1,
      );
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyEatenPairs, state.aiEatenPairs, muted, onFinishGame]);

  useEffect(() => {
    if (state.status !== 'playing' || state.turn !== 'ai') return;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        const next = stepAiEatFish(prev);
        if (next.lastEatenText) {
          audioEngine.playMatch(!muted);
          setMood('cheering');
          setMessage(`${COMPANIONS[companion].shortName}吃掉了一组小鱼：${next.lastEatenText}！轮到宝宝啦！`);
        } else {
          audioEngine.playFlip(!muted);
          setMood('happy');
          setMessage(`${COMPANIONS[companion].shortName}没找到，快让宝宝来找吧！`);
        }
        return next;
      });
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [state.status, state.turn, companion, muted]);

  const pondPairs = findPondPairs(state.pond, state.targetCard.rank);
  const hintIds = new Set(difficulty === 'gentle' && pondPairs.length > 0 ? pondPairs[0] : []);

  const handleSelectFish = (cardId: string) => {
    if (state.status !== 'playing' || state.turn !== 'baby') return;
    audioEngine.unlock();
    const { nextState, ate, invalidPair } = selectPondFish(state, cardId);
    setState(nextState);
    if (ate) {
      audioEngine.playMatch(!muted);
      audioEngine.speak(`吃掉小鱼！${nextState.lastEatenText}`, !muted);
      setMood('cheering');
      setMessage(`真棒！${nextState.lastEatenText}，宝宝吃掉了一对小鱼！`);
    } else if (invalidPair) {
      audioEngine.playGentleNope(!muted);
      setMood('thinking');
      setMessage(`这两张加起来不等于 ${state.targetCard.rank} 哦，再换两张看看！`);
    } else {
      audioEngine.playTap(!muted);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={message}
        babyScore={state.babyEatenPairs}
        aiScore={state.aiEatenPairs}
        scoreUnit="组"
        activeTurn={state.status === 'playing' ? state.turn : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 border-cyan-200 bg-white/85 p-4 shadow-md sm:p-6">
        {/* Target Big Fish */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-cyan-200 bg-cyan-50/80 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500 text-white shadow-xs">
              <Fish className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-black text-cyan-800">
                第 {state.round} / {state.totalRounds} 池 · 牌堆还剩 {state.deck.length} 张
              </div>
              <div className="text-sm font-bold text-cyan-900">
                找两张小鱼牌相加 = <strong className="text-xl text-orange-600">{state.targetCard.rank}</strong>
              </div>
            </div>
          </div>
          <PlayingCard
            card={state.targetCard}
            size="sm"
            highlighted
            showCountDots={difficulty === 'gentle'}
            badgeText={state.targetCard.rank >= 11 ? String(state.targetCard.rank) : undefined}
          />
        </div>

        {/* Little Pond */}
        <div className="flex flex-1 flex-col justify-center">
          <p className="mb-2 text-center text-xs font-black text-cyan-800">
            🌊 小池塘里现有 {state.pond.length} 条小鱼牌（点选 2 张凑成 {state.targetCard.rank}）：
          </p>
          <div className="flex min-h-[180px] flex-wrap items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-cyan-300 bg-sky-50/75 p-3 sm:gap-3 sm:p-5">
            {state.pond.map((card) => (
              <div key={card.id} className="animate-card-pop">
                <PlayingCard
                  card={card}
                  size="sm"
                  selected={state.selectedIds.includes(card.id)}
                  highlighted={hintIds.has(card.id)}
                  showCountDots={difficulty === 'gentle'}
                  badgeText={card.rank >= 11 ? String(card.rank) : undefined}
                  onClick={() => handleSelectFish(card.id)}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <ResultModal
        open={state.status === 'finished'}
        gameTitle="吃小鱼"
        babyScore={state.babyEatenPairs}
        aiScore={state.aiEatenPairs}
        scoreUnit="组"
        companion={companion}
        onReplay={() => {
          setState(initEatSmallFishGame(difficulty));
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
