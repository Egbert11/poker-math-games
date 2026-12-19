import { CARD_REVEAL_MS, CARD_RESULT_MS } from './cardTiming';
import { useGameTimer } from '../lib/useSafeTimers';
import { Sparkles, TrainFront } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  initTrainGame,
  placeTrainCardOnTrack,
  resolveTrainCapture,
  type TrainGameState,
} from '../games/train';
import { audioEngine } from '../lib/audio';
import { getRankDisplay, getRankSpeech } from '../lib/deck';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

type TurnStep = 'idle' | 'landed' | 'capturing';

export function TrainGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<TrainGameState>(() => initTrainGame(difficulty));
  const [turnStep, setTurnStep] = useState<TurnStep>('idle');
  const [modalOpen, setModalOpen] = useState(false);
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState(() => COMPANIONS[companion].greeting);
  const recordedRef = useRef(false);

  const finished = state.status === 'finished' && turnStep === 'idle';
  const partner = COMPANIONS[companion].shortName;
  useGameTimer(finished ? 680 : null, () => setModalOpen(true));
  useEffect(() => {
    if (!modalOpen || recordedRef.current) return;
    recordedRef.current = true;
    const baby = state.babyCollected.length;
    const ai = state.aiCollected.length;
    onFinishGame(baby > ai ? 3 : baby === ai ? 2 : 1);
    audioEngine.playVictory(!muted);
  }, [modalOpen, state, onFinishGame, muted]);

  useGameTimer(turnStep === 'landed' ? CARD_REVEAL_MS : null, () => {
    if (!state.pendingCapture) {
      setTurnStep('idle');
      return;
    }
    const { actor, playedCard, capturedCount } = state.pendingCapture;
    audioEngine.playMatch(!muted);
    audioEngine.speak(`两张 ${getRankSpeech(playedCard.rank)}，收走 ${capturedCount} 张！`, !muted);
    setMood('cheering');
    setMessage(`${actor === 'baby' ? '宝宝' : partner}配对啦！两张 ${getRankDisplay(playedCard.rank)} 夹住收走 ${capturedCount} 张！`);
    setTurnStep('capturing');
  });

  useGameTimer(turnStep === 'capturing' ? CARD_RESULT_MS : null, () => {
    setState(resolveTrainCapture(state));
    setTurnStep('idle');
  });

  const play = (actor: 'baby' | 'ai') => {
    if (turnStep !== 'idle') return;
    const next = placeTrainCardOnTrack(state, actor);
    if (next === state || !next.lastAction) return;
    setState(next);
    setTurnStep('landed');
    const rank = next.lastAction.playedCard.rank;
    audioEngine.playFlip(!muted);
    audioEngine.speak(getRankSpeech(rank), !muted);
    setMood(next.pendingCapture ? 'surprised' : 'happy');
    setMessage(`${actor === 'baby' ? '宝宝' : partner}出了 ${getRankDisplay(rank)}，挂上车尾！`);
  };

  useGameTimer(!finished && state.turn === 'ai' && turnStep === 'idle'
    ? (difficulty === 'gentle' ? 880 : 650) : null, () => play('ai'));

  const captureRange =
    turnStep === 'capturing' && state.pendingCapture
      ? [state.pendingCapture.startIndex, state.pendingCapture.endIndex]
      : null;

  const isBabyButtonDisabled =
    state.status !== 'playing' ||
    state.turn !== 'baby' ||
    turnStep !== 'idle' ||
    state.pendingCapture !== null;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={message}
        babyScore={state.babyCollected.length}
        aiScore={state.aiCollected.length}
        scoreUnit="张"
        activeTurn={!finished && turnStep === 'idle' ? state.turn : null}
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

        {/* Match Capture Banner */}
        {turnStep === 'capturing' && state.pendingCapture ? (
          <div
            role="status"
            className="animate-card-pop mb-2 flex items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-3.5 py-2 text-xs font-black text-emerald-800 shadow-xs sm:text-sm"
          >
            <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <span>
              两张 {getRankDisplay(state.pendingCapture.playedCard.rank)} 夹住中间车厢！
              {state.pendingCapture.actor === 'baby'
                ? '宝宝'
                : COMPANIONS[companion].shortName}
              收走 {state.pendingCapture.capturedCount} 张牌！
            </span>
          </div>
        ) : (
          <div aria-hidden="true" className="mb-2 h-9 sm:h-10" />
        )}

        <div className="flex min-h-[156px] flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50/70 p-2.5 sm:min-h-[180px] sm:gap-2 sm:p-3.5">
          {state.track.length === 0 ? (
            <div className="text-center text-sm font-bold text-orange-700/75">
              🚂 轨道空空的，等待下一辆小火车！
            </div>
          ) : (
            state.track.map((card, idx) => {
              const isLatest = idx === state.track.length - 1;
              const isInCapture =
                captureRange !== null && idx >= captureRange[0] && idx <= captureRange[1];
              const isCaptureEndpoint =
                captureRange !== null && (idx === captureRange[0] || idx === captureRange[1]);
              const cardSize = state.track.length > 8 ? 'xs' : 'sm';

              return (
                <div
                  key={card.id}
                  className={`flex items-center gap-1 ${
                    isInCapture
                      ? 'animate-capture-pulse rounded-2xl'
                      : 'animate-card-deal'
                  }`}
                >
                  <PlayingCard
                    card={card}
                    size={cardSize}
                    className={state.track.length > 8 ? 'max-sm:h-16 max-sm:w-12' : ''}
                    selected={isCaptureEndpoint}
                    highlighted={isInCapture || (isLatest && turnStep === 'landed')}
                    showCountDots={difficulty === 'gentle'}
                    badgeText={
                      isCaptureEndpoint
                        ? '配对！'
                        : isLatest && turnStep === 'landed'
                          ? '新出'
                          : card.rank >= 11
                            ? String(card.rank)
                            : undefined
                    }
                  />
                  {idx < state.track.length - 1 ? (
                    <span
                      className={`text-sm font-black sm:text-lg ${
                        captureRange && idx >= captureRange[0] && idx < captureRange[1]
                          ? 'text-emerald-500'
                          : 'text-orange-300'
                      }`}
                      aria-hidden="true"
                    >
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
            onClick={() => { audioEngine.unlock(); play('baby'); }}
            disabled={isBabyButtonDisabled}
            className={`min-h-[56px] w-full max-w-xs cursor-pointer rounded-2xl border-2 border-b-4 px-6 py-3 text-lg font-black shadow-md transition-all active:translate-y-0.5 active:border-b-2 ${
              !isBabyButtonDisabled
                ? 'border-sky-500 border-b-sky-600 bg-sky-500 text-white hover:bg-sky-400'
                : 'cursor-not-allowed border-slate-200 border-b-slate-300 bg-slate-100 text-slate-400'
            }`}
          >
            {finished ? '🎉 末班车到站啦！' : turnStep === 'capturing'
              ? '✨ 咔嚓收走车厢中…'
              : turnStep === 'landed'
                ? '🚂 挂上车厢展示中…'
                : state.turn === 'baby'
                  ? `🚂 宝宝出牌（剩 ${state.babyHand.length} 张）`
                  : `${COMPANIONS[companion].shortName}出牌中…`}
          </button>
        </div>
      </section>

      <ResultModal
        open={modalOpen}
        gameTitle="排火车"
        babyScore={state.babyCollected.length}
        aiScore={state.aiCollected.length}
        scoreUnit="张"
        companion={companion}
        onReplay={() => {
          setState(initTrainGame(difficulty));
          setTurnStep('idle');
          setModalOpen(false);
          setMood('happy');
          setMessage(COMPANIONS[companion].greeting);
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
