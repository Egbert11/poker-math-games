import { CARD_RESULT_MS } from './cardTiming';
import { useShowcase } from '../lib/useSafeTimers';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  getNextNeededRank,
  initNumberDragonGame,
  placeDragonCard,
  stepAiDragon,
  type DragonDirection,
  type NumberDragonState,
} from '../games/numberDragon';
import { audioEngine } from '../lib/audio';
import { getRankDisplay, getRankSpeech } from '../lib/deck';
import type { CardRank, CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

function formatDragonRank(rank: CardRank): string {
  return rank >= 11 ? `${getRankDisplay(rank)}(${rank})` : String(rank);
}

export function NumberDragonGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [direction, setDirection] = useState<DragonDirection>('asc');
  const [state, setState] = useState<NumberDragonState>(() =>
    initNumberDragonGame(difficulty, direction),
  );
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('按顺序找到下一张数字牌，排成一条龙！');
  const placing = useShowcase(state.babyPlaced.at(-1) ?? null, 320);
  const showingFinal = useShowcase(state.status === 'finished' ? state : null, CARD_RESULT_MS);
  const locked = placing || state.status === 'finished';
  const recordedRef = useRef(false);

  const maxSeqRank = state.targetSequence.length;
  const maxLabel = maxSeqRank === 13 ? 'K(13)' : String(maxSeqRank);

  const resetWithDirection = (dir: DragonDirection) => {
    setDirection(dir);
    const fresh = initNumberDragonGame(difficulty, dir);
    setState(fresh);
    setMood('happy');
    const topLabel = fresh.targetSequence.length === 13 ? 'K(13)' : String(fresh.targetSequence.length);
    setMessage(dir === 'asc' ? `从 1 开始，排到 ${topLabel}！` : `从 ${topLabel} 开始，倒着排到 1！`);
    recordedRef.current = false;
  };

  useEffect(() => {
    if (!showingFinal && state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      const b = state.babyPlaced.length;
      const a = state.aiPlaced.length;
      onFinishGame(b > a ? 3 : b === a ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [showingFinal, state.status, state.babyPlaced.length, state.aiPlaced.length, muted, onFinishGame]);

  // Partner gentle pacing
  useEffect(() => {
    if (state.status !== 'playing') return;
    const intervalMs = difficulty === 'gentle' ? 2400 : 1450;
    const timer = window.setInterval(() => {
      setState((prev) => stepAiDragon(prev));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [state.status, difficulty]);

  const neededBaby = getNextNeededRank(state, 'baby');

  const handleTapCard = (cardId: string) => {
    if (locked) return;
    audioEngine.unlock();
    const { nextState, correct } = placeDragonCard(state, 'baby', cardId);
    if (correct) {
      setState(nextState);
      const placed = nextState.babyPlaced[nextState.babyPlaced.length - 1];
      audioEngine.playMatch(!muted);
      audioEngine.speak(getRankSpeech(placed.rank), !muted);
      setMood('cheering');
      const nextNeeded = getNextNeededRank(nextState, 'baby');
      setMessage(
        nextNeeded
          ? `真棒！找到 ${formatDragonRank(placed.rank)} 啦，下一个找 ${formatDragonRank(nextNeeded)}！`
          : '整条数字长龙完成啦！',
      );
    } else {
      audioEngine.playGentleNope(!muted);
      setMood('thinking');
      setMessage(
        `再找找看～现在需要数字 ${neededBaby ? formatDragonRank(neededBaby) : ''} 哦！`,
      );
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={state.winner === 'ai' ? `${COMPANIONS[companion].shortName}排好数字龙啦！` : message}
        babyScore={state.babyPlaced.length}
        aiScore={state.aiPlaced.length}
        scoreUnit="张"
        activeTurn={state.status === 'playing' ? 'both' : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-3 rounded-3xl border-4 border-emerald-200 bg-white/85 p-3.5 shadow-md sm:p-5">
        {/* Direction Switch */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border-2 border-emerald-200 bg-emerald-50 p-0.5">
            <button
              type="button"
              disabled={locked}
              onClick={() => resetWithDirection('asc')}
              className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                direction === 'asc'
                  ? 'bg-emerald-500 text-white'
                  : 'text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              🐉 1 → {maxLabel} 顺排
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => resetWithDirection('desc')}
              className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-black ${
                direction === 'desc'
                  ? 'bg-emerald-500 text-white'
                  : 'text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              🐉 {maxLabel} → 1 倒排
            </button>
          </div>

          {neededBaby ? (
            <div className="hidden rounded-full bg-amber-100 px-3.5 sm:block py-1 text-sm font-black text-amber-900">
              下一个要找：<span className="text-lg text-orange-600">{formatDragonRank(neededBaby)}</span>
            </div>
          ) : null}
        </div>

        {/* Partner Dragon Progress */}
        <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/70 p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-black text-amber-800">
            <span>
              {COMPANIONS[companion].badge} {COMPANIONS[companion].shortName}的数字龙
            </span>
            <span>
              {state.aiPlaced.length} / {maxSeqRank}
            </span>
          </div>
          <div className={`flex gap-0.5 rounded-xl sm:gap-1 ${state.winner === 'ai' ? 'animate-capture-pulse' : ''}`}>
            {state.targetSequence.map((rank, i) => {
              const card = state.aiPlaced[i];
              return card ? (
                <div
                  key={rank}
                  className="animate-card-deal flex h-8 w-7 items-center justify-center rounded-lg border-2 border-amber-300 bg-white text-xs font-black text-amber-800 sm:h-9 sm:w-8 sm:text-sm"
                >
                  {getRankDisplay(card.rank)}
                </div>
              ) : (
                <div
                  key={rank}
                  className="flex h-8 w-7 items-center justify-center rounded-lg border-2 border-dashed border-amber-200 bg-white/50 text-xs font-bold text-amber-300 sm:h-9 sm:w-8"
                >
                  {getRankDisplay(rank)}
                </div>
              );
            })}
          </div>
        </div>

        {/* Baby Dragon Track */}
        <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-black text-sky-800">
            <span>👦 宝宝的数字龙</span>
            <span>
              {state.babyPlaced.length} / {maxSeqRank}
            </span>
          </div>
          <div className={`flex gap-0.5 rounded-xl sm:gap-1.5 ${state.winner === 'baby' ? 'animate-capture-pulse' : ''}`}>
            {state.targetSequence.map((rank, i) => {
              const card = state.babyPlaced[i];
              const isNext = i === state.babyPlaced.length;
              return card ? (
                <div
                  key={rank}
                  className="animate-card-deal flex h-9 w-7 items-center justify-center rounded-xl border-2 border-sky-400 bg-white text-sm font-black text-sky-700 shadow-xs sm:h-11 sm:w-9 sm:text-base"
                >
                  {getRankDisplay(card.rank)}
                </div>
              ) : (
                <div
                  key={rank}
                  className={`flex h-9 w-7 items-center justify-center rounded-xl border-2 border-dashed text-xs font-black sm:h-11 sm:w-9 sm:text-sm ${
                    isNext
                      ? 'border-amber-400 bg-amber-100 text-amber-700 animate-pulse'
                      : 'border-sky-200 bg-white/50 text-sky-300'
                  }`}
                >
                  {difficulty === 'gentle' || isNext ? getRankDisplay(rank) : '?'}
                </div>
              );
            })}
          </div>
        </div>

        {/* Baby Shuffled Cards */}
        <div>
          {!state.winner && <p className="mb-2 text-center text-xs font-bold text-slate-500">
            在 {state.babyPool.length} 张乱序扑克里点击{' '}
            <strong className="text-sky-700">
              {neededBaby ? formatDragonRank(neededBaby) : ''}
            </strong>{' '}
            号牌：
          </p>}
          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2">
            {state.babyPool.map((card) => (
              <PlayingCard
                key={card.id}
                card={card}
                size="xs"
                className="max-sm:h-16 max-sm:w-12"
                highlighted={difficulty === 'gentle' && card.rank === neededBaby}
                badgeText={card.rank >= 11 ? String(card.rank) : undefined}
                disabled={locked}
                onClick={() => handleTapCard(card.id)}
              />
            ))}
          </div>
        </div>
      </section>

      <ResultModal
        open={!showingFinal && state.status === 'finished'}
        gameTitle="数字接龙"
        babyScore={state.babyPlaced.length}
        aiScore={state.aiPlaced.length}
        scoreUnit="张"
        companion={companion}
        onReplay={() => resetWithDirection(direction)}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
