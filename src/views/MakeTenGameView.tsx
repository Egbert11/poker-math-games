import { CARD_REVEAL_MS } from './cardTiming';
import { useGameTimer, useShowcase } from '../lib/useSafeTimers';
import { usePairShowcase } from './usePairShowcase';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  endBabyMakeTenTurn,
  findValidMakeTenPairs,
  flipMakeTenCard,
  initMakeTenGame,
  selectMakeTenCard,
  stepAiMakeTenTurn,
  type MakeTenState,
  type MakeTenTarget,
} from '../games/makeTen';
import { audioEngine } from '../lib/audio';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function MakeTenGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [targetSum, setTargetSum] = useState<MakeTenTarget>(10);
  const [state, setState] = useState<MakeTenState>(() => initMakeTenGame(difficulty, targetSum));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('先翻一张牌，再找两张加起来等于 10 的牌收走！');
  const recordedRef = useRef(false);

  const { pair, showPair } = usePairShowcase<MakeTenState>((result) => {
    setState(result);
    setMessage(result.hasFlippedThisTurn
      ? '收好啦！还能继续凑或换伙伴翻牌！'
      : '收好啦！轮到宝宝啦！');
  });
  const flipping = useShowcase(state.hasFlippedThisTurn ? state.deck : null, CARD_REVEAL_MS);
  const busy = flipping || !!pair || state.status === 'finished';
  const locked = busy || state.turn !== 'baby';
  const partner = COMPANIONS[companion].shortName;

  const switchTarget = (nextTarget: MakeTenTarget) => {
    setTargetSum(nextTarget);
    setState(initMakeTenGame(difficulty, nextTarget));
    setMood('happy');
    setMessage(`找出两张相加等于 ${nextTarget} 的扑克牌！`);
    recordedRef.current = false;
  };

  useEffect(() => {
    if (state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      const b = state.babyCollected.length;
      const a = state.aiCollected.length;
      onFinishGame(b > a ? 3 : b === a ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyCollected.length, state.aiCollected.length, muted, onFinishGame]);

  useGameTimer(!busy && state.turn === 'ai' ? (state.hasFlippedThisTurn ? 180 : 650) : null, () => {
    if (!state.hasFlippedThisTurn && state.deck.length) {
      audioEngine.playFlip(!muted);
      setState(flipMakeTenCard(state));
      setMessage(`${partner}翻牌啦，一起找找哪两张能凑成 ${targetSum}！`);
      return;
    }
    const result = stepAiMakeTenTurn(state);
    if (result.lastPairMsg) {
      audioEngine.playMatch(!muted);
      setMood('cheering');
      setMessage(`${partner}凑出了 ${result.lastPairMsg}！`);
      showPair({ ids: result.aiCollected.slice(-2).map((card) => card.id), result });
    } else {
      setState(result);
      setMood('happy');
      setMessage(`${partner}没找到，轮到宝宝啦！`);
    }
  });

  const validPairs = findValidMakeTenPairs(state.tableCards, state.targetSum);
  const hintIds = new Set(difficulty === 'gentle' && validPairs.length > 0 ? validPairs[0] : []);

  const handleFlip = () => {
    if (locked || state.hasFlippedThisTurn) return;
    audioEngine.unlock();
    audioEngine.playFlip(!muted);
    const next = flipMakeTenCard(state);
    setState(next);
    const pairsNow = findValidMakeTenPairs(next.tableCards, next.targetSum);
    setMessage(
      pairsNow.length > 0
        ? `桌上有能凑成 ${next.targetSum} 的牌哦！快点选两张收走！`
        : '暂时没有凑成一对，点“换伙伴翻牌”吧～',
    );
  };

  const handleCardClick = (cardId: string) => {
    if (locked) return;
    audioEngine.unlock();
    const { nextState, matched, invalidPair } = selectMakeTenCard(state, cardId);
    if (matched) {
      showPair({ ids: [...state.selectedIds, cardId], result: nextState });
      audioEngine.playMatch(!muted);
      audioEngine.speak(`太棒了！${nextState.lastPairMsg}`, !muted);
      setMood('cheering');
      setMessage(`宝宝凑出了 ${nextState.lastPairMsg}！`);
      return;
    }
    setState(nextState);
    if (invalidPair) {
      audioEngine.playGentleNope(!muted);
      setMood('thinking');
      setMessage(`这两张加起来不是 ${state.targetSum} 哦，再换两张试试！`);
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
        babyScore={state.babyCollected.length}
        aiScore={state.aiCollected.length}
        scoreUnit="张"
        activeTurn={busy ? null : state.turn}
      />

      <section className="flex flex-1 flex-col justify-between gap-3 rounded-3xl border-4 border-lime-300 bg-white/85 p-4 shadow-md sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border-2 border-lime-300 bg-lime-50 p-0.5">
            <button
              type="button"
              disabled={locked}
              onClick={() => switchTarget(5)}
              className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                targetSum === 5 ? 'bg-lime-600 text-white' : 'text-lime-900'
              }`}
            >
              🌱 凑 5（低龄）
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => switchTarget(10)}
              className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                targetSum === 10 ? 'bg-lime-600 text-white' : 'text-lime-900'
              }`}
            >
              🎯 凑 10（经典）
            </button>
          </div>
          <span className="text-xs font-black text-lime-900">
            牌堆还剩 {state.deck.length} 张 · 桌上可凑 {validPairs.length} 对
          </span>
        </div>

        {/* Table Cards */}
        <div className="flex min-h-[168px] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-lime-300 bg-lime-50/70 p-2.5 sm:gap-2.5 sm:p-3">
          {state.tableCards.length === 0 ? (
            <span className="text-sm font-bold text-lime-700">桌面空啦，翻牌补上新扑克吧！</span>
          ) : (
            state.tableCards.map((card) => (
              <div key={card.id} className={pair?.ids.includes(card.id) ? 'animate-capture-pulse rounded-2xl' : 'animate-card-flip'}>
                <PlayingCard
                  card={card}
                  size={state.tableCards.length > 10 ? 'xs' : 'sm'}
                  className={state.tableCards.length > 10 ? 'max-sm:h-16 max-sm:w-12' : ''}
                  disabled={locked}
                  selected={!pair && state.selectedIds.includes(card.id)}
                  highlighted={pair ? pair.ids.includes(card.id) : !locked && hintIds.has(card.id)}
                  showCountDots={difficulty === 'gentle'}
                  onClick={() => handleCardClick(card.id)}
                />
              </div>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleFlip}
            disabled={locked || state.hasFlippedThisTurn || state.deck.length === 0}
            className="min-h-[50px] cursor-pointer rounded-2xl border-2 border-b-4 border-sky-500 border-b-sky-600 bg-sky-500 px-2 py-2.5 text-sm sm:px-5 sm:text-base font-black text-white shadow-sm active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            🃏 翻牌补桌（剩 {state.deck.length} 张）
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playTap(!muted);
              setState(endBabyMakeTenTurn(state));
              setMessage(`轮到${partner}找一找啦！`);
            }}
            disabled={locked || (!state.hasFlippedThisTurn && state.deck.length > 0)}
            className="min-h-[50px] cursor-pointer rounded-2xl border-2 border-b-4 border-amber-400 border-b-amber-500 bg-amber-400 px-2 py-2.5 text-sm sm:px-5 sm:text-base font-black text-amber-950 shadow-sm active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            👉 换{COMPANIONS[companion].shortName}翻牌
          </button>
        </div>
      </section>

      <ResultModal
        open={state.status === 'finished'}
        gameTitle={`凑${targetSum}游戏`}
        babyScore={state.babyCollected.length}
        aiScore={state.aiCollected.length}
        scoreUnit="张"
        companion={companion}
        onReplay={() => switchTarget(targetSum)}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
