import { CARD_REVEAL_MS, CARD_RESULT_MS } from './cardTiming';
import { useGameTimer, useShowcase } from '../lib/useSafeTimers';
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
  const [claim, setClaim] = useState<MultiplesState | null>(null);
  const lastCard = state.track.at(-1);
  const landing = useShowcase(state.lastClaimer ? null : lastCard ?? null, CARD_REVEAL_MS);
  const match = landing ? null : state.activeMatch;
  const locked = landing || !!claim || state.status === 'finished';
  const partner = COMPANIONS[companion].shortName;
  const recordedRef = useRef(false);

  useEffect(() => {
    if (!landing && state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      const b = state.babyCollected.length;
      const a = state.aiCollected.length;
      onFinishGame(b > a ? 3 : b === a ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [landing, state.status, state.babyCollected.length, state.aiCollected.length, muted, onFinishGame]);

  const play = (actor: 'baby' | 'ai') => {
    if (locked || match || state.turn !== actor) return;
    const next = playMultiplesCard(state, actor);
    setState(next);
    const played = next.track.at(-1);
    if (!played) return;
    audioEngine.playFlip(!muted);
    audioEngine.speak(getRankSpeech(played.rank), !muted);
    setMood('thinking');
    setMessage(`${actor === 'baby' ? '宝宝' : partner}出了 ${played.rank}，找找有没有倍数关系？`);
  };

  const slap = (actor: 'baby' | 'ai') => {
    if (locked || !match) return;
    const { nextState } = claimMultiplesSlap(state, actor);
    const first = state.track[match.startIndex].rank;
    const last = state.track[match.endIndex].rank;
    const equation = `${Math.min(first, last)} × ${match.factor} = ${Math.max(first, last)}`;
    setClaim(nextState);
    audioEngine.playMatch(!muted);
    setMood('cheering');
    setMessage(`${actor === 'baby' ? '宝宝' : partner}拍中啦！${equation}，收走 ${nextState.lastClaimCount} 张！`);
  };

  useGameTimer(!locked && !match && state.turn === 'ai' ? 750 : null, () => play('ai'));
  useGameTimer(!locked && match ? (difficulty === 'gentle' ? 4200 : 1950) : null, () => slap('ai'));
  useGameTimer(claim ? CARD_RESULT_MS : null, () => {
    if (!claim) return;
    setState(claim);
    setClaim(null);
    setMessage(`收好啦！轮到${claim.turn === 'baby' ? '宝宝' : partner}出牌！`);
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={match && !claim ? `出现 ${match.factor} 倍关系！宝宝快拍！` : message}
        babyScore={state.babyCollected.length}
        aiScore={state.aiCollected.length}
        scoreUnit="张"
        activeTurn={locked ? null : match ? 'both' : state.turn}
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
              const endpoint = match && (idx === match.startIndex || idx === match.endIndex);
              const capturing = !!claim && !!match && idx >= match.startIndex && idx <= match.endIndex;
              const latest = landing && card === lastCard;
              return (
                <div key={card.id} className={capturing ? 'animate-capture-pulse rounded-2xl' : 'animate-card-deal'}>
                  <PlayingCard
                    card={card}
                    size={state.track.length > 8 ? 'xs' : 'sm'}
                    className={state.track.length > 8 ? 'max-sm:h-16 max-sm:w-12' : ''}
                    highlighted={!!endpoint || capturing || latest}
                    selected={capturing && !!endpoint}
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
            onClick={() => { audioEngine.unlock(); play('baby'); }}
            disabled={locked || state.turn !== 'baby' || !!match}
            className="min-h-[56px] cursor-pointer rounded-2xl border-2 border-b-4 border-sky-500 border-b-sky-600 bg-sky-500 px-5 py-3 text-base font-black text-white shadow-sm active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            🃏 宝宝出牌（剩 {state.babyHand.length} 张）
          </button>

          <button
            type="button"
            onClick={() => { audioEngine.unlock(); slap('baby'); }}
            disabled={locked || !match}
            className={`inline-flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-3 text-base font-black shadow-md transition-all active:translate-y-0.5 active:border-b-2 ${
              match && !claim
                ? 'animate-match-glow border-amber-500 border-b-orange-600 bg-amber-400 text-amber-950'
                : 'border-teal-300 border-b-teal-400 bg-teal-50 text-teal-700'
            }`}
          >
            <Hand className="h-5 w-5" aria-hidden="true" />
            <span>
              {match && !claim
                ? `👋 快拍！${match.factor} 倍抽走中间牌！`
                : claim ? '✨ 收牌中…' : '👋 抽走中间牌！'}
            </span>
          </button>
        </div>
      </section>

      <ResultModal
        open={!landing && state.status === 'finished'}
        gameTitle="倍数关系"
        babyScore={state.babyCollected.length}
        aiScore={state.aiCollected.length}
        scoreUnit="张"
        companion={companion}
        onReplay={() => {
          setState(initMultiplesGame(difficulty));
          setMessage('轮流出牌，发现 2 倍或 3 倍关系就快拍大按钮！');
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
