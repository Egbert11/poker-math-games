import { CARD_REVEAL_MS } from './cardTiming';
import { useGameTimer, useShowcase } from '../lib/useSafeTimers';
import { usePairShowcase } from './usePairShowcase';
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

  const { pair, showPair } = usePairShowcase<EatSmallFishState>((result) => {
    setState(result);
    setMessage(result.turn === 'baby'
      ? `轮到宝宝啦，找两张凑成 ${result.targetCard.rank}！`
      : `${COMPANIONS[companion].shortName}正在找两条小鱼…`);
  });
  const pondPairs = findPondPairs(state.pond, state.targetCard.rank);
  const flipping = useShowcase(state.targetCard, CARD_REVEAL_MS);
  const busy = flipping || !!pair || state.status === 'finished';
  const locked = busy || state.turn !== 'baby';
  useGameTimer(!busy && state.turn === 'ai' ? 680 : null, () => {
    const result = stepAiEatFish(state);
    if (result.lastEatenText) {
      audioEngine.playMatch(!muted);
      setMood('cheering');
      setMessage(`${COMPANIONS[companion].shortName}找到了：${result.lastEatenText}！`);
      showPair({ ids: pondPairs[0], result });
    } else {
      setState(result);
      setMood('happy');
      setMessage(`${COMPANIONS[companion].shortName}没找到，快让宝宝来找吧！`);
    }
  });

  const hintIds = new Set(difficulty === 'gentle' && pondPairs.length > 0 ? pondPairs[0] : []);

  const handleSelectFish = (cardId: string) => {
    if (locked) return;
    audioEngine.unlock();
    const { nextState, ate, invalidPair } = selectPondFish(state, cardId);
    if (ate) {
      showPair({ ids: [...state.selectedIds, cardId], result: nextState });
      audioEngine.playMatch(!muted);
      audioEngine.speak(`吃掉小鱼！${nextState.lastEatenText}`, !muted);
      setMood('cheering');
      setMessage(`真棒！${nextState.lastEatenText}，宝宝吃掉了一对小鱼！`);
      return;
    }
    setState(nextState);
    if (invalidPair) {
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
        activeTurn={busy ? null : state.turn}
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
            key={state.targetCard.id}
            className={flipping ? 'animate-card-flip' : ''}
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
          <div key={state.round} className="flex min-h-[180px] flex-wrap items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-cyan-300 bg-sky-50/75 p-3 sm:gap-3 sm:p-5">
            {state.pond.map((card) => (
              <div key={card.id} className={pair?.ids.includes(card.id) ? 'animate-capture-pulse rounded-2xl' : 'animate-card-flip'}>
                <PlayingCard
                  card={card}
                  size="sm"
                  disabled={locked}
                  selected={!pair && state.selectedIds.includes(card.id)}
                  highlighted={pair ? pair.ids.includes(card.id) : !locked && hintIds.has(card.id)}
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
          setMessage('看看目标大鱼是几，从小池塘里找 2 张相加吃掉它！');
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
