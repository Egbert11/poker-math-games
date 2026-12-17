import { useGameTimer } from '../lib/useSafeTimers';
import { Fish, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  collectBigFishRound,
  initBigFishGame,
  revealBigFishCards,
  type BigFishState,
} from '../games/bigFish';
import { audioEngine } from '../lib/audio';
import { getRankDisplay, getRankSpeech } from '../lib/deck';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function BigFishGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<BigFishState>(() => initBigFishGame(difficulty));
  const [modalOpen, setModalOpen] = useState(false);
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('点击“一起亮牌”，看看谁是大鱼！');
  const recordedRef = useRef(false);

  const [revealing, setRevealing] = useState(false);
  const isComparing = state.status === 'comparing' && !revealing;
  const lastHand = !state.babyDeck.length;
  const partner = COMPANIONS[companion].shortName;
  useGameTimer(isComparing ? 820 : null, () => {
    setState(collectBigFishRound(state));
  });

  useEffect(() => {
    if (state.status !== 'finished') return;
    if (!recordedRef.current) {
      recordedRef.current = true;
      const b = state.babyWon.length;
      const a = state.aiWon.length;
      onFinishGame(b > a ? 3 : b === a ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyWon.length, state.aiWon.length, muted, onFinishGame]);

  useGameTimer(state.status === 'finished' ? 750 : null, () => setModalOpen(true));

  const handleFlip = () => {
    if (state.status === 'finished' || state.status === 'comparing') return;
    audioEngine.unlock();
    const next = revealBigFishCards(state);
    if (next === state) return;
    setState(next);
    setRevealing(true);
    audioEngine.playFlip(!muted);
    setMessage('双方亮牌啦，看看哪条鱼更大？');
  };

  useGameTimer(revealing ? 400 : null, () => {
    setRevealing(false);
    const next = state;
    if (next.babyCard && next.aiCard) {
      const bStr = getRankSpeech(next.babyCard.rank);
      const aStr = getRankSpeech(next.aiCard.rank);
      const bLabel = getRankDisplay(next.babyCard.rank);
      const aLabel = getRankDisplay(next.aiCard.rank);
      if (next.roundWinner === 'baby') {
        audioEngine.playMatch(!muted);
        audioEngine.speak(`${bStr} 比 ${aStr} 大，宝宝的大鱼吃掉小鱼啦！`, !muted);
        setMood('cheering');
        setMessage(`太棒啦！${bLabel} > ${aLabel}，宝宝的大鱼吃掉小鱼，收走 ${next.pot.length} 张牌！`);
      } else if (next.roundWinner === 'ai') {
        audioEngine.speak(`${aStr} 比 ${bStr} 大，${COMPANIONS[companion].shortName}赢啦！`, !muted);
        setMood('proud');
        setMessage(
          `${aLabel} > ${bLabel}，这轮${COMPANIONS[companion].shortName}的大鱼吃掉小鱼，收走 ${next.pot.length} 张牌～`,
        );
      } else {
        audioEngine.playTap(!muted);
        const tie = lastHand ? '最后一轮一样大，平分鱼篮！' : '一样大，再来一轮加赛！';
        audioEngine.speak(tie, !muted);
        setMood('surprised');
        setMessage(`都是 ${bLabel}，${tie}`);
      }
    }
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={message}
        babyScore={state.babyWon.length}
        aiScore={state.aiWon.length}
        scoreUnit="条"
        activeTurn={state.status !== 'finished' ? 'both' : null}
      />

      <section className="flex flex-1 flex-col justify-between rounded-3xl border-4 border-sky-200 bg-white/85 p-4 shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-black text-sky-800 sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Fish className="h-5 w-5 text-sky-500" aria-hidden="true" />
            <span>
              牌堆剩余：宝宝 {state.babyDeck.length} 张 · {COMPANIONS[companion].shortName}{' '}
              {state.aiDeck.length} 张
            </span>
          </span>
          {state.pot.length > 0 ? (
            <span className="rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-amber-950">
              {state.status === 'comparing' ? `桌面本轮 ${state.pot.length} 张` : `加赛奖池 ${state.pot.length} 张！`}
            </span>
          ) : null}
        </div>

        {/* Step-by-step Comparison Banner */}
        {isComparing && state.babyCard && state.aiCard ? (
          <div role="status" className="animate-card-pop mt-2 flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-400 bg-amber-50 px-3 py-2 text-sm font-black text-amber-900">
            <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <span>
              {getRankDisplay(state.babyCard.rank)}{' '}
              {state.roundWinner === 'baby' ? '>' : state.roundWinner === 'ai' ? '<' : '='}{' '}
              {getRankDisplay(state.aiCard.rank)} ·{' '}
              {state.roundWinner === 'tie'
                ? lastHand ? '平局，平分鱼篮！' : '平局，下一轮加赛！'
                : `${state.roundWinner === 'baby' ? '宝宝' : partner}的大鱼吃掉小鱼！`}
            </span>
          </div>
        ) : (
          <div aria-hidden="true" className="mt-2 h-10" />
        )}

        {/* Comparison Arena */}
        <div className="my-3 grid grid-cols-[1fr_auto_1fr] items-center gap-1 sm:gap-6">
          {/* Baby side */}
          <div
            className={`flex flex-col items-center gap-2 rounded-3xl border-2 p-1 transition-all sm:p-4 ${
              isComparing && state.roundWinner === 'baby'
                ? 'border-emerald-400 bg-emerald-50/80 ring-4 ring-emerald-200'
                : 'border-sky-200 bg-sky-50/70'
            }`}
          >
            <span className="rounded-full bg-sky-500 px-3 py-0.5 text-xs font-black text-white">
              👦 宝宝的鱼
            </span>
            {state.babyCard ? (
              <div
                key={state.babyCard.id}
                className={
                  revealing ? 'animate-card-flip' : state.roundWinner !== 'ai' ? 'animate-capture-pulse rounded-3xl' : ''
                }
              >
                <PlayingCard
                  card={state.babyCard}
                  size="lg"
                  highlighted={isComparing && state.roundWinner === 'baby'}
                  showCountDots={difficulty === 'gentle'}
                  badgeText={
                    isComparing && state.roundWinner === 'baby'
                      ? '大鱼胜！'
                      : state.babyCard.rank >= 11
                        ? String(state.babyCard.rank)
                        : undefined
                  }
                />
              </div>
            ) : (
              <PlayingCard
                card={{ id: 'back-b', suit: 'spade', rank: 1 }}
                size="lg"
                faceDown
              />
            )}
            {difficulty === 'gentle' && state.babyCard ? (
              <div className="w-full max-w-[120px]">
                <div className="h-3 w-full overflow-hidden rounded-full bg-sky-200">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all"
                    style={{ width: `${(state.babyCard.rank / 10) * 100}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {/* Center VS / Comparison Symbol */}
          <div className="flex flex-col items-center justify-center">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-full border-4 text-2xl font-black shadow-sm transition-transform sm:h-16 sm:w-16 sm:text-3xl ${
                isComparing
                  ? 'scale-110 border-emerald-400 bg-emerald-100 text-emerald-800'
                  : 'border-amber-300 bg-amber-100 text-amber-800'
              }`}
            >
              {!isComparing ? 'VS' : state.roundWinner === 'baby'
                ? '>'
                : state.roundWinner === 'ai'
                  ? '<'
                  : state.roundWinner === 'tie'
                    ? '='
                    : 'VS'}
            </div>
          </div>

          {/* AI side */}
          <div
            className={`flex flex-col items-center gap-2 rounded-3xl border-2 p-1 transition-all sm:p-4 ${
              isComparing && state.roundWinner === 'ai'
                ? 'border-emerald-400 bg-emerald-50/80 ring-4 ring-emerald-200'
                : 'border-amber-200 bg-amber-50/70'
            }`}
          >
            <span className="rounded-full bg-amber-500 px-3 py-0.5 text-xs font-black text-white">
              {COMPANIONS[companion].badge} {COMPANIONS[companion].shortName}的鱼
            </span>
            {state.aiCard ? (
              <div
                key={state.aiCard.id}
                className={
                  revealing ? 'animate-card-flip' : state.roundWinner !== 'baby' ? 'animate-capture-pulse rounded-3xl' : ''
                }
              >
                <PlayingCard
                  card={state.aiCard}
                  size="lg"
                  highlighted={isComparing && state.roundWinner === 'ai'}
                  showCountDots={difficulty === 'gentle'}
                  badgeText={
                    isComparing && state.roundWinner === 'ai'
                      ? '大鱼胜！'
                      : state.aiCard.rank >= 11
                        ? String(state.aiCard.rank)
                        : undefined
                  }
                />
              </div>
            ) : (
              <PlayingCard
                card={{ id: 'back-a', suit: 'heart', rank: 1 }}
                size="lg"
                faceDown
              />
            )}
            {difficulty === 'gentle' && state.aiCard ? (
              <div className="w-full max-w-[120px]">
                <div className="h-3 w-full overflow-hidden rounded-full bg-amber-200">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all"
                    style={{ width: `${(state.aiCard.rank / 10) * 100}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleFlip}
            disabled={state.status === 'finished' || state.status === 'comparing'}
            className="min-h-[56px] w-full max-w-xs cursor-pointer rounded-2xl border-2 border-b-4 border-sky-500 border-b-sky-600 bg-sky-500 px-6 py-3 text-lg font-black text-white shadow-md transition-all hover:bg-sky-400 active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {revealing ? '🐟 亮牌中…' : isComparing
              ? '⚔️ 比大小收牌中…'
              : state.status === 'finished'
                ? '🎉 本局比完啦！'
                : state.isTieBreaker
                  ? '⚡ 加赛亮牌！'
                  : '🐟 一起亮牌！'}
          </button>
        </div>
      </section>

      <ResultModal
        open={modalOpen}
        gameTitle="大鱼吃小鱼"
        babyScore={state.babyWon.length}
        aiScore={state.aiWon.length}
        scoreUnit="条"
        companion={companion}
        onReplay={() => {
          setState(initBigFishGame(difficulty));
          setModalOpen(false);
          setMood('happy');
          setMessage('点击“一起亮牌”，看看谁是大鱼！');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
