import { Hand } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  claimMultiplesSlap,
  initMultiplesGame,
  playMultiplesCard,
  type MultiplesState,
} from '../games/multiples';
import { audioEngine } from '../lib/audio';
import { getRankSpeech } from '../lib/deck';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function MultiplesGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<MultiplesState>(() => initMultiplesGame(difficulty));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('轮流出牌，发现 2 倍或 3 倍关系就快拍大按钮！');
  const recordedRef = useRef(false);

  useEffect(() => {
    if (state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      const b = state.babyCollected.length;
      const a = state.aiCollected.length;
      onFinishGame(b > a ? 3 : b === a ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyCollected.length, state.aiCollected.length, muted, onFinishGame]);

  // Partner plays a card when it's AI's turn and no active match pending
  useEffect(() => {
    if (state.status !== 'playing' || state.turn !== 'ai' || state.activeMatch !== null) return;
    const delay = difficulty === 'gentle' ? 1100 : 800;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        if (prev.status !== 'playing' || prev.turn !== 'ai' || prev.activeMatch !== null) {
          return prev;
        }
        const next = playMultiplesCard(prev, 'ai');
        const played = next.track[next.track.length - 1];
        if (played) {
          audioEngine.playFlip(!muted);
          audioEngine.speak(getRankSpeech(played.rank), !muted);
        }
        if (next.activeMatch) {
          setMood('surprised');
          setMessage(`哇！出现 ${next.activeMatch.factor} 倍关系啦！快拍按钮抽走中间牌！`);
        } else {
          setMood('happy');
          setMessage(`${COMPANIONS[companion].shortName}出了牌，轮到宝宝出牌！`);
        }
        return next;
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [state.status, state.turn, state.activeMatch, difficulty, companion, muted]);

  // Partner also tries to slap when activeMatch appears (slower in gentle mode!)
  useEffect(() => {
    if (state.status !== 'playing' || !state.activeMatch) return;
    const reactionMs = difficulty === 'gentle' ? 4200 : 1950;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        if (!prev.activeMatch) return prev;
        const { nextState, success } = claimMultiplesSlap(prev, 'ai');
        if (success) {
          audioEngine.playMatch(!muted);
          setMood('proud');
          setMessage(
            `${COMPANIONS[companion].shortName}抢先拍中，收走了 ${nextState.lastClaimCount} 张牌！`,
          );
        }
        return nextState;
      });
    }, reactionMs);
    return () => window.clearTimeout(timer);
  }, [state.status, state.activeMatch, difficulty, companion, muted]);

  const handleBabyPlay = () => {
    if (state.status !== 'playing' || state.turn !== 'baby' || state.activeMatch !== null) return;
    audioEngine.unlock();
    const next = playMultiplesCard(state, 'baby');
    setState(next);
    const played = next.track[next.track.length - 1];
    if (played) {
      audioEngine.playFlip(!muted);
      audioEngine.speak(getRankSpeech(played.rank), !muted);
    }
    if (next.activeMatch) {
      setMood('surprised');
      setMessage(`快看！出现 ${next.activeMatch.factor} 倍关系！宝宝快拍“抽走中间牌”！`);
    } else {
      setMood('thinking');
      setMessage('暂时没有倍数关系，看看伙伴出什么牌～');
    }
  };

  const handleBabySlap = () => {
    if (state.status !== 'playing') return;
    audioEngine.unlock();
    if (!state.activeMatch) {
      audioEngine.playGentleNope(!muted);
      setMessage('现在还没有 2 倍或 3 倍关系哦，继续出牌吧！');
      return;
    }
    const { nextState, success } = claimMultiplesSlap(state, 'baby');
    if (success) {
      setState(nextState);
      audioEngine.playMatch(!muted);
      audioEngine.speak(`拍中啦！收走 ${nextState.lastClaimCount} 张牌！`, !muted);
      setMood('cheering');
      setMessage(`宝宝眼疾手快！一口气抽走 ${nextState.lastClaimCount} 张牌！`);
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
        activeTurn={state.activeMatch ? 'both' : state.status === 'playing' ? state.turn : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 border-teal-200 bg-white/85 p-4 shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-teal-800 sm:text-sm">
          <span>✖️ 2 倍或 3 倍关系（例如 2 与 4、3 与 6、2 与 6）</span>
          <span>
            手牌：宝宝 {state.babyHand.length} · {COMPANIONS[companion].shortName}{' '}
            {state.aiHand.length}
          </span>
        </div>

        {/* Track */}
        <div className="flex min-h-[155px] flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/60 p-2.5 sm:gap-2 sm:p-3">
          {state.track.length === 0 ? (
            <span className="text-sm font-bold text-teal-700">桌面空空的，宝宝先出一张牌吧！</span>
          ) : (
            state.track.map((card, idx) => {
              const inMatch =
                state.activeMatch !== null &&
                (idx === state.activeMatch.startIndex || idx === state.activeMatch.endIndex);
              return (
                <div key={card.id} className="animate-card-pop">
                  <PlayingCard
                    card={card}
                    size={state.track.length > 8 ? 'xs' : 'sm'}
                    highlighted={inMatch}
                    showCountDots={difficulty === 'gentle'}
                    badgeText={card.rank >= 11 ? String(card.rank) : undefined}
                  />
                </div>
              );
            })
          )}
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleBabyPlay}
            disabled={
              state.status !== 'playing' || state.turn !== 'baby' || state.activeMatch !== null
            }
            className="min-h-[56px] cursor-pointer rounded-2xl border-2 border-b-4 border-sky-500 border-b-sky-600 bg-sky-500 px-5 py-3 text-base font-black text-white shadow-sm active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            🃏 宝宝出牌（剩 {state.babyHand.length} 张）
          </button>

          <button
            type="button"
            onClick={handleBabySlap}
            disabled={state.status !== 'playing'}
            className={`inline-flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-3 text-base font-black shadow-md transition-all active:translate-y-0.5 active:border-b-2 ${
              state.activeMatch
                ? 'animate-match-glow border-amber-500 border-b-orange-600 bg-amber-400 text-amber-950'
                : 'border-teal-300 border-b-teal-400 bg-teal-50 text-teal-700'
            }`}
          >
            <Hand className="h-5 w-5" aria-hidden="true" />
            <span>
              {state.activeMatch
                ? `👋 快拍！${state.activeMatch.factor} 倍抽走中间牌！`
                : '👋 抽走中间牌！'}
            </span>
          </button>
        </div>
      </section>

      <ResultModal
        open={state.status === 'finished'}
        gameTitle="倍数关系"
        babyScore={state.babyCollected.length}
        aiScore={state.aiCollected.length}
        scoreUnit="张"
        companion={companion}
        onReplay={() => {
          setState(initMultiplesGame(difficulty));
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
