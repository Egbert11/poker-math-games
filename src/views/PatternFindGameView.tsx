import { useEffect, useRef, useState } from 'react';
import { CompanionBar } from '../components/CompanionBar';
import { PlayingCard } from '../components/PlayingCard';
import { ResultModal } from '../components/ResultModal';
import { COMPANIONS } from '../data/gamesCatalog';
import {
  answerPatternQuestion,
  initPatternFindGame,
  nextPatternRound,
  stepAiPatternAnswer,
  type PatternFindState,
} from '../games/patternFind';
import { audioEngine } from '../lib/audio';
import { getRankDisplay, getRankSpeech } from '../lib/deck';
import type { CompanionMood } from '../types/poker';
import type { GameViewProps } from './types';

export function PatternFindGameView({
  difficulty,
  companion,
  muted,
  onFinishGame,
  onBackToLobby,
}: GameViewProps) {
  const [state, setState] = useState<PatternFindState>(() => initPatternFindGame(difficulty));
  const [mood, setMood] = useState<CompanionMood>('happy');
  const [message, setMessage] = useState('观察扑克排队的规律，补上问号处的牌吧！');
  const recordedRef = useRef(false);

  useEffect(() => {
    if (state.status === 'finished' && !recordedRef.current) {
      recordedRef.current = true;
      onFinishGame(state.babyScore > state.aiScore ? 3 : state.babyScore === state.aiScore ? 2 : 1);
      audioEngine.playVictory(!muted);
    }
  }, [state.status, state.babyScore, state.aiScore, muted, onFinishGame]);

  useEffect(() => {
    if (state.status !== 'playing' || state.turn !== 'ai') return;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        const next = stepAiPatternAnswer(prev);
        const ansLabel = getRankDisplay(next.question.answerCard.rank);
        if (next.lastCorrect) {
          audioEngine.playMatch(!muted);
          setMood('cheering');
          setMessage(`${COMPANIONS[companion].shortName}看出规律啦，选了 ${ansLabel}！`);
        } else {
          audioEngine.playGentleNope(!muted);
          setMood('surprised');
          setMessage(`哎呀，${COMPANIONS[companion].shortName}想歪啦，正确答案是 ${ansLabel}！`);
        }
        return next;
      });
    }, 1300);
    return () => window.clearTimeout(timer);
  }, [state.status, state.turn, companion, muted]);

  const handleChooseOption = (optionId: string) => {
    if (state.status !== 'playing' || state.turn !== 'baby') return;
    audioEngine.unlock();
    const next = answerPatternQuestion(state, optionId, 'baby');
    setState(next);
    const ansLabel = getRankDisplay(next.question.answerCard.rank);
    const ansSpeech = getRankSpeech(next.question.answerCard.rank);
    if (next.lastCorrect) {
      audioEngine.playMatch(!muted);
      audioEngine.speak(`太聪明了，规律就是 ${ansSpeech}`, !muted);
      setMood('cheering');
      setMessage(`宝宝太聪明了！空缺处就是 ${ansLabel}！`);
    } else {
      audioEngine.playGentleNope(!muted);
      audioEngine.speak(`应该是 ${ansSpeech} 哦`, !muted);
      setMood('happy');
      setMessage(`小提示：${next.question.hintLabel}，正确答案是 ${ansLabel}！`);
    }
  };

  const handleNext = () => {
    const next = nextPatternRound(state);
    setState(next);
    if (next.status === 'playing') {
      setMood('happy');
      setMessage(
        next.turn === 'baby'
          ? '这一题轮到宝宝先找规律啦！'
          : `这一题轮到${COMPANIONS[companion].shortName}来找规律啦～`,
      );
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3">
      <CompanionBar
        companion={companion}
        mood={mood}
        message={message}
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="题"
        activeTurn={state.status === 'playing' ? state.turn : null}
      />

      <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-4 border-fuchsia-200 bg-white/85 p-4 shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-black text-fuchsia-800">
            🧩 第 {state.round} / {state.totalRounds} 题
          </span>
          {difficulty === 'gentle' ? (
            <span className="rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-black text-fuchsia-800">
              💡 提示：{state.question.hintLabel}
            </span>
          ) : null}
        </div>

        {/* Pattern Row */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-fuchsia-200 bg-fuchsia-50/70 p-2.5 sm:gap-2.5 sm:p-4">
          {state.question.sequence.map((card, i) => {
            const isMissing = i === state.question.missingIndex;
            const revealed = state.status === 'round-feedback';
            if (isMissing && !revealed) {
              return (
                <div
                  key={card.id}
                  className="flex h-20 w-14 items-center justify-center rounded-xl border-4 border-dashed border-fuchsia-400 bg-white text-2xl font-black text-fuchsia-500"
                >
                  ?
                </div>
              );
            }
            return (
              <div key={card.id} className="animate-card-pop">
                <PlayingCard
                  card={card}
                  size="xs"
                  highlighted={isMissing && revealed}
                  badgeText={card.rank >= 11 ? String(card.rank) : undefined}
                />
              </div>
            );
          })}
        </div>

        {/* Options or Next Button */}
        {state.status === 'playing' && state.turn === 'baby' ? (
          <div>
            <p className="mb-2 text-center text-xs font-black text-fuchsia-700">
              从 {state.question.options.length} 张扑克里选出问号处缺少的牌：
            </p>
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
              {state.question.options.map((opt) => (
                <PlayingCard
                  key={opt.id}
                  card={opt}
                  size="sm"
                  badgeText={opt.rank >= 11 ? String(opt.rank) : undefined}
                  onClick={() => handleChooseOption(opt.id)}
                />
              ))}
            </div>
          </div>
        ) : state.status === 'round-feedback' ? (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[52px] cursor-pointer rounded-2xl border-2 border-b-4 border-emerald-500 border-b-emerald-600 bg-emerald-500 px-8 py-2.5 text-base font-black text-white shadow-md active:translate-y-0.5 active:border-b-2"
            >
              {state.round >= state.totalRounds ? '🎉 查看成绩' : '下一题 →'}
            </button>
          </div>
        ) : (
          <div className="py-4 text-center text-sm font-black text-amber-700">
            {COMPANIONS[companion].shortName}正在仔细看规律…
          </div>
        )}
      </section>

      <ResultModal
        open={state.status === 'finished'}
        gameTitle="找规律"
        babyScore={state.babyScore}
        aiScore={state.aiScore}
        scoreUnit="题"
        companion={companion}
        onReplay={() => {
          setState(initPatternFindGame(difficulty));
          setMood('happy');
          recordedRef.current = false;
        }}
        onBackToLobby={onBackToLobby}
      />
    </div>
  );
}
