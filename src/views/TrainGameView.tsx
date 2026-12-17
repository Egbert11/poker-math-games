import { TrainFront } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import { initTrainGame, playTrainTurn, type TrainGameState } from '../games/train';
import { audioEngine } from '../lib/audio';
import { getRankSpeech } from '../lib/deck';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function TrainGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<TrainGameState>(() => initTrainGame(difficulty));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState(() => COMPANIONS[companion].greeting);
  const recordedRef = useRef(false);

  useEffect(() => {
    if (state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      const b = state.babyCollected.length;
      const a = state.aiCollected.length;
      const stars = b > a ? 3 : b === a ? 2 : 1;
      onFinishGame(stars);
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyCollected.length, state.aiCollected.length, muted, onFinishGame]);

  useEffect(() => {
    if (state.status !== 'playing' || state.turn !== 'ai') return;
    const delay = difficulty === 'gentle' ? 1050 : 750;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        if (prev.status !== 'playing' || prev.turn !== 'ai') return prev;
        const next = playTrainTurn(prev, 'ai');
        if (next.lastAction) {
          const numText = getRankSpeech(next.lastAction.playedCard.rank);
          if (next.lastAction.capturedCount > 0) {
            audioEngine.playMatch(!muted);
            audioEngine.speak(`${numText}！收走 ${next.lastAction.capturedCount} 张牌！`, !muted);
            setMood('cheering');
            setMessage(
              `${COMPANIONS[companion].shortName}出了 ${numText}，咔嚓收走 ${next.lastAction.capturedCount} 张牌！`,
            );
          } else {
            audioEngine.playFlip(!muted);
            audioEngine.speak(numText, !muted);
            setMood('happy');
            setMessage(`${COMPANIONS[companion].shortName}出了 ${numText}，现在轮到宝宝啦！`);
          }
        }
        return next;
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [state.status, state.turn, difficulty, companion, muted]);

  const handleBabyPlay = () => {
    if (state.status !== 'playing' || state.turn !== 'baby') return;
    audioEngine.unlock();
    const next = playTrainTurn(state, 'baby');
    setState(next);
    if (next.lastAction) {
      const numText = getRankSpeech(next.lastAction.playedCard.rank);
      if (next.lastAction.capturedCount > 0) {
        audioEngine.playMatch(!muted);
        audioEngine.speak(`太棒了！${numText}，收走 ${next.lastAction.capturedCount} 张！`, !muted);
        setMood('cheering');
        setMessage(`哇塞！宝宝出了 ${numText}，收走 ${next.lastAction.capturedCount} 张牌！`);
      } else {
        audioEngine.playFlip(!muted);
        audioEngine.speak(numText, !muted);
        setMood('thinking');
        setMessage(`宝宝出了 ${numText}，看看${COMPANIONS[companion].shortName}出什么～`);
      }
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
        activeTurn={state.status === 'playing' ? state.turn : null}
      />

      {/* Train Track */}
      <section className="flex flex-1 flex-col justify-between rounded-3xl border-4 border-orange-200 bg-white/85 p-3.5 shadow-md sm:p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs font-black text-orange-800 sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <TrainFront className="h-5 w-5 text-orange-500" aria-hidden="true" />
            <span>小火车轨道（当前 {state.track.length} 节车厢）</span>
          </span>
          <span>
            剩余手牌：宝宝 {state.babyHand.length} · {COMPANIONS[companion].shortName}{' '}
            {state.aiHand.length}
          </span>
        </div>

        <div className="flex min-h-[156px] flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50/70 p-2.5 sm:min-h-[180px] sm:gap-2 sm:p-3.5">
          {state.track.length === 0 ? (
            <div className="text-center text-sm font-bold text-orange-700/75">
              🚂 轨道空空的，宝宝先发车吧！
            </div>
          ) : (
            state.track.map((card, idx) => {
              const isLatest = idx === state.track.length - 1;
              const cardSize = state.track.length > 8 ? 'xs' : 'sm';
              return (
                <div key={card.id} className="animate-card-pop flex items-center gap-1">
                  <PlayingCard
                    card={card}
                    size={cardSize}
                    highlighted={isLatest}
                    showCountDots={difficulty === 'gentle'}
                    badgeText={card.rank >= 11 ? String(card.rank) : undefined}
                  />
                  {idx < state.track.length - 1 ? (
                    <span className="text-sm font-black text-orange-300 sm:text-lg" aria-hidden="true">
                      -
                    </span>
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        {/* Action area */}
        <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-5">
          <button
            type="button"
            onClick={handleBabyPlay}
            disabled={state.status !== 'playing' || state.turn !== 'baby'}
            className={`min-h-[56px] w-full max-w-xs cursor-pointer rounded-2xl border-2 border-b-4 px-6 py-3 text-lg font-black shadow-md transition-all active:translate-y-0.5 active:border-b-2 ${
              state.turn === 'baby' && state.status === 'playing'
                ? 'border-sky-500 border-b-sky-600 bg-sky-500 text-white hover:bg-sky-400'
                : 'cursor-not-allowed border-slate-200 border-b-slate-300 bg-slate-100 text-slate-400'
            }`}
          >
            {state.turn === 'baby'
              ? `🚂 宝宝出牌（剩 ${state.babyHand.length} 张）`
              : `${COMPANIONS[companion].shortName}出牌中…`}
          </button>
        </div>
      </section>

      <ResultModal
        open={state.status === 'finished'}
        gameTitle="排火车"
        babyScore={state.babyCollected.length}
        aiScore={state.aiCollected.length}
        scoreUnit="张"
        companion={companion}
        onReplay={() => {
          setState(initTrainGame(difficulty));
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
