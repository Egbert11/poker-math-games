import { CARD_REVEAL_MS, CARD_RESULT_MS } from './cardTiming';
import { useShowcase } from '../lib/useSafeTimers';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard, SuitIcon } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  doesCardMatchBasket,
  initCardSortGame,
  sortBabyCard,
  stepAiCardSort,
  type CardSortState,
  type SortBasket,
  type SortMode,
} from '../games/cardSort';
import { audioEngine } from '../lib/audio';
import { getRankDisplay, getSuitColor } from '../lib/deck';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function CardSortGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [sortMode, setSortMode] = useState<SortMode>(
    difficulty === 'gentle' ? 'two-color' : 'four-suit',
  );
  const [state, setState] = useState<CardSortState>(() =>
    initCardSortGame(difficulty, sortMode),
  );
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('看看牌的颜色或花色，点下面对应的篮子！');
  const placing = useShowcase(state.lastBabyCard, CARD_REVEAL_MS);
  const showingFinal = useShowcase(state.status === 'finished' ? state : null, CARD_RESULT_MS);
  const locked = placing || state.status === 'finished';
  const recordedRef = useRef(false);

  const resetMode = (nextMode: SortMode) => {
    setSortMode(nextMode);
    setState(initCardSortGame(difficulty, nextMode));
    setMood('happy');
    setMessage(
      nextMode === 'two-color'
        ? '红牌放红篮子，黑牌放黑篮子！'
        : '按红桃、方块、黑桃、梅花四个篮子分类！',
    );
    recordedRef.current = false;
  };

  useEffect(() => {
    if (!showingFinal && state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      const b = state.babySortedCount;
      const a = state.aiSortedCount;
      onFinishGame(b >= a ? 3 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [showingFinal, state.status, state.babySortedCount, state.aiSortedCount, muted, onFinishGame]);

  useEffect(() => {
    if (state.status !== 'playing') return;
    const intervalMs = difficulty === 'gentle' ? 2300 : 1400;
    const timer = window.setInterval(() => {
      setState((prev) => stepAiCardSort(prev));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [state.status, difficulty]);

  const currentCard = state.babyQueue[0] ?? null;

  const placedCard = (basket: SortBasket) => {
    const card = state.lastBabyCard;
    if (!card || !doesCardMatchBasket(card, basket, sortMode)) return null;
    return (
      <span key={card.id} className="animate-card-deal inline-flex items-center gap-1 rounded-lg bg-white px-2 shadow-sm">
        {getRankDisplay(card.rank)} <SuitIcon suit={card.suit} className="h-4 w-4" />
      </span>
    );
  };

  const handleChooseBasket = (basket: SortBasket) => {
    if (locked || !currentCard) return;
    audioEngine.unlock();
    const { nextState, correct } = sortBabyCard(state, basket);
    if (correct) {
      setState(nextState);
      audioEngine.playMatch(!muted);
      setMood('cheering');
      setMessage(
        nextState.status === 'finished'
          ? '太棒啦！宝宝把牌全部送回家了！'
          : '放对啦！下一张牌是什么颜色呢？',
      );
    } else {
      audioEngine.playGentleNope(!muted);
      audioEngine.speak('再看看颜色和形状哦', !muted);
      setMood('thinking');
      setMessage('哎呀，看看牌面上的花色图标，再试一次！');
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={state.winner === 'ai' ? `${COMPANIONS[companion].shortName}把牌全部分好啦！` : message}
        babyScore={state.babySortedCount}
        aiScore={state.aiSortedCount}
        scoreUnit={`/ ${state.totalPerPlayer}`}
        activeTurn={state.status === 'playing' ? 'both' : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 border-rose-200 bg-white/85 p-4 shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border-2 border-rose-200 bg-rose-50 p-0.5">
            <button
              type="button"
              disabled={locked}
              onClick={() => resetMode('two-color')}
              className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                sortMode === 'two-color' ? 'bg-rose-500 text-white' : 'text-rose-800'
              }`}
            >
              ❤️🖤 红黑双色（幼儿）
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => resetMode('four-suit')}
              className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                sortMode === 'four-suit' ? 'bg-rose-500 text-white' : 'text-rose-800'
              }`}
            >
              ♠️♥️♣️♦️ 四大花色
            </button>
          </div>
          <span className="text-xs font-black text-slate-500">
            {state.lastAiCard && (
              <span key={state.lastAiCard.id} className="animate-card-deal mr-1 inline-flex items-center">
                {getRankDisplay(state.lastAiCard.rank)}
                <SuitIcon suit={state.lastAiCard.suit} className="h-4 w-4" />
              </span>
            )}
            {COMPANIONS[companion].shortName}已分好 {state.aiSortedCount}/{state.totalPerPlayer}
          </span>
        </div>

        {/* Active Card to Sort */}
        <div className="flex flex-col items-center justify-center gap-2">
          <span className="text-xs font-black text-slate-500">
            当前要分类的牌（还剩 {state.babyQueue.length} 张待整理）
          </span>
          {currentCard ? (
            <div className="relative flex items-center justify-center py-1">
              {state.babyQueue.length > 2 ? (
                <div
                  aria-hidden="true"
                  className="absolute translate-x-2.5 translate-y-2 rounded-3xl border-2 border-slate-300 bg-rose-100 h-36 w-24 sm:h-40 sm:w-28"
                />
              ) : null}
              {state.babyQueue.length > 1 ? (
                <div
                  aria-hidden="true"
                  className="absolute translate-x-1.5 translate-y-1 rounded-3xl border-2 border-slate-300 bg-white h-36 w-24 sm:h-40 sm:w-28"
                />
              ) : null}
              <div key={currentCard.id} className="animate-card-pop relative z-10">
                <PlayingCard card={currentCard} size="lg" />
              </div>
            </div>
          ) : (
            <div className="flex h-36 w-24 items-center justify-center rounded-3xl border-2 border-dashed border-emerald-300 bg-emerald-50 text-sm font-black text-emerald-700">
              全部分完！
            </div>
          )}
        </div>

        {/* Baskets */}
        {sortMode === 'two-color' ? (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={locked}
              onClick={() => handleChooseBasket('red')}
              className={`flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1 rounded-3xl border-2 border-b-4 border-rose-400 border-b-rose-500 bg-rose-50 p-3 text-base font-black text-rose-700 shadow-sm active:translate-y-0.5 active:border-b-2 ${
                difficulty === 'gentle' && currentCard && getSuitColor(currentCard.suit) === 'red'
                  ? 'ring-4 ring-rose-200'
                  : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <SuitIcon suit="heart" className="h-6 w-6" />
                <SuitIcon suit="diamond" className="h-6 w-6" />
              </div>
              <span>红色篮子 {placedCard('red')}</span>
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => handleChooseBasket('black')}
              className={`flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1 rounded-3xl border-2 border-b-4 border-slate-500 border-b-slate-700 bg-slate-100 p-3 text-base font-black text-slate-800 shadow-sm active:translate-y-0.5 active:border-b-2 ${
                difficulty === 'gentle' && currentCard && getSuitColor(currentCard.suit) === 'black'
                  ? 'ring-4 ring-slate-300'
                  : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <SuitIcon suit="spade" className="h-6 w-6" />
                <SuitIcon suit="club" className="h-6 w-6" />
              </div>
              <span>黑色篮子 {placedCard('black')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(
              [
                { key: 'heart', label: '红桃', border: 'border-rose-300 border-b-rose-400 bg-rose-50 text-rose-700' },
                { key: 'diamond', label: '方块', border: 'border-orange-300 border-b-orange-400 bg-orange-50 text-orange-700' },
                { key: 'spade', label: '黑桃', border: 'border-slate-400 border-b-slate-600 bg-slate-100 text-slate-800' },
                { key: 'club', label: '梅花', border: 'border-teal-300 border-b-teal-500 bg-teal-50 text-teal-800' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                disabled={locked}
                onClick={() => handleChooseBasket(item.key)}
                className={`flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-b-4 p-2.5 text-sm font-black shadow-sm active:translate-y-0.5 active:border-b-2 ${item.border}`}
              >
                <SuitIcon suit={item.key} className="h-7 w-7" />
                <span>{item.label} {placedCard(item.key)}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <ResultModal
        open={!showingFinal && state.status === 'finished'}
        gameTitle="扑克牌分类"
        babyScore={state.babySortedCount}
        aiScore={state.aiSortedCount}
        scoreUnit="张"
        companion={companion}
        onReplay={() => resetMode(sortMode)}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
