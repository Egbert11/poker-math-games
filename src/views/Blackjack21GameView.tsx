import { CARD_REVEAL_MS, CARD_RESULT_MS } from './cardTiming';
import { useGameTimer, useShowcase } from '../lib/useSafeTimers';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  hitBlackjack21,
  initBlackjack21Game,
  initBlackjackRound,
  standBlackjack21,
  stepAiBlackjack21,
  type Blackjack21State,
} from '../games/blackjack21';
import { audioEngine } from '../lib/audio';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

function ProgressMeter({
  total,
  busted,
  label,
}: {
  total: number;
  busted: boolean;
  label: string;
}) {
  const pct = Math.min(100, Math.round((total / 21) * 100));
  const barColor = busted
    ? 'bg-rose-500'
    : total >= 18
      ? 'bg-emerald-500'
      : total >= 13
        ? 'bg-amber-400'
        : 'bg-sky-500';

  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between text-xs font-black">
        <span className="text-slate-600">{label}</span>
        <span className={busted ? 'text-rose-600' : 'text-slate-800'}>
          {total} / 21 {busted ? '💥 气球爆啦！' : ''}
        </span>
      </div>
      <div className="relative h-4 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function Blackjack21GameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<Blackjack21State>(() => initBlackjack21Game(difficulty));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('轮流要牌靠近 21 点，小心不要让气球吹爆哦！');
  const recordedRef = useRef(false);

  useEffect(() => {
    if (state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      onFinishGame(
        state.babyRoundsWon > state.aiRoundsWon
          ? 3
          : state.babyRoundsWon === state.aiRoundsWon
            ? 2
            : 1,
      );
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyRoundsWon, state.aiRoundsWon, muted, onFinishGame]);

  const partner = COMPANIONS[companion].shortName;
  const babyDealing = useShowcase(state.babyCards, CARD_REVEAL_MS);
  const aiDealing = useShowcase(state.aiCards, CARD_REVEAL_MS);
  const canAct = !babyDealing && !aiDealing && state.status === 'playing' && state.turn === 'baby' && !state.babyStand;
  const winner = state.roundWinner === 'baby' ? '宝宝赢啦！'
    : state.roundWinner === 'ai' ? `${partner}赢啦！` : '平局！';

  useGameTimer(state.status === 'playing' && state.turn === 'ai' ? 1100 : null, () => {
    const next = stepAiBlackjack21(state);
    setState(next);
    if (next.aiBusted) {
      setMessage(`${partner}再抽一张！现在 ${next.aiTotal} 点，超过 21 啦！`);
      audioEngine.playPop(!muted);
      setMood('surprised');
    } else if (next.aiStand) {
      audioEngine.playTap(!muted);
      setMood('happy');
      setMessage(`${partner}停在 ${next.aiTotal} 点，轮到宝宝啦！`);
    } else {
      audioEngine.playFlip(!muted);
      setMood('happy');
      setMessage(`${partner}再抽一张！现在 ${next.aiTotal} 点！${next.turn === 'baby' ? '轮到宝宝啦！' : ''}`);
    }
  }, state);

  const handleHit = () => {
    if (!canAct) return;
    audioEngine.unlock();
    const next = hitBlackjack21(state, 'baby');
    setState(next);
    if (next.babyBusted) {
      audioEngine.playPop(!muted);
      audioEngine.speak('哇哦！气球爆啦！', !muted);
      setMood('surprised');
      setMessage('啪嗒💥 气球吹爆啦！超过 21 点了，下局小心一点哦～');
    } else {
      audioEngine.playFlip(!muted);
      audioEngine.speak(`现在 ${next.babyTotal} 点`, !muted);
      setMood('cheering');
      setMessage(`宝宝现在 ${next.babyTotal} 点！继续要牌还是停牌呢？`);
    }
  };

  const handleStand = () => {
    if (!canAct) return;
    audioEngine.unlock();
    audioEngine.playTap(!muted);
    const next = standBlackjack21(state, 'baby');
    setState(next);
    setMood('thinking');
    setMessage(`宝宝停在 ${next.babyTotal} 点！看看${COMPANIONS[companion].shortName}怎么选～`);
  };

  const comparing = state.status === 'round-result' && !babyDealing && !aiDealing;
  useGameTimer(comparing ? CARD_RESULT_MS : null, () => {
    if (state.round >= state.totalRounds) {
      setState((prev) => ({ ...prev, status: 'finished' }));
      return;
    }
    setState(
      initBlackjackRound(
        difficulty,
        state.round + 1,
        state.totalRounds,
        state.babyRoundsWon,
        state.aiRoundsWon,
        undefined,
        state.deck,
      ),
    );
    setMood('happy');
    setMessage('新一局开始！看看谁最靠近 21 点！');
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={comparing ? `宝宝 ${state.babyTotal} 点，${partner} ${state.aiTotal} 点，${winner}` : message}
        babyScore={state.babyRoundsWon}
        aiScore={state.aiRoundsWon}
        scoreUnit="局"
        activeTurn={canAct ? 'baby' : state.status === 'playing' && state.turn === 'ai' ? 'ai' : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 border-pink-200 bg-white/85 p-4 shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-black text-pink-800 sm:text-sm">
          <span>
            🎈 第 {state.round} / {state.totalRounds} 局 · 牌堆剩 {state.deck.length} 张
          </span>
          <span>目标：尽量接近 21，不能超过 21</span>
        </div>

        {/* Partner side */}
        <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/70 p-3">
          <div className="mb-2 flex items-center justify-between gap-3">
            <ProgressMeter
              total={state.aiTotal}
              busted={state.aiBusted}
              label={`${COMPANIONS[companion].badge} ${COMPANIONS[companion].shortName}的点数`}
            />
            {state.aiBusted ? (
              <span className="animate-balloon-pop text-3xl" aria-hidden="true">🎈</span>
            ) : (
              <span className="text-2xl" aria-hidden="true">🎈</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {state.aiCards.map((card) => (
              <PlayingCard
                key={card.id}
                className="animate-card-deal"
                card={card}
                size="xs"
                badgeText={card.rank >= 11 ? '10点' : undefined}
              />
            ))}
          </div>
        </div>

        {/* Baby side */}
        <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-3">
          <div className="mb-2 flex items-center justify-between gap-3">
            <ProgressMeter
              total={state.babyTotal}
              busted={state.babyBusted}
              label="👦 宝宝的点数"
            />
            {state.babyBusted ? (
              <span className="animate-balloon-pop text-3xl" aria-hidden="true">💥</span>
            ) : (
              <span className="text-3xl" aria-hidden="true">🎈</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {state.babyCards.map((card) => (
              <div key={card.id} className="animate-card-deal">
                <PlayingCard
                  card={card}
                  size={state.babyCards.length > 4 ? 'xs' : 'sm'}
                  showCountDots={difficulty === 'gentle'}
                  badgeText={card.rank >= 11 ? '10点' : undefined}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        {!comparing ? (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleHit}
              disabled={!canAct || !state.deck.length}
              className="min-h-[54px] cursor-pointer rounded-2xl border-2 border-b-4 border-sky-500 border-b-sky-600 bg-sky-500 px-4 py-2.5 text-base font-black text-white shadow-sm active:translate-y-0.5 active:border-b-2 disabled:opacity-45"
            >
              🎈 再抽一张
            </button>
            <button
              type="button"
              onClick={handleStand}
              disabled={!canAct}
              className="min-h-[54px] cursor-pointer rounded-2xl border-2 border-b-4 border-emerald-500 border-b-emerald-600 bg-emerald-500 px-4 py-2.5 text-base font-black text-white shadow-sm active:translate-y-0.5 active:border-b-2 disabled:opacity-45"
            >
              ✋ 停牌不动
            </button>
          </div>
        ) : (
          <div role="status" className="animate-card-pop rounded-2xl bg-pink-100 p-3 text-center text-lg font-black text-pink-900">
            宝宝 {state.babyTotal} 点 · {partner} {state.aiTotal} 点 · {winner}
          </div>
        )}
      </section>

      <ResultModal
        open={state.status === 'finished'}
        gameTitle="凑 21 点"
        babyScore={state.babyRoundsWon}
        aiScore={state.aiRoundsWon}
        scoreUnit="局"
        companion={companion}
        onReplay={() => {
          setState(initBlackjack21Game(difficulty));
          setMessage('轮流要牌靠近 21 点，小心不要让气球吹爆哦！');
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
