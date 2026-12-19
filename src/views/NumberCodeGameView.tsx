import { CARD_RESULT_MS } from './cardTiming';
import { useGameTimer, useShowcase } from '../lib/useSafeTimers';
import { Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  createNumberCodeRound,
  initNumberCodeGame,
  stepAiNumberCode,
  tapNumberCodeCard,
  type NumberCodeState,
} from '../games/numberCode';
import { audioEngine } from '../lib/audio';
import { getRankDisplay, getRankSpeech } from '../lib/deck';
import type { CardRank, CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function NumberCodeGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<NumberCodeState>(() => initNumberCodeGame(difficulty));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('听听数字密码，按顺序点出卡片吧！');
  const complete = state.status !== 'playing';
  const showingFinal = useShowcase(state.status === 'finished' ? state : null, CARD_RESULT_MS);
  const placing = useShowcase(state.babyProgress ? `${state.round}-${state.babyProgress}` : null, 280);
  const recordedRef = useRef(false);

  const speakCode = useCallback(
    (code: CardRank[]) => {
      audioEngine.speak(
        `数字密码是：${code.map((d) => getRankSpeech(d)).join('，')}`,
        !muted,
      );
    },
    [muted],
  );

  // Read the secret code aloud once when the game starts (audio = external system).
  const [startCode] = useState(() => state.code);
  const [startMuted] = useState(muted);
  useEffect(() => {
    audioEngine.speak(
      `数字密码是：${startCode.map((d) => getRankSpeech(d)).join('，')}`,
      !startMuted,
    );
  }, [startCode, startMuted]);

  useEffect(() => {
    if (!showingFinal && state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      onFinishGame(state.babyScore > state.aiScore ? 3 : state.babyScore === state.aiScore ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [showingFinal, state.status, state.babyScore, state.aiScore, muted, onFinishGame]);

  useEffect(() => {
    if (state.status !== 'playing') return;
    const intervalMs = difficulty === 'gentle' ? 2500 : 1400;
    const timer = window.setInterval(() => {
      setState((prev) => stepAiNumberCode(prev));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [state.status, difficulty]);

  const handleTapBabyCard = (rank: CardRank) => {
    if (placing || complete) return;
    audioEngine.unlock();
    const { nextState, correct } = tapNumberCodeCard(state, 'baby', rank);
    if (correct) {
      setState(nextState);
      audioEngine.playMatch(!muted);
      audioEngine.speak(getRankSpeech(rank), !muted);
      setMood('cheering');
      if (nextState.status === 'round-won') {
        setMessage(`解锁成功！宝宝率先完成第 ${nextState.round} 轮密码！`);
      } else {
        setMessage(`点对啦 ${getRankDisplay(rank)}！继续找下一个密码数字！`);
      }
    } else {
      audioEngine.playGentleNope(!muted);
      setMood('thinking');
      const expected = state.code[state.babyProgress];
      setMessage(`现在要找密码第 ${state.babyProgress + 1} 位的 ${getRankDisplay(expected)} 哦！`);
    }
  };

  useGameTimer(state.status === 'round-won' ? CARD_RESULT_MS : null, () => {
    const nextRound = state.round + 1;
    const fresh = createNumberCodeRound(
      difficulty,
      nextRound,
      state.totalRounds,
      state.babyScore,
      state.aiScore,
    );
    setState(fresh);
    setMood('happy');
    setMessage('新密码来啦！快按顺序点出来！');
    speakCode(fresh.code);
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={complete ? `${state.roundWinner === 'baby' ? '宝宝' : COMPANIONS[companion].shortName}找齐了整串密码！` : message}
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="轮"
        activeTurn={state.status === 'playing' ? 'both' : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 border-violet-200 bg-white/85 p-4 shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-black text-violet-800">
            🔐 第 {state.round} / {state.totalRounds} 轮密码
          </span>
          <button
            type="button"
            disabled={complete}
            onClick={() => {
              audioEngine.unlock();
              speakCode(state.code);
            }}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border-2 border-b-4 border-violet-300 border-b-violet-400 bg-violet-100 px-3.5 text-xs font-black text-violet-900 active:translate-y-0.5 active:border-b-2"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>再听一次密码</span>
          </button>
        </div>

        {/* Code Display Slots */}
        <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-violet-200 bg-violet-50/80 p-3">
          <div className={`flex flex-wrap items-center justify-center gap-1.5 rounded-2xl sm:gap-3.5 ${complete ? 'animate-capture-pulse' : ''}`}>
            {state.code.map((digit, i) => {
              const unlocked = complete || i < state.babyProgress;
              const isCurrent = i === state.babyProgress;
              return (
                <div
                  key={`${digit}-${i}`}
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 text-xl font-black transition-all sm:h-15 sm:w-15 sm:text-3xl ${
                    unlocked
                      ? 'animate-card-pop border-emerald-400 bg-emerald-500 text-white shadow-sm'
                      : isCurrent
                        ? 'border-amber-400 bg-white text-violet-700 ring-4 ring-amber-200'
                        : 'border-violet-200 bg-white text-violet-400'
                  }`}
                >
                  {getRankDisplay(digit)}
                </div>
              );
            })}
          </div>
          <div className="text-xs font-bold text-violet-700">
            桌面摊开 {state.babyCards.length} 张牌 · {COMPANIONS[companion].shortName}进度：{state.aiProgress} / {state.code.length}
          </div>
        </div>

        {/* Baby Spread Cards */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5">
          {state.babyCards.map((card) => {
            const codeIdx = state.code.indexOf(card.rank);
            const alreadyDone = codeIdx !== -1 && codeIdx < state.babyProgress;
            const isTarget = card.rank === state.code[state.babyProgress];
            return (
              <PlayingCard
                key={card.id}
                card={card}
                size="xs"
                dimmed={alreadyDone}
                highlighted={difficulty === 'gentle' && isTarget && state.status === 'playing'}
                disabled={placing || alreadyDone || state.status !== 'playing'}
                badgeText={card.rank >= 11 ? String(card.rank) : undefined}
                onClick={() => handleTapBabyCard(card.rank)}
              />
            );
          })}
        </div>

        {complete ? (
          <div role="status" className="text-center text-lg font-black text-emerald-800">
            {state.roundWinner === 'baby' ? '宝宝' : COMPANIONS[companion].shortName}解锁成功！
          </div>
        ) : null}
      </section>

      <ResultModal
        open={!showingFinal && state.status === 'finished'}
        gameTitle="数字密码"
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="轮"
        companion={companion}
        onReplay={() => {
          const fresh = initNumberCodeGame(difficulty);
          setState(fresh);
          setMood('happy');
          recordedRef.current = false;
          speakCode(fresh.code);
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
