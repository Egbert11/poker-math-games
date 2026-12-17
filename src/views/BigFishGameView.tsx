import { Fish } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import { flipBigFishRound, initBigFishGame, type BigFishState } from '../games/bigFish';
import { audioEngine } from '../lib/audio';
import { getRankSpeech } from '../lib/deck';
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
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('点击“一起亮牌”，看看谁是大鱼！');
  const recordedRef = useRef(false);

  useEffect(() => {
    if (state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      const b = state.babyWon.length;
      const a = state.aiWon.length;
      onFinishGame(b > a ? 3 : b === a ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyWon.length, state.aiWon.length, muted, onFinishGame]);

  const handleFlip = () => {
    if (state.status === 'finished') return;
    audioEngine.unlock();
    const next = flipBigFishRound(state);
    setState(next);

    if (next.babyCard && next.aiCard) {
      const bStr = getRankSpeech(next.babyCard.rank);
      const aStr = getRankSpeech(next.aiCard.rank);
      if (next.roundWinner === 'baby') {
        audioEngine.playMatch(!muted);
        audioEngine.speak(`${bStr} 比 ${aStr} 大，宝宝的大鱼吃掉小鱼啦！`, !muted);
        setMood('cheering');
        setMessage(`太棒啦！${bStr} > ${aStr}，宝宝收走这轮鱼儿！`);
      } else if (next.roundWinner === 'ai') {
        audioEngine.playFlip(!muted);
        audioEngine.speak(`${aStr} 比 ${bStr} 大，${COMPANIONS[companion].shortName}赢啦！`, !muted);
        setMood('proud');
        setMessage(`${aStr} > ${bStr}，这轮${COMPANIONS[companion].shortName}的大鱼吃掉啦～`);
      } else {
        audioEngine.playTap(!muted);
        audioEngine.speak(`都是 ${bStr}，一样大！再来一轮加赛！`, !muted);
        setMood('surprised');
        setMessage(`哇！都是 ${bStr}，触发加赛！下一轮赢家全收！`);
      }
    }
  };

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
              加赛奖池 {state.pot.length} 张！
            </span>
          ) : null}
        </div>

        {/* Comparison Arena */}
        <div className="my-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
          {/* Baby side */}
          <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-sky-200 bg-sky-50/70 p-3 sm:p-4">
            <span className="rounded-full bg-sky-500 px-3 py-0.5 text-xs font-black text-white">
              👦 宝宝的鱼
            </span>
            {state.babyCard ? (
              <div className="animate-card-pop">
                <PlayingCard
                  card={state.babyCard}
                  size="lg"
                  highlighted={state.roundWinner === 'baby'}
                  showCountDots={difficulty === 'gentle'}
                  badgeText={state.babyCard.rank >= 11 ? String(state.babyCard.rank) : undefined}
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
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-amber-300 bg-amber-100 text-2xl font-black text-amber-800 shadow-sm sm:h-16 sm:w-16 sm:text-3xl">
              {state.roundWinner === 'baby'
                ? '>'
                : state.roundWinner === 'ai'
                  ? '<'
                  : state.roundWinner === 'tie'
                    ? '='
                    : 'VS'}
            </div>
          </div>

          {/* AI side */}
          <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-amber-200 bg-amber-50/70 p-3 sm:p-4">
            <span className="rounded-full bg-amber-500 px-3 py-0.5 text-xs font-black text-white">
              {COMPANIONS[companion].badge} {COMPANIONS[companion].shortName}的鱼
            </span>
            {state.aiCard ? (
              <div className="animate-card-pop">
                <PlayingCard
                  card={state.aiCard}
                  size="lg"
                  highlighted={state.roundWinner === 'ai'}
                  showCountDots={difficulty === 'gentle'}
                  badgeText={state.aiCard.rank >= 11 ? String(state.aiCard.rank) : undefined}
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
            disabled={state.status === 'finished'}
            className="min-h-[56px] w-full max-w-xs cursor-pointer rounded-2xl border-2 border-b-4 border-sky-500 border-b-sky-600 bg-sky-500 px-6 py-3 text-lg font-black text-white shadow-md transition-all hover:bg-sky-400 active:translate-y-0.5 active:border-b-2 disabled:opacity-50"
          >
            {state.isTieBreaker ? '⚡ 加赛亮牌！' : '🐟 一起亮牌！'}
          </button>
        </div>
      </section>

      <ResultModal
        open={state.status === 'finished'}
        gameTitle="大鱼吃小鱼"
        babyScore={state.babyWon.length}
        aiScore={state.aiWon.length}
        scoreUnit="条"
        companion={companion}
        onReplay={() => {
          setState(initBigFishGame(difficulty));
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
